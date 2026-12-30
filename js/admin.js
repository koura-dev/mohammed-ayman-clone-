(function () {
  'use strict';

  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function toast(msg, ico) {
    if (typeof window.showToast === 'function') window.showToast(msg, ico);
  }

  function api(url, opts) {
    var options = Object.assign({ credentials: 'same-origin', headers: {} }, opts || {});
    if (options.body && typeof options.body === 'object') {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(options.body);
    }
    return fetch(url, options).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw new Error(data.error || 'حدث خطأ في الاتصال بالسيرفر.');
        return data;
      });
    });
  }

  function gradeLabel(g) {
    if (Number(g) === 1) return 'الأول الثانوي';
    if (Number(g) === 2) return 'الثاني الثانوي';
    return 'الثالث الثانوي';
  }

  function td(text) {
    var cell = document.createElement('td');
    cell.textContent = text === null || text === undefined ? '—' : String(text);
    return cell;
  }

  function showLogin(errMsg) {
    qs('#admin-login-view').classList.remove('hidden');
    qs('#admin-app-view').classList.add('hidden');
    qs('#admin-logout-btn').classList.add('hidden');
    var errEl = qs('#admin-login-err');
    if (errMsg) {
      errEl.textContent = errMsg;
      errEl.classList.remove('hidden');
    } else {
      errEl.classList.add('hidden');
    }
  }

  function showApp(user) {
    qs('#admin-login-view').classList.add('hidden');
    qs('#admin-app-view').classList.remove('hidden');
    qs('#admin-logout-btn').classList.remove('hidden');
    qs('#admin-name').textContent = user.full_name || 'د. محمود محمد ضيف';
    loadAll();
  }

  function loadAll() {
    loadStats();
    loadCourses();
    loadCards();
    loadUsers();
    loadSuggestions();
  }

  function loadStats() {
    api('/api/admin/stats').then(function (s) {
      qs('#stat-users').textContent = s.users;
      qs('#stat-courses').textContent = s.courses;
      qs('#stat-enrollments').textContent = s.enrollments;
      qs('#stat-cards').textContent = s.unused_cards;
      qs('#stat-suggestions').textContent = s.suggestions;
    }).catch(function () {});
  }

  function loadCourses() {
    api('/api/courses').then(function (data) {
      var courses = data.courses || [];
      var tbody = qs('#courses-tbody');
      var sel = qs('#lesson-course-select');
      tbody.innerHTML = '';
      sel.innerHTML = '';

      courses.forEach(function (c) {
        var opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.title + ' (' + gradeLabel(c.grade) + ')';
        sel.appendChild(opt);

        var tr = document.createElement('tr');
        tr.appendChild(td(c.id));
        tr.appendChild(td(c.title));
        tr.appendChild(td(c.subject));
        tr.appendChild(td(gradeLabel(c.grade)));
        tr.appendChild(td(c.price + ' ج.م'));

        var act = document.createElement('td');
        var delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-sm btn-danger';
        delBtn.textContent = 'حذف';
        delBtn.addEventListener('click', function () {
          if (!confirm('هل تريد حذف كورس "' + c.title + '"؟')) return;
          api('/api/admin/courses/' + c.id, { method: 'DELETE' })
            .then(function () {
              toast('تم حذف الكورس');
              loadCourses();
              loadStats();
            })
            .catch(function (err) { toast(err.message, '!'); });
        });
        act.appendChild(delBtn);
        tr.appendChild(act);
        tbody.appendChild(tr);
      });
    }).catch(function () {});
  }

  function loadCards() {
    api('/api/admin/cards').then(function (data) {
      var tbody = qs('#cards-tbody');
      tbody.innerHTML = '';
      (data.cards || []).forEach(function (card) {
        var tr = document.createElement('tr');
        var codeCell = td(card.code);
        codeCell.style.fontFamily = 'monospace';
        codeCell.style.direction = 'ltr';
        tr.appendChild(codeCell);
        tr.appendChild(td(card.amount + ' ج.م'));

        var st = document.createElement('td');
        var badge = document.createElement('span');
        badge.className = card.is_used ? 'admin-badge-used' : 'admin-badge-ok';
        badge.textContent = card.is_used ? 'مستخدم' : 'متاح';
        st.appendChild(badge);
        tr.appendChild(st);

        tr.appendChild(td(card.created_at));
        tbody.appendChild(tr);
      });
    }).catch(function () {});
  }

  function loadUsers() {
    api('/api/admin/users').then(function (data) {
      var tbody = qs('#users-tbody');
      tbody.innerHTML = '';
      (data.users || []).forEach(function (u) {
        var tr = document.createElement('tr');
        tr.appendChild(td(u.full_name));
        tr.appendChild(td(u.phone));
        tr.appendChild(td(gradeLabel(u.grade)));
        tr.appendChild(td(u.wallet_balance + ' ج.م'));
        tr.appendChild(td(u.points));
        tr.appendChild(td(u.role === 'admin' ? 'أدمن' : 'طالب'));
        tbody.appendChild(tr);
      });
    }).catch(function () {});
  }

  function loadSuggestions() {
    api('/api/admin/suggestions').then(function (data) {
      var tbody = qs('#suggestions-tbody');
      tbody.innerHTML = '';
      (data.suggestions || []).forEach(function (s) {
        var tr = document.createElement('tr');
        tr.appendChild(td(s.name || 'غير مسجل'));
        tr.appendChild(td(s.phone || '—'));
        tr.appendChild(td(s.type));
        tr.appendChild(td(s.message));
        tr.appendChild(td(s.created_at));
        tbody.appendChild(tr);
      });
    }).catch(function () {});
  }

  function initTabs() {
    qsa('[data-admin-tabs] [data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.getAttribute('data-tab');
        qsa('[data-admin-tabs] [data-tab]').forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        qsa('[data-tab-panel]').forEach(function (p) {
          p.classList.toggle('hidden', p.getAttribute('data-tab-panel') !== target);
        });
      });
    });
  }

  function formObj(form) {
    var obj = {};
    new FormData(form).forEach(function (v, k) { obj[k] = v; });
    return obj;
  }

  function bindForms() {
    qs('#admin-login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var body = formObj(e.target);
      api('/api/auth/login', { method: 'POST', body: body })
        .then(function (data) {
          if (!data.user || data.user.role !== 'admin') {
            return api('/api/auth/logout', { method: 'POST' }).then(function () {
              showLogin('هذا الحساب لا يملك صلاحية الأدمن.');
            });
          }
          showApp(data.user);
        })
        .catch(function (err) { showLogin(err.message); });
    });

    qs('#admin-logout-btn').addEventListener('click', function () {
      api('/api/auth/logout', { method: 'POST' }).then(function () { showLogin(); });
    });

    qs('#admin-refresh-btn').addEventListener('click', function () {
      loadAll();
      toast('تم تحديث البيانات');
    });

    qs('#add-course-form').addEventListener('submit', function (e) {
      e.preventDefault();
      api('/api/admin/courses', { method: 'POST', body: formObj(e.target) })
        .then(function () {
          toast('تم إضافة الكورس بنجاح');
          e.target.reset();
          loadCourses();
          loadStats();
        })
        .catch(function (err) { toast(err.message, '!'); });
    });

    qs('#add-lesson-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var body = formObj(e.target);
      var courseId = body.course_id;
      api('/api/admin/courses/' + courseId + '/lessons', { method: 'POST', body: body })
        .then(function () {
          toast('تم ربط المحاضرة الخارجية بنجاح');
          e.target.reset();
        })
        .catch(function (err) { toast(err.message, '!'); });
    });

    qs('#add-cards-form').addEventListener('submit', function (e) {
      e.preventDefault();
      api('/api/admin/cards', { method: 'POST', body: formObj(e.target) })
        .then(function (data) {
          var box = qs('#generated-codes-box');
          box.innerHTML = '';
          (data.codes || []).forEach(function (code) {
            var line = document.createElement('div');
            line.textContent = code;
            box.appendChild(line);
          });
          box.classList.remove('hidden');
          toast('تم توليد ' + (data.codes || []).length + ' كود شحن');
          loadCards();
          loadStats();
        })
        .catch(function (err) { toast(err.message, '!'); });
    });

    qs('#add-honor-form').addEventListener('submit', function (e) {
      e.preventDefault();
      api('/api/admin/honor', { method: 'POST', body: formObj(e.target) })
        .then(function () {
          toast('تمت إضافة الطالب للوحة الشرف');
          e.target.reset();
        })
        .catch(function (err) { toast(err.message, '!'); });
    });

    qs('#add-store-form').addEventListener('submit', function (e) {
      e.preventDefault();
      api('/api/admin/stores', { method: 'POST', body: formObj(e.target) })
        .then(function () {
          toast('تمت إضافة المنفذ بنجاح');
          e.target.reset();
        })
        .catch(function (err) { toast(err.message, '!'); });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTabs();
    bindForms();
    api('/api/auth/me')
      .then(function (data) {
        if (data.user && data.user.role === 'admin') showApp(data.user);
        else showLogin();
      })
      .catch(function () { showLogin(); });
  });
})();
