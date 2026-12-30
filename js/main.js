/* منصة د. محمود محمد ضيف — أستاذ العلوم المتكاملة والأحياء والجيولوجيا
   Plain vanilla JS, zero build step, progressive enhancement across all pages. */
(function () {
  'use strict';

  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- toast notifications ---------- */
  var toastStack;
  function showToast(msg, icon) {
    if (!toastStack) {
      toastStack = document.createElement('div');
      toastStack.className = 'toast-stack';
      toastStack.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastStack);
    }
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<span class="toast-ico">' + (icon || '✓') + '</span><span></span>';
    el.lastChild.textContent = msg;
    toastStack.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('is-open'); });
    setTimeout(function () {
      el.classList.remove('is-open');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
    }, 3200);
  }
  window.showToast = showToast;

  /* ---------- brand logo upgrade (all pages) ---------- */
  function upgradeLogos() {
    qsa('.logo-ph').forEach(function (el) {
      if (el.getAttribute('data-upgraded')) return;
      el.innerHTML = '<img class="site-logo-img" src="logo.png" alt="شعار منصة د. محمود محمد ضيف">';
      el.setAttribute('data-upgraded', '1');
    });
  }

  /* ---------- replace empty/generic placeholders with crisp icons ---------- */
  function upgradeEmptyPlaceholders() {
    var userSvg = '<svg class="ph-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>';
    var bookSvg = '<svg class="ph-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>';
    var sparkSvg = '<svg class="ph-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8H20l-4.9 3.6 1.9 5.8-5-3.6-5 3.6 1.9-5.8L4 8.8h6.1z"/></svg>';

    qsa('.ph').forEach(function (el) {
      if (el.querySelector('img, svg')) {
        el.classList.add('has-media');
        return;
      }
      var label = el.getAttribute('data-label') || '';
      if (el.classList.contains('ph-round') || el.classList.contains('avatar')) {
        el.innerHTML = userSvg;
        el.classList.add('has-icon');
      } else if (label === 'بوستر' || label === 'منفذ') {
        el.innerHTML = bookSvg;
        el.classList.add('has-icon');
      } else if (el.classList.contains('ico')) {
        el.innerHTML = sparkSvg;
        el.classList.add('has-icon');
      }
    });
  }

  /* ---------- active nav & header scroll state ---------- */
  function initHeader() {
    var header = qs('.site-header, .app-header');
    if (header) {
      function onScroll() {
        header.classList.toggle('is-scrolled', window.scrollY > 12);
      }
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    var page = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    qsa('.nav-links a, .side-list a').forEach(function (a) {
      var href = (a.getAttribute('href') || '').split('#')[0].toLowerCase();
      if (href && href === page) a.classList.add('is-active');
    });
  }

  /* ---------- scroll to top button ---------- */
  function initScrollTop() {
    var btn = document.createElement('button');
    btn.className = 'scroll-top';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'العودة للأعلى');
    btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg>';
    document.body.appendChild(btn);
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    window.addEventListener('scroll', function () {
      btn.classList.toggle('is-visible', window.scrollY > 420);
    }, { passive: true });
  }

  /* ---------- scroll reveal ---------- */
  function initReveal() {
    var targets = qsa('.reveal');
    if (!targets.length || !('IntersectionObserver' in window)) {
      targets.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* ---------- mobile drawer ---------- */
  function initDrawer() {
    var drawer = qs('#drawer');
    if (!drawer) return;
    function open() {
      drawer.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }
    function close() {
      drawer.classList.remove('is-open');
      document.body.style.overflow = '';
    }
    qsa('[data-drawer-open]').forEach(function (b) { b.addEventListener('click', open); });
    qsa('[data-drawer-close], #drawer').forEach(function (b) {
      b.addEventListener('click', function (e) {
        if (e.target === b || b.hasAttribute('data-drawer-close')) close();
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) close();
    });
  }

  /* ---------- tabs ---------- */
  function initTabs() {
    qsa('[data-tabs]').forEach(function (group) {
      var tabs = qsa('.tab, .chip', group);
      tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          tabs.forEach(function (t) { t.classList.remove('is-active'); });
          tab.classList.add('is-active');
          var target = tab.getAttribute('data-panel');
          if (!target) return;
          var scope = group.getAttribute('data-tabs');
          qsa('[data-panel-id]').forEach(function (p) {
            if (p.getAttribute('data-scope') === scope) {
              p.classList.toggle('hidden', p.getAttribute('data-panel-id') !== target);
            }
          });
        });
      });
    });
  }

  /* ---------- accordions ---------- */
  function initAccordions() {
    qsa('.acc-head').forEach(function (head) {
      head.addEventListener('click', function () {
        var acc = head.closest('.acc');
        if (acc) acc.classList.toggle('is-open');
      });
    });
  }

  /* ---------- horizontal carousels (RTL-safe) ---------- */
  function initCarousels() {
    qsa('[data-carousel]').forEach(function (wrap) {
      var track = qs('.carousel-track, .medal-row', wrap);
      var dots = qsa('.dot', wrap);
      if (!track) return;
      function sync() {
        if (!dots.length) return;
        var max = track.scrollWidth - track.clientWidth;
        var ratio = max > 0 ? Math.abs(track.scrollLeft) / max : 0;
        var idx = Math.min(dots.length - 1, Math.max(0, Math.round(ratio * (dots.length - 1))));
        dots.forEach(function (d, i) { d.classList.toggle('is-active', i === idx); });
      }
      track.addEventListener('scroll', sync, { passive: true });
      dots.forEach(function (dot, idx) {
        dot.addEventListener('click', function () {
          var max = track.scrollWidth - track.clientWidth;
          var ratio = dots.length > 1 ? idx / (dots.length - 1) : 0;
          var isRtl = getComputedStyle(track).direction === 'rtl';
          track.scrollTo({ left: (isRtl ? -1 : 1) * max * ratio, behavior: 'smooth' });
        });
      });
      qsa('[data-carousel-prev],[data-carousel-next]', wrap).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var dir = btn.hasAttribute('data-carousel-next') ? -1 : 1;
          track.scrollBy({ left: dir * track.clientWidth * 0.85, behavior: 'smooth' });
        });
      });
    });
  }

  /* ---------- modals ---------- */
  function initModals() {
    qsa('[data-modal-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var m = qs('#' + btn.getAttribute('data-modal-open'));
        if (m) m.classList.add('is-open');
      });
    });
    qsa('.modal').forEach(function (m) {
      m.addEventListener('click', function (e) {
        if (e.target === m || e.target.hasAttribute('data-modal-close')) m.classList.remove('is-open');
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        qsa('.modal.is-open').forEach(function (m) { m.classList.remove('is-open'); });
      }
    });
  }

  /* ---------- multi-step register ---------- */
  function initSteps() {
    var form = qs('[data-multistep]');
    if (!form) return;
    var steps = qsa('[data-step]', form);
    var bars = qsa('.steps .s', form);
    var i = 0;
    function render() {
      steps.forEach(function (s, idx) { s.classList.toggle('hidden', idx !== i); });
      bars.forEach(function (b, idx) { b.classList.toggle('is-done', idx <= i); });
    }
    qsa('[data-next]', form).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        if (i < steps.length - 1) { i++; render(); }
      });
    });
    qsa('[data-prev]', form).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        if (i > 0) { i--; render(); }
      });
    });
    render();
  }

  /* ---------- form submits (connected to Node.js backend API when served over HTTP) ---------- */
  function apiFetch(url, options) {
    var opts = Object.assign({ credentials: 'same-origin', headers: {} }, options || {});
    if (opts.body && typeof opts.body === 'object' && !(opts.body instanceof FormData)) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    }
    return fetch(url, opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw new Error(data.error || 'حدث خطأ أثناء الاتصال بالسيرفر.');
        return data;
      });
    });
  }

  function formToObject(form) {
    var obj = {};
    var fd = new FormData(form);
    fd.forEach(function (v, k) { obj[k] = v; });
    return obj;
  }

  function initForms() {
    var isHttp = window.location.protocol === 'http:' || window.location.protocol === 'https:';
    var page = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();

    qsa('form[data-stub]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var note = qs('[data-stub-note]', form) || qs('#stub-note');
        var dest = form.getAttribute('data-stub');
        var payload = formToObject(form);

        if (!isHttp) {
          if (note) { note.classList.remove('hidden'); showToast('تم تنفيذ الإجراء'); }
          else if (dest) { window.location.href = dest; }
          return;
        }

        if (page === 'login.html' && form.getAttribute('data-panel-id') === 'phone') {
          apiFetch('/api/auth/login', { method: 'POST', body: payload })
            .then(function () {
              showToast('تم تسجيل الدخول بنجاح');
              setTimeout(function () { window.location.href = dest || 'dashboard.html'; }, 350);
            })
            .catch(function (err) { showToast(err.message, '!'); });
          return;
        }

        if (page === 'register.html') {
          apiFetch('/api/auth/register', { method: 'POST', body: payload })
            .then(function () {
              showToast('تم إنشاء الحساب وحفظه بنجاح');
              setTimeout(function () { window.location.href = dest || 'dashboard.html'; }, 400);
            })
            .catch(function (err) { showToast(err.message, '!'); });
          return;
        }

        if (page === 'recharge.html' && payload.code) {
          apiFetch('/api/wallet/recharge', { method: 'POST', body: { code: payload.code } })
            .then(function (data) {
              showToast(data.message || 'تم شحن الرصيد بنجاح');
              if (note) note.classList.remove('hidden');
              form.reset();
            })
            .catch(function (err) { showToast(err.message, '!'); });
          return;
        }

        if (page === 'suggestions.html' && (payload.message || qs('textarea', form))) {
          var msg = payload.message || (qs('textarea', form) ? qs('textarea', form).value : '');
          apiFetch('/api/suggestions', { method: 'POST', body: { type: payload.type || 'suggestion', message: msg } })
            .then(function (data) {
              showToast(data.message || 'تم إرسال الرسالة بنجاح');
              if (note) note.classList.remove('hidden');
              form.reset();
            })
            .catch(function (err) { showToast(err.message, '!'); });
          return;
        }

        if (note) {
          note.classList.remove('hidden');
          showToast('تم تنفيذ الإجراء');
        } else if (dest) {
          window.location.href = dest;
        }
      });
    });

    if (isHttp) {
      var sideWho = qs('.side-card .who b');
      if (sideWho) {
        apiFetch('/api/auth/me')
          .then(function (data) {
            if (data.user) {
              sideWho.textContent = data.user.full_name;
              var sub = qs('.side-card .who span');
              if (sub) sub.textContent = 'الرصيد: ' + data.user.wallet_balance + ' ج.م';
              var pts = qsa('.side-stats b');
              if (pts[0] && data.stats) pts[0].textContent = data.stats.completed_lessons;
              if (pts[1]) pts[1].textContent = data.user.points;
              var av = qs('.avatar-btn');
              if (av && data.user.first_name) av.textContent = data.user.first_name.charAt(0);
            }
          })
          .catch(function () { /* not logged in */ });
      }
    }
  }

  /* ---------- password visibility ---------- */
  function initPasswordToggles() {
    qsa('[data-toggle-pass]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var input = qs('#' + btn.getAttribute('data-toggle-pass'));
        if (!input) return;
        input.type = input.type === 'password' ? 'text' : 'password';
      });
    });
  }

  /* ---------- search filter for lists ---------- */
  function initFilters() {
    qsa('[data-filter-input]').forEach(function (input) {
      var scopeSel = input.getAttribute('data-filter-input');
      input.addEventListener('input', function () {
        var term = input.value.trim();
        qsa(scopeSel).forEach(function (item) {
          var hit = !term || item.textContent.indexOf(term) !== -1;
          item.classList.toggle('hidden', !hit);
        });
      });
    });
  }

  /* ---------- category chips filter ---------- */
  function initCategoryFilter() {
    qsa('[data-cat-filter]').forEach(function (group) {
      var chips = qsa('[data-cat]', group);
      var scope = qs(group.getAttribute('data-cat-filter'));
      if (!scope) return;
      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          chips.forEach(function (c) { c.classList.remove('is-active'); });
          chip.classList.add('is-active');
          var cat = chip.getAttribute('data-cat');
          qsa('[data-card-cat]', scope).forEach(function (card) {
            var show = cat === 'all' || card.getAttribute('data-card-cat') === cat;
            card.classList.toggle('hidden', !show);
          });
        });
      });
    });
  }

  /* ---------- floating helper buttons ---------- */
  function initFloatingHelpers() {
    qsa('.floating-bar .fab').forEach(function (fab) {
      fab.addEventListener('click', function () {
        if (fab.classList.contains('fab-chat')) {
          showToast('تواصل مع دعم منصة د. محمود محمد ضيف عبر صفحة المساعدة', '💬');
        } else {
          showToast('مرحبًا بك في منصة د. محمود محمد ضيف — علوم متكاملة • أحياء • جيولوجيا', '?');
        }
      });
    });
  }

  /* ---------- scroll progress bar ---------- */
  function initScrollProgress() {
    var bar = document.createElement('div');
    bar.className = 'scroll-progress';
    document.body.appendChild(bar);
    function update() {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      bar.style.width = pct + '%';
    }
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ---------- 3D interactive tilt cards with dynamic glare ---------- */
  function init3DTilt() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

    qsa('.course-card, .year-card, .feature, .about-card, .stat-card').forEach(function (card) {
      card.classList.add('tilt-3d');
      var maxTilt = card.classList.contains('about-card') ? 4 : 8;

      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = e.clientX - r.left;
        var y = e.clientY - r.top;
        var px = x / r.width;
        var py = y / r.height;
        var rx = (0.5 - py) * maxTilt * 2;
        var ry = (px - 0.5) * maxTilt * 2;

        card.style.setProperty('--glare-x', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--glare-y', (py * 100).toFixed(1) + '%');
        card.style.transform = 'perspective(1000px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-4px) scale(1.015)';
      });

      card.addEventListener('pointerleave', function () {
        card.style.transform = '';
      });
    });
  }

  /* ---------- button ripple micro-interaction ---------- */
  function initButtonRipples() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.btn');
      if (!btn) return;
      var r = btn.getBoundingClientRect();
      var size = Math.max(r.width, r.height);
      var ripple = document.createElement('span');
      ripple.className = 'btn-ripple';
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = (e.clientX - r.left - size / 2) + 'px';
      ripple.style.top = (e.clientY - r.top - size / 2) + 'px';
      btn.appendChild(ripple);
      setTimeout(function () { if (ripple.parentNode) ripple.parentNode.removeChild(ripple); }, 600);
    });
  }

  /* ---------- 3D rotating DNA & molecular particle hero canvas ---------- */
  function initHero3DCanvas() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var hero = qs('.hero');
    if (!hero) return;

    var canvas = document.createElement('canvas');
    canvas.className = 'hero-3d-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    hero.insertBefore(canvas, hero.firstChild);

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var mouseX = 0, mouseY = 0;
    var rafId = null;
    var visible = true;

    function resize() {
      w = hero.clientWidth;
      h = hero.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    var particles = [];
    for (var i = 0; i < 38; i++) {
      particles.push({
        x: Math.random(),
        y: Math.random(),
        z: 0.3 + Math.random() * 0.7,
        vx: (Math.random() - 0.5) * 0.00045,
        vy: (Math.random() - 0.5) * 0.00045,
        color: i % 3 === 0 ? 'rgba(252,211,77,' : 'rgba(72,202,228,'
      });
    }

    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      mouseX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      mouseY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
      });
      io.observe(hero);
    }

    var t = 0;
    function draw() {
      rafId = requestAnimationFrame(draw);
      if (!visible || !w || !h) return;
      t += 0.018;
      ctx.clearRect(0, 0, w, h);

      // 3D floating molecular particles with subtle depth links
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > 1) p.vx *= -1;
        if (p.y < 0 || p.y > 1) p.vy *= -1;

        var px = p.x * w + mouseX * 14 * p.z;
        var py = p.y * h + mouseY * 10 * p.z;
        var r = 1.6 + p.z * 2.4;

        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fillStyle = p.color + (0.28 + p.z * 0.35).toFixed(2) + ')';
        ctx.fill();

        for (var j = i + 1; j < particles.length; j++) {
          var q = particles[j];
          var qx = q.x * w + mouseX * 14 * q.z;
          var qy = q.y * h + mouseY * 10 * q.z;
          var dx = px - qx, dy = py - qy;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 115) {
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(qx, qy);
            ctx.strokeStyle = 'rgba(72,202,228,' + ((1 - dist / 115) * 0.16).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      // 3D rotating DNA double helix on the left edge of the hero
      var helixX = w * (w > 860 ? 0.14 : 0.5);
      var helixRadius = w > 860 ? 52 : 38;
      var steps = 22;
      for (var k = 0; k < steps; k++) {
        var frac = k / (steps - 1);
        var y = frac * (h * 0.92) + h * 0.04;
        var angle = frac * Math.PI * 3.4 + t;
        var x1 = helixX + Math.sin(angle) * helixRadius + mouseX * 18;
        var x2 = helixX + Math.sin(angle + Math.PI) * helixRadius + mouseX * 18;
        var z1 = Math.cos(angle);
        var z2 = Math.cos(angle + Math.PI);

        // connecting rung
        ctx.beginPath();
        ctx.moveTo(x1, y);
        ctx.lineTo(x2, y);
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // strand A (cyan)
        ctx.beginPath();
        ctx.arc(x1, y, 3.2 + (z1 + 1) * 2.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,180,216,' + (0.35 + (z1 + 1) * 0.30).toFixed(2) + ')';
        ctx.fill();

        // strand B (amber gold)
        ctx.beginPath();
        ctx.arc(x2, y, 3.2 + (z2 + 1) * 2.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(252,211,77,' + (0.32 + (z2 + 1) * 0.30).toFixed(2) + ')';
        ctx.fill();
      }
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    draw();
  }

  document.addEventListener('DOMContentLoaded', function () {
    upgradeLogos();
    upgradeEmptyPlaceholders();
    initHeader();
    initScrollProgress();
    initScrollTop();
    initReveal();
    init3DTilt();
    initButtonRipples();
    initDrawer();
    initTabs();
    initAccordions();
    initCarousels();
    initModals();
    initSteps();
    initForms();
    initPasswordToggles();
    initFilters();
    initCategoryFilter();
    initFloatingHelpers();
  });
})();
