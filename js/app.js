/* منصة د. محمود محمد ضيف — طبقة البيانات والوسائط
   Uses only the endpoints that already exist in server/index.js.
   No contract is changed here: same paths, same payloads, same field names. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var motionOK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- API ---------------- */
  /* الـAPI ممكن يكون على نفس الدومين أو على دومين تاني (Vercel).
     العنوان كله في js/config.js — متغيّر واحد بس. */
  var API_BASE = String(window.MP_API_BASE || '').replace(/\/+$/, '');
  var CREDS = API_BASE ? 'include' : 'same-origin';
  var serverProbe = null;
  function probeServer() {
    if (!serverProbe) {
      serverProbe = fetch(API_BASE + '/api/health', { credentials: CREDS }).then(function (r) {
        return r.ok;
      }, function () { return false; });
    }
    return serverProbe;
  }
  function offlineError() {
    var e = new Error('تعذّر الوصول للسيرفر.');
    e.offline = true;
    return e;
  }

  function api(path, opts) {
    var options = Object.assign({ credentials: CREDS, headers: {} }, opts || {});
    if (options.body && typeof options.body === 'object') {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(options.body);
    }
    return probeServer().then(function (ok) {
      if (!ok) throw offlineError();
      return fetch(API_BASE + path, options);
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = {};
        try { data = text ? JSON.parse(text) : {}; } catch (e) { data = {}; }
        if (!res.ok) {
          var err = new Error(data.error || 'تعذّر الاتصال بالسيرفر.');
          err.status = res.status;
          err.offline = res.status === 404 || res.status === 405 || res.status === 501;
          throw err;
        }
        return data;
      });
    }, function () {
      var err = new Error('تعذّر الوصول للسيرفر.');
      err.offline = true;
      throw err;
    });
  }
  window.MPapi = api;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  /* ---------------- container states ---------------- */
  function skeleton(box, rows) {
    box.innerHTML = '';
    box.classList.remove('empty');
    for (var i = 0; i < (rows || 3); i++) {
      var s = el('div', 'skel-row');
      s.style.cssText = 'height:56px;border-radius:12px;background:linear-gradient(90deg,#EDF4F8,#E2EEF4,#EDF4F8);background-size:200% 100%;animation:skel 1.2s linear infinite;margin-bottom:10px';
      box.appendChild(s);
    }
  }
  function emptyState(box, title, hint, action) {
    box.innerHTML = '';
    box.classList.add('empty');
    if (title) box.appendChild(el('b', null, title));
    if (hint) box.appendChild(el('div', null, hint));
    if (action) {
      var a = el('a', 'btn btn-outline btn-sm', action.label);
      a.href = action.href;
      a.style.marginTop = '14px';
      box.appendChild(a);
    }
  }
  function errorState(box, err, retry) {
    box.innerHTML = '';
    box.classList.add('empty');
    if (err && err.offline) {
      box.appendChild(el('b', null, 'السيرفر غير متصل'));
      box.appendChild(el('div', null, 'الصفحة شغالة كنسخة ستاتيك. البيانات الحقيقية بتظهر لما السيرفر (Node) يكون شغال على نفس العنوان.'));
    } else {
      box.appendChild(el('b', null, 'حدث خطأ في تحميل البيانات'));
      box.appendChild(el('div', null, (err && err.message) || 'حاول تحديث الصفحة.'));
      if (retry) {
        var b = el('button', 'btn btn-outline btn-sm', 'إعادة المحاولة');
        b.type = 'button';
        b.style.marginTop = '12px';
        b.addEventListener('click', retry);
        box.appendChild(b);
      }
    }
  }

  /* ---------------- forms (existing endpoints only) ---------------- */
  function formToObject(form) {
    var obj = {};
    new FormData(form).forEach(function (v, k) { obj[k] = v; });
    return obj;
  }
  function pending(btn, on) {
    if (!btn) return;
    if (on) {
      btn.dataset.label = btn.textContent;
      btn.textContent = 'لحظة…';
      btn.disabled = true;
      btn.style.opacity = '.75';
    } else {
      if (btn.dataset.label) btn.textContent = btn.dataset.label;
      btn.disabled = false;
      btn.style.opacity = '';
    }
  }
  function fieldError(form, msg) {
    var box = $('[data-form-error]', form);
    if (!box) {
      box = el('div', 'form-error');
      box.setAttribute('data-form-error', '');
      box.setAttribute('role', 'alert');
      form.insertBefore(box, form.firstChild);
    }
    box.textContent = msg;
    box.hidden = !msg;
  }

  function submitTo(form, path, body, onDone) {
    var btn = $('button[type="submit"], [data-next]:last-of-type', form) || $('.btn-gold,.btn-maroon', form);
    fieldError(form, '');
    pending(btn, true);
    return api(path, { method: 'POST', body: body })
      .then(function (data) { pending(btn, false); onDone(data); })
      .catch(function (err) {
        pending(btn, false);
        if (err.offline) {
          fieldError(form, 'السيرفر غير متصل الآن. التسجيل والدخول بيحتاجوا تشغيل السيرفر، والواجهة بس هي اللي شغالة على النسخة الستاتيك.');
        } else {
          fieldError(form, err.message);
        }
        if (window.showToast) window.showToast(err.message, '!');
      });
  }

  function initForms() {
    var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

    $$('form[data-stub]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var dest = form.getAttribute('data-stub');
        var payload = formToObject(form);

        if (page === 'login.html') {
          submitTo(form, '/api/auth/login', { phone: payload.phone, password: payload.password }, function () {
            if (window.showToast) window.showToast('تم تسجيل الدخول');
            setTimeout(function () { location.href = dest || 'dashboard.html'; }, 400);
          });
          return;
        }
        if (page === 'register.html') {
          submitTo(form, '/api/auth/register', payload, function () {
            if (window.showToast) window.showToast('تم إنشاء الحساب');
            setTimeout(function () { location.href = dest || 'dashboard.html'; }, 400);
          });
          return;
        }
        if (page === 'recharge.html' && payload.code) {
          submitTo(form, '/api/wallet/recharge', { code: payload.code }, function (data) {
            if (window.showToast) window.showToast(data.message || 'تم شحن الرصيد');
            form.reset();
            if (window.MP && window.MP.reload) window.MP.reload('wallet');
          });
          return;
        }
        if (page === 'suggestions.html') {
          var msg = payload.message || (form.querySelector('textarea') ? form.querySelector('textarea').value : '');
          submitTo(form, '/api/suggestions', { type: payload.type || 'suggestion', message: msg }, function (data) {
            if (window.showToast) window.showToast(data.message || 'تم إرسال الرسالة');
            form.reset();
          });
          return;
        }
        if (dest) location.href = dest;
      });
    });

    /* generic endpoint forms (e.g. community post) */
    $$('form[data-endpoint]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        submitTo(form, form.getAttribute('data-endpoint'), formToObject(form), function (data) {
          if (window.showToast) window.showToast(data.message || 'تم الإرسال');
          form.reset();
          var key = form.getAttribute('data-reload');
          if (key && window.MP && window.MP.reload) window.MP.reload(key);
        });
      });
    });

    /* logout links */
    $$('[data-logout]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        api('/api/auth/logout', { method: 'POST' }).catch(function () {}).then(function () {
          location.href = 'index.html';
        });
      });
    });
  }

  /* ---------------- session ---------------- */
  function initSession() {
    var nameEls = $$('[data-user-name]');
    var avatars = $$('.avatar-btn');
    if (!nameEls.length && !avatars.length) return;
    api('/api/auth/me').then(function (data) {
      if (!data.user) return;
      var u = data.user;
      nameEls.forEach(function (n) { n.textContent = u.full_name || u.first_name || 'طالب'; });
      avatars.forEach(function (a) {
        a.textContent = (u.first_name || u.full_name || 'ط').charAt(0);
        a.setAttribute('aria-label', 'حسابي — ' + (u.full_name || ''));
      });
      $$('[data-user-points]').forEach(function (n) { n.textContent = u.points != null ? u.points : '—'; });
      $$('[data-user-balance]').forEach(function (n) { n.textContent = u.wallet_balance != null ? u.wallet_balance + ' ج.م' : '—'; });
      $$('[data-user-phone]').forEach(function (n) { n.textContent = u.phone || '—'; });
      $$('[data-user-grade]').forEach(function (n) {
        n.textContent = Number(u.grade) === 1 ? 'الصف الأول الثانوي' : Number(u.grade) === 2 ? 'الصف الثاني الثانوي' : 'الصف الثالث الثانوي';
      });
    }).catch(function () {});
  }

  window.MP = window.MP || {};
  window.MP.boot = function () {
    initForms();
    initSession();
    if (window.MP.load) window.MP.load();
    if (window.MP.media) window.MP.media();
    if (window.MP.scene) window.MP.scene();
  };
})();

(function () {
  'use strict';
  var MP = window.MP = window.MP || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var api = window.MPapi;
  var motionOK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function gradeLabel(g) {
    return Number(g) === 1 ? 'الأول الثانوي' : Number(g) === 2 ? 'الثاني الثانوي' : 'الثالث الثانوي';
  }
  function money(v) {
    if (v === null || v === undefined || v === '') return '—';
    var n = Number(v);
    return (Number.isInteger(n) ? n : n.toFixed(2)) + ' ج.م';
  }
  function skel(box, rows) {
    /* keep the container's height while it is empty so the page does not jump */
    if (!box.style.minHeight && box.offsetHeight) box.style.minHeight = box.offsetHeight + 'px';
    box.innerHTML = '';
    box.classList.remove('empty');
    for (var i = 0; i < (rows || 3); i++) {
      var s = el('div', 'skel');
      box.appendChild(s);
    }
  }
  function empty(box, title, hint, action) {
    box.style.minHeight = '';
    box.innerHTML = '';
    box.classList.add('empty');
    if (title) box.appendChild(el('b', null, title));
    if (hint) box.appendChild(el('div', null, hint));
    if (action) {
      var a = el('a', 'btn btn-outline btn-sm', action.label);
      a.href = action.href;
      a.style.marginTop = '14px';
      box.appendChild(a);
    }
  }
  var offlineShown = false;
  function offlineBanner() {
    if (offlineShown) return;
    offlineShown = true;
    var main = document.getElementById('main') || document.querySelector('main');
    if (!main) return;
    var host = main.querySelector('.container') || main;
    var b = el('div', 'offline-banner');
    b.setAttribute('role', 'status');
    b.appendChild(el('span', null, 'السيرفر غير متصل — نسخة ستاتيك بدون بيانات'));
    var x = el('button', null, 'إخفاء');
    x.type = 'button';
    x.addEventListener('click', function () { b.remove(); });
    b.appendChild(x);
    host.insertBefore(b, host.firstChild);
  }

  function fail(box, err, retry) {
    box.innerHTML = '';
    box.classList.add('empty');
    if (err && err.status === 401) {
      box.appendChild(el('b', null, 'محتاج تسجيل الدخول'));
      var a = el('a', 'btn btn-maroon btn-sm', 'تسجيل الدخول');
      a.href = 'login.html';
      a.style.marginTop = '12px';
      box.appendChild(a);
      return;
    }
    if (err && err.offline) {
      offlineBanner();
      box.appendChild(el('b', null, 'السيرفر غير متصل'));
      box.appendChild(el('div', null, 'البيانات الحقيقية تظهر لما السيرفر يكون شغال.'));
    } else {
      box.appendChild(el('b', null, 'تعذّر تحميل البيانات'));
      box.appendChild(el('div', null, (err && err.message) || 'حاول تحديث الصفحة.'));
    }
    if (retry) {
      var b = el('button', 'btn btn-outline btn-sm', 'إعادة المحاولة');
      b.type = 'button';
      b.style.marginTop = '12px';
      b.addEventListener('click', retry);
      box.appendChild(b);
    }
  }

  /* ---------- shared card builders ---------- */
  function courseCard(c) {
    var card = el('article', 'course-card');
    card.setAttribute('data-card-cat', c.category === 'camp' ? 'camp' : (c.subject === 'geology' || /جيولوج/.test(c.subject || '') ? 'geo' : (/أحياء|bio/.test(c.subject || '') ? 'bio' : 'integrated')));
    var thumb = el('div', 'ph thumb has-media');
    var img = el('img');
    img.src = c.image_url || 'assets/hero-biology.jpg';
    img.alt = c.title || '';
    img.loading = 'lazy';
    img.width = 480; img.height = 300;
    thumb.appendChild(img);
    card.appendChild(thumb);

    var body = el('div', 'body');
    var row = el('div', 'row');
    row.appendChild(el('span', 'badge', gradeLabel(c.grade)));
    row.appendChild(el('span', 'badge badge-green', c.subject || ''));
    body.appendChild(row);
    body.appendChild(el('h3', null, c.title));
    if (c.description) body.appendChild(el('p', 'desc', c.description));

    var price = el('div', 'price');
    price.appendChild(el('b', null, money(c.price)));
    if (c.old_price && Number(c.old_price) > Number(c.price)) {
      var old = el('span', 'old'); old.appendChild(document.createTextNode('بدلاً من ')); var bdi = document.createElement('bdi'); bdi.textContent = money(c.old_price); old.appendChild(bdi); price.appendChild(old);
    }
    body.appendChild(price);

    var actions = el('div', 'course-actions');
    var a1 = el('a', 'btn btn-outline btn-sm', 'تفاصيل الكورس');
    a1.href = 'course.html?id=' + encodeURIComponent(c.slug || c.id);
    var a2 = el('a', 'btn btn-maroon btn-sm', 'اشترك الآن');
    a2.href = 'course.html?id=' + encodeURIComponent(c.slug || c.id);
    actions.appendChild(a1); actions.appendChild(a2);
    body.appendChild(actions);
    card.appendChild(body);
    return card;
  }

  function enrolledCard(c) {
    var total = Number(c.total_lessons || 0);
    var done = Number(c.completed_lessons || 0);
    var pct = total ? Math.round((done / total) * 100) : 0;
    var card = el('article', 'card');
    card.style.marginBottom = '12px';
    var head = el('div', 'row');
    head.style.cssText = 'justify-content:space-between;align-items:flex-start;gap:12px';
    var left = el('div');
    left.appendChild(el('h3', null, c.title));
    var meta = el('div', 'small muted');
    meta.textContent = gradeLabel(c.grade) + ' · ' + (c.subject || '') + ' · ' + done + ' من ' + total + ' محاضرة';
    left.appendChild(meta);
    head.appendChild(left);
    var go = el('a', 'btn btn-outline btn-sm', 'متابعة');
    go.href = 'my-course.html?course=' + encodeURIComponent(c.slug || c.id);
    head.appendChild(go);
    card.appendChild(head);

    var bar = el('div', 'progress-bar');
    bar.style.marginTop = '14px';
    var fill = el('i');
    fill.style.width = pct + '%';
    bar.appendChild(fill);
    card.appendChild(bar);
    return card;
  }

  /* ---------- renderers ---------- */
  MP.render = {};

  MP.render.courses = function (box) {
    var keep = box.hasAttribute('data-keep');
    var staticHtml = keep ? box.innerHTML : null;
    var grade = box.getAttribute('data-grade');
    skel(box, 3);
    api('/api/courses' + (grade ? '?grade=' + encodeURIComponent(grade) : '')).then(function (data) {
      var list = (data.courses || []);
      if (!list.length) {
        if (staticHtml !== null) { box.innerHTML = staticHtml; return; }
        empty(box, 'لا توجد كورسات متاحة الآن', 'الكورسات الجديدة تظهر هنا أول ما تُضاف.');
        return;
      }
      box.innerHTML = '';
      list.forEach(function (c) { box.appendChild(courseCard(c)); });
    }).catch(function (err) {
      if (staticHtml !== null) { box.innerHTML = staticHtml; return; }
      fail(box, err, function () { MP.render.courses(box); });
    });
  };

  MP.render.myCourses = function (box) {
    skel(box, 2);
    api('/api/my/courses').then(function (data) {
      var list = data.courses || [];
      if (!list.length) {
        empty(box, 'لسه مشترك في كورس', 'اختار كورس وابدأ أول محاضرة.', { label: 'تصفح الكورسات', href: 'courses.html' });
        return;
      }
      box.innerHTML = '';
      list.forEach(function (c) { box.appendChild(enrolledCard(c)); });
    }).catch(function (err) { fail(box, err, function () { MP.render.myCourses(box); }); });
  };

  MP.render.recommended = function (box) {
    skel(box, 2);
    Promise.all([api('/api/courses'), api('/api/my/courses').catch(function () { return { courses: [] }; })])
      .then(function (res) {
        var mine = {};
        (res[1].courses || []).forEach(function (c) { mine[c.id] = 1; });
        var list = (res[0].courses || []).filter(function (c) { return !mine[c.id]; }).slice(0, 3);
        if (!list.length) { empty(box, 'مفيش كورسات مقترحة دلوقتي', 'كل الكورسات المتاحة إنضمت بالفعل.'); return; }
        box.innerHTML = '';
        list.forEach(function (c) { box.appendChild(courseCard(c)); });
      }).catch(function (err) { fail(box, err, function () { MP.render.recommended(box); }); });
  };

  MP.render.favorites = function (box) {
    skel(box, 3);
    api('/api/favorites').then(function (data) {
      var list = data.favorites || [];
      if (!list.length) { empty(box, 'مفيش فيديوهات محفوظة', 'افتح أي محاضرة واضغط حفظ عشان تلاقيها هنا.', { label: 'تصفح الكورسات', href: 'courses.html' }); return; }
      box.innerHTML = '';
      list.forEach(function (f) {
        var card = el('article', 'card');
        card.style.marginBottom = '12px';
        card.appendChild(el('h3', null, f.title));
        var meta = el('div', 'small muted');
        meta.textContent = (f.course_title || '') + (f.duration_minutes ? ' · ' + f.duration_minutes + ' دقيقة' : '');
        card.appendChild(meta);
        var a = el('a', 'btn btn-outline btn-sm', 'فتح المحاضرة');
        a.href = 'my-course.html?course=' + encodeURIComponent(f.course_id) + '&lesson=' + encodeURIComponent(f.id);
        a.style.marginTop = '12px';
        card.appendChild(a);
        box.appendChild(card);
      });
    }).catch(function (err) { fail(box, err, function () { MP.render.favorites(box); }); });
  };

  MP.render.wallet = function (box) {
    skel(box, 3);
    api('/api/wallet').then(function (d) {
      box.innerHTML = '';
      var top = el('div', 'row');
      top.style.cssText = 'justify-content:space-between;gap:12px;margin-bottom:16px;flex-wrap:wrap';
      var bal = el('div');
      bal.appendChild(el('div', 'small muted', 'الرصيد المتبقي'));
      var b = el('b', null, money(d.wallet_balance));
      b.style.cssText = 'font-family:var(--font-display);font-size:1.875rem;font-weight:800';
      bal.appendChild(b);
      top.appendChild(bal);
      var pts = el('div', 'center');
      pts.appendChild(el('div', 'small muted', 'النقاط'));
      var pb = el('b', null, d.points != null ? d.points : '—');
      pb.style.cssText = 'font-family:var(--font-display);font-size:1.5rem;font-weight:800';
      pts.appendChild(pb);
      top.appendChild(pts);
      var go = el('a', 'btn btn-gold btn-sm', 'شحن الرصيد');
      go.href = 'recharge.html';
      top.appendChild(go);
      box.appendChild(top);

      var tx = d.transactions || [];
      if (!tx.length) {
        empty(box, 'مفيش عمليات بعد', 'كل شحن أو اشتراك هيظهر هنا بالتفصيل.');
        return;
      }
      var wrap = el('div', 'table-wrap');
      var table = el('table');
      table.innerHTML = '<thead><tr><th>النوع</th><th>المبلغ</th><th>الوصف</th><th>التاريخ</th></tr></thead>';
      var tbody = el('tbody');
      tx.forEach(function (t) {
        var tr = el('tr');
        tr.appendChild(el('td', null, t.type === 'recharge' ? 'شحن' : t.type === 'purchase' ? 'اشتراك' : t.type));
        tr.appendChild(el('td', null, money(t.amount)));
        tr.appendChild(el('td', null, t.description || '—'));
        tr.appendChild(el('td', null, t.created_at || '—'));
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      wrap.appendChild(table);
      box.appendChild(wrap);
    }).catch(function (err) { fail(box, err, function () { MP.render.wallet(box); }); });
  };

  MP.render.honor = function (box) {
    skel(box, 3);
    api('/api/honor-board').then(function (data) {
      var list = data.students || [];
      if (!list.length) { empty(box, 'لوحة الشرف فاضية حاليًا', 'الأسماء تظهر بعد كل امتحان شهري.'); return; }
      box.innerHTML = '';
      box.classList.remove('empty');
      var row = el('div', 'medal-row');
      row.setAttribute('data-carousel', '');
      list.forEach(function (s, i) {
        var card = el('article', 'medal-card');
        card.setAttribute('data-grade', s.grade);
        card.setAttribute('data-cat', s.category);
        card.appendChild(el('span', 'medal-rank', i + 1));
        var av = el('div', 'ph avatar');
        av.setAttribute('data-label', '');
        card.appendChild(av);
        card.appendChild(el('span', 'tag', s.category === 'diamond' ? 'الماسي' : s.category === 'gold' ? 'الذهبي' : 'الفضي'));
        card.appendChild(el('div', 'name', s.student_name));
        var meta = el('div', 'small muted', gradeLabel(s.grade) + (s.score ? ' · ' + s.score : ''));
        card.appendChild(meta);
        row.appendChild(card);
      });
      box.appendChild(row);
      if (window.MP && window.MP.rebuildCarousel) window.MP.rebuildCarousel(box);
    }).catch(function (err) { fail(box, err, function () { MP.render.honor(box); }); });
  };

  MP.render.stores = function (box) {
    skel(box, 3);
    api('/api/stores').then(function (data) {
      var list = data.stores || [];
      if (!list.length) { empty(box, 'مفيش منافذ مضافة', 'أقرب منفذ هيظهر هنا أول ما يُضاف.'); return; }
      box.innerHTML = '';
      box.classList.remove('empty');
      list.forEach(function (s) {
        var card = el('div', 'store-card store-row');
        var body = el('div');
        body.appendChild(el('h3', null, s.name));
        body.appendChild(el('p', null, [s.governorate, s.city, s.address].filter(Boolean).join(' — ')));
        if (s.phone) body.appendChild(el('p', 'small muted', s.phone));
        card.appendChild(body);
        box.appendChild(card);
      });
    }).catch(function (err) { fail(box, err, function () { MP.render.stores(box); }); });
  };

  MP.render.posts = function (box) {
    skel(box, 3);
    api('/api/community').then(function (data) {
      var list = data.posts || [];
      if (!list.length) { empty(box, 'المنتدى فاضي', 'أول سؤال أو مشاركة هتظهر هنا.'); return; }
      box.innerHTML = '';
      list.forEach(function (p) {
        var card = el('article', 'card');
        card.style.marginBottom = '12px';
        card.appendChild(el('h3', null, p.title));
        var meta = el('div', 'small muted', (p.author_name || 'طالب') + ' · ' + gradeLabel(p.grade) + ' · ' + (p.created_at || ''));
        card.appendChild(meta);
        var body = el('p', null, p.body);
        body.style.marginTop = '10px';
        card.appendChild(body);
        box.appendChild(card);
      });
    }).catch(function (err) { fail(box, err, function () { MP.render.posts(box); }); });
  };

  MP.render.mistakes = function (box) {
    skel(box, 3);
    api('/api/my/mistakes').then(function (data) {
      var list = data.mistakes || [];
      if (!list.length) { empty(box, 'مفيش أخطاء مسجلة', 'أي سؤال تغلط فيه في بنك الأسئلة هيظهر هنا للمراجعة.', { label: 'بنك الأسئلة', href: 'question-bank.html' }); return; }
      box.innerHTML = '';
      list.forEach(function (m) {
        var card = el('article', 'card');
        card.style.marginBottom = '12px';
        var row = el('div', 'row');
        row.appendChild(el('span', 'badge', gradeLabel(m.grade)));
        row.appendChild(el('span', 'badge badge-gold', m.subject || ''));
        card.appendChild(row);
        var q = el('h3', null, m.question_text);
        q.style.marginTop = '10px';
        card.appendChild(q);
        var opts = el('ul');
        opts.style.cssText = 'margin-top:10px;display:grid;gap:6px;font-size:var(--t-small)';
        (m.options || []).forEach(function (o, i) {
          var li = el('li');
          var mark = i === m.correct_index ? '✓ ' : (i === m.selected_index ? '✕ ' : '· ');
          li.textContent = mark + o;
          li.style.color = i === m.correct_index ? 'var(--green)' : (i === m.selected_index ? 'var(--danger)' : 'var(--muted)');
          opts.appendChild(li);
        });
        card.appendChild(opts);
        if (m.explanation) {
          var ex = el('p', 'small muted', 'التفسير: ' + m.explanation);
          ex.style.marginTop = '10px';
          card.appendChild(ex);
        }
        box.appendChild(card);
      });
    }).catch(function (err) { fail(box, err, function () { MP.render.mistakes(box); }); });
  };

  MP.render.suggestions = function (box) {
    skel(box, 2);
    api('/api/suggestions').then(function (data) {
      var list = data.suggestions || [];
      if (!list.length) { empty(box, 'مفيش رسائل سابقة', 'اكتب اقتراحك أو مشكلتك من الفورم فوق.'); return; }
      box.innerHTML = '';
      list.forEach(function (s) {
        var card = el('article', 'card');
        card.style.marginBottom = '12px';
        var row = el('div', 'row');
        row.appendChild(el('span', 'badge', s.type === 'problem' ? 'مشكلة' : 'اقتراح'));
        row.appendChild(el('span', 'small muted', s.created_at || ''));
        card.appendChild(row);
        var body = el('p', null, s.message);
        body.style.marginTop = '10px';
        card.appendChild(body);
        box.appendChild(card);
      });
    }).catch(function (err) { fail(box, err, function () { MP.render.suggestions(box); }); });
  };

  MP.render.questions = function (box) {
    skel(box, 3);
    api('/api/questions').then(function (data) {
      var list = data.questions || [];
      if (!list.length) { empty(box, 'بنك الأسئلة فاضي حاليًا', 'الأسئلة تظهر هنا بعد إضافتها من لوحة الإدارة.'); return; }
      box.innerHTML = '';
      list.slice(0, 60).forEach(function (q) {
        var card = el('article', 'card');
        card.style.marginBottom = '12px';
        var row = el('div', 'row');
        row.appendChild(el('span', 'badge', gradeLabel(q.grade)));
        row.appendChild(el('span', 'badge badge-blue', q.subject || ''));
        card.appendChild(row);
        var qt = el('h3', null, q.question_text);
        qt.style.marginTop = '10px';
        card.appendChild(qt);
        var opts = el('div');
        opts.style.cssText = 'display:grid;gap:8px;margin-top:12px';
        (q.options || []).forEach(function (o, i) {
          var b = el('button', 'btn btn-outline btn-sm', o);
          b.type = 'button';
          b.style.cssText = 'justify-content:flex-start;text-align:start;white-space:normal';
          b.addEventListener('click', function () {
            opts.querySelectorAll('button').forEach(function (x) { x.disabled = true; x.style.opacity = '.7'; });
            api('/api/questions/' + q.id + '/answer', { method: 'POST', body: { selected_index: i } })
              .then(function (res) {
                b.style.opacity = '1';
                b.style.borderColor = res.is_correct ? 'var(--green)' : 'var(--danger)';
                b.style.color = res.is_correct ? 'var(--green)' : 'var(--danger)';
                var feedback = el('p', 'small', res.is_correct ? 'إجابة صحيحة ✓ +5 نقاط' : 'إجابة غير صحيحة');
                feedback.style.cssText = 'margin-top:10px;color:' + (res.is_correct ? 'var(--green)' : 'var(--danger)');
                card.appendChild(feedback);
                if (res.explanation) {
                  var ex = el('p', 'small muted', res.explanation);
                  ex.style.marginTop = '6px';
                  card.appendChild(ex);
                }
              })
              .catch(function (err) {
                opts.querySelectorAll('button').forEach(function (x) { x.disabled = false; x.style.opacity = ''; });
                if (window.showToast) window.showToast(err.status === 401 ? 'سجّل الدخول عشان تحل الأسئلة' : err.message, '!');
              });
          });
          opts.appendChild(b);
        });
        card.appendChild(opts);
        box.appendChild(card);
      });
    }).catch(function (err) { fail(box, err, function () { MP.render.questions(box); }); });
  };

  /* ---------- lesson player ---------- */
  MP.render.lessons = function (box) {
    var listBox = box;
    var frame = $('#external-video-frame');
    var title = $('#lesson-title');
    var desc = $('#lesson-desc');
    var params = new URLSearchParams(location.search);
    skel(listBox, 3);

    api('/api/my/courses').then(function (data) {
      var courses = data.courses || [];
      if (!courses.length) {
        empty(listBox, 'مفيش كورسات مشترك فيها', 'اختار كورس الأول.', { label: 'تصفح الكورسات', href: 'courses.html' });
        if (title) title.textContent = 'اختر محاضرة لبدء المشاهدة';
        return;
      }
      var wanted = params.get('course');
      var current = courses.filter(function (c) { return String(c.slug) === String(wanted) || String(c.id) === String(wanted); })[0] || courses[0];
      return api('/api/courses/' + encodeURIComponent(current.slug || current.id)).then(function (detail) {
        var lessons = detail.lessons || [];
        listBox.innerHTML = '';
        listBox.classList.remove('empty');
        var head = el('div', 'row');
        head.style.cssText = 'justify-content:space-between;margin-bottom:12px;flex-wrap:wrap;gap:8px';
        head.appendChild(el('h3', null, current.title));
        if (courses.length > 1) {
          var sel = el('select');
          sel.style.cssText = 'padding:8px 12px;border-radius:10px;border:1px solid var(--line-strong)';
          courses.forEach(function (c) {
            var o = el('option', null, c.title);
            o.value = c.slug || c.id;
            if (c.id === current.id) o.selected = true;
            sel.appendChild(o);
          });
          sel.addEventListener('change', function () { location.href = 'my-course.html?course=' + encodeURIComponent(sel.value); });
          head.appendChild(sel);
        }
        listBox.appendChild(head);

        if (!lessons.length) { empty(listBox, 'الكورس لسه من غير محاضرات', 'المحاضرات تظهر هنا أول ما تُضاف.'); return; }

        var ul = el('div');
        lessons.forEach(function (l, i) {
          var row = el('div', 'lesson');
          row.appendChild(el('span', 'n', i + 1));
          row.appendChild(el('span', null, l.title));
          row.appendChild(el('span', 'dur', l.duration_minutes ? l.duration_minutes + ' د' : ''));
          if (l.is_locked) {
            var lock = el('span', 'badge', 'مقفول');
            row.appendChild(lock);
          } else {
            var open = el('button', 'btn btn-outline btn-sm', 'تشغيل');
            open.type = 'button';
            open.addEventListener('click', function () { play(l, open); });
            row.appendChild(open);
          }
          ul.appendChild(row);
        });
        listBox.appendChild(ul);

        var wantedLesson = params.get('lesson');
        var auto = lessons.filter(function (l) { return String(l.id) === String(wantedLesson); })[0];
        if (auto && !auto.is_locked) play(auto, null);
      });
    }).catch(function (err) { fail(listBox, err, function () { MP.render.lessons(listBox); }); });

    function play(lesson, btn) {
      if (btn) { btn.disabled = true; btn.textContent = 'لحظة…'; }
      api('/api/lessons/' + lesson.id + '/playback').then(function (p) {
        if (btn) { btn.disabled = false; btn.textContent = 'تشغيل'; }
        if (title) title.textContent = p.title || lesson.title;
        if (desc) desc.textContent = 'المحاضرة بتتشغل من منصة الاستضافة الخارجية.';
        if (frame) {
          frame.classList.remove('ph');
          frame.innerHTML = '';
          if (p.embed_url) {
            var iframe = el('iframe');
            iframe.src = p.embed_url;
            iframe.style.cssText = 'width:100%;aspect-ratio:16/9;border:0;border-radius:var(--r)';
            iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture');
            iframe.setAttribute('allowfullscreen', '');
            iframe.title = p.title || lesson.title;
            frame.appendChild(iframe);
          } else {
            frame.appendChild(el('p', 'small muted', 'المحاضرة دي لسه من غير فيديو.'));
          }
        }
        var done = el('button', 'btn btn-maroon btn-sm', 'تم إنهاء المحاضرة');
        done.type = 'button';
        done.style.marginTop = '14px';
        done.addEventListener('click', function () {
          done.disabled = true;
          api('/api/lessons/' + lesson.id + '/complete', { method: 'POST' }).then(function () {
            if (window.showToast) window.showToast('تم تسجيل إنهاء المحاضرة');
            done.textContent = 'تم ✓';
          }).catch(function (err) {
            done.disabled = false;
            if (window.showToast) window.showToast(err.message, '!');
          });
        });
        if (frame && frame.parentNode) frame.parentNode.insertBefore(done, frame.nextSibling);
      }).catch(function (err) {
        if (btn) { btn.disabled = false; btn.textContent = 'تشغيل'; }
        if (window.showToast) window.showToast(err.message, '!');
      });
    }
  };

  /* ---------- boot the page's live regions ---------- */
  MP.load = function () {
    var map = {
      courses: MP.render.courses,
      'my-courses': MP.render.myCourses,
      recommended: MP.render.recommended,
      favorites: MP.render.favorites,
      wallet: MP.render.wallet,
      honor: MP.render.honor,
      stores: MP.render.stores,
      posts: MP.render.posts,
      mistakes: MP.render.mistakes,
      suggestions: MP.render.suggestions,
      questions: MP.render.questions,
      lessons: MP.render.lessons
    };
    Object.keys(map).forEach(function (key) {
      $$('[data-live="' + key + '"]').forEach(function (box) { map[key](box); });
    });
  };
  var aliases = { 'my-courses': 'myCourses' };
  MP.reload = function (key) {
    var box = $('[data-live="' + key + '"]');
    var fn = MP.render[aliases[key] || key];
    if (box && fn) fn(box);
  };
})();

(function () {
  'use strict';
  var MP = window.MP = window.MP || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var motionOK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia('(pointer: coarse)').matches;

  /* ---------- carousel rebuild (after live data replaces the row) ---------- */
  MP.rebuildCarousel = function (box) {
    var track = $('.medal-row,.carousel-track', box);
    if (!track || !window.MP || !window.MP.initCarouselsFor) return;
  };

  /* ---------- video: play only while on screen, never under reduced motion ---------- */
  MP.media = function () {
    var vids = $$('video[data-ambient]');
    if (!vids.length) return;
    if (!motionOK) {
      vids.forEach(function (v) { v.pause(); v.removeAttribute('autoplay'); });
      return;
    }
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.15 });
    vids.forEach(function (v) { io.observe(v); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) vids.forEach(function (v) { v.pause(); });
    });
  };

  /* ---------- Three.js specimen: one DNA helix, subject-derived ---------- */
  MP.scene = function () {
    var host = $('[data-specimen]');
    if (!host) return;
    var fallback = $('.specimen-fallback', host);
    var label = $('.specimen-label', host);

    function showFallback() {
      if (fallback) fallback.style.display = 'block';
      host.classList.add('is-static');
    }
    function hasWebGL() {
      try {
        var c = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
      } catch (e) { return false; }
    }
    if (!motionOK || coarse || window.innerWidth < 1024 || !hasWebGL()) { showFallback(); return; }

    var started = false;
    function start() {
      if (started) return;
      started = true;
      import('./vendor/three.module.min.js').then(function (THREE) {
        var w = host.clientWidth, h = host.clientHeight;
        var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(w, h, false);
        renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
        host.appendChild(renderer.domElement);
        if (fallback) fallback.style.display = 'none';

        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
        camera.position.set(0, 0, 9.8);

        var group = new THREE.Group();
        scene.add(group);

        var TURNS = 3.2, STEPS = 84, RADIUS = 1.35, HEIGHT = 5.1;
        var strandGeo = new THREE.SphereGeometry(0.085, 10, 10);
        var matA = new THREE.MeshBasicMaterial({ color: 0x5FD3E8 });
        var matB = new THREE.MeshBasicMaterial({ color: 0xF2A93B });
        var strandA = new THREE.InstancedMesh(strandGeo, matA, STEPS);
        var strandB = new THREE.InstancedMesh(strandGeo, matB, STEPS);
        var m = new THREE.Matrix4();
        var rungPts = [];
        for (var i = 0; i < STEPS; i++) {
          var t = i / (STEPS - 1);
          var a = t * Math.PI * 2 * TURNS;
          var y = (t - 0.5) * HEIGHT;
          var x1 = Math.cos(a) * RADIUS, z1 = Math.sin(a) * RADIUS;
          var x2 = Math.cos(a + Math.PI) * RADIUS, z2 = Math.sin(a + Math.PI) * RADIUS;
          m.makeTranslation(x1, y, z1); strandA.setMatrixAt(i, m);
          m.makeTranslation(x2, y, z2); strandB.setMatrixAt(i, m);
          if (i % 2 === 0) {
            rungPts.push(x1, y, z1, x2, y, z2);
          }
        }
        strandA.instanceMatrix.needsUpdate = true;
        strandB.instanceMatrix.needsUpdate = true;
        group.add(strandA, strandB);

        var rungGeo = new THREE.BufferGeometry();
        rungGeo.setAttribute('position', new THREE.Float32BufferAttribute(rungPts, 3));
        var rungs = new THREE.LineSegments(rungGeo, new THREE.LineBasicMaterial({ color: 0x2E6E86, transparent: true, opacity: 0.6 }));
        group.add(rungs);

        group.rotation.z = 0.16;

        var pointer = { x: 0, y: 0 };
        host.addEventListener('pointermove', function (e) {
          var r = host.getBoundingClientRect();
          pointer.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
          pointer.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
        });
        host.addEventListener('pointerleave', function () { pointer.x = 0; pointer.y = 0; });

        var visible = true, raf = null, last = 0;
        var io = new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
          if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
        }, { threshold: 0.05 });
        io.observe(host);

        function tick(now) {
          raf = null;
          if (!visible) return;
          var dt = Math.min((now - last) / 1000, 0.05);
          last = now;
          group.rotation.y += dt * 0.28;
          group.rotation.x += (pointer.y * 0.22 - group.rotation.x) * 0.06;
          group.position.x += (pointer.x * 0.5 - group.position.x) * 0.06;
          renderer.render(scene, camera);
          raf = requestAnimationFrame(tick);
        }

        function resize() {
          w = host.clientWidth; h = host.clientHeight;
          if (!w || !h) return;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
        }
        window.addEventListener('resize', resize, { passive: true });

        last = performance.now();
        raf = requestAnimationFrame(tick);

        document.addEventListener('visibilitychange', function () {
          if (document.hidden) { if (raf) { cancelAnimationFrame(raf); raf = null; } }
          else if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
        });
        window.addEventListener('pagehide', function () {
          if (raf) cancelAnimationFrame(raf);
          strandGeo.dispose(); matA.dispose(); matB.dispose();
          rungGeo.dispose(); rungs.material.dispose();
          renderer.dispose();
        });
        if (label) label.textContent = 'حلزون DNA مزدوج — نموذج تفاعلي، حرّك المؤشر للتأثير';
      }).catch(function () {
        showFallback();
      });
    }

    if ('IntersectionObserver' in window) {
      var once = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { once.disconnect(); start(); }
      }, { rootMargin: '200px' });
      once.observe(host);
    } else {
      start();
    }
  };
})();
