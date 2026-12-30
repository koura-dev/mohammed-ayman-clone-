/* منصة د. محمود محمد ضيف — طبقة الواجهة
   Vanilla JS, no build step. Progressive enhancement: everything renders
   without this file, the file only adds behaviour, motion and data. */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var motionOK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia('(pointer: coarse)').matches;

  if (motionOK) document.documentElement.classList.add('js-motion');

  /* ---------------- toast ---------------- */
  var stack;
  function showToast(msg, icon) {
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'toast-stack';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<span class="toast-ico" aria-hidden="true"></span><span class="toast-msg"></span>';
    el.firstChild.textContent = icon || '✓';
    el.lastChild.textContent = msg;
    stack.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('is-open'); });
    setTimeout(function () {
      el.classList.remove('is-open');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 320);
    }, 3800);
  }
  window.showToast = showToast;

  /* ---------------- company credit ---------------- */
  function applyBrand() {
    var b = window.MP_BRAND || {};
    if (!b.domain) return;
    $$('[data-brand-link]').forEach(function (a) {
      a.textContent = b.domain;
      a.href = 'https://' + b.domain;
    });
  }

  /* ---------------- brand mark ---------------- */
  function upgradeLogos() {
    $$('.logo-ph').forEach(function (el) {
      if (el.dataset.upgraded) return;
      var img = document.createElement('img');
      img.className = 'site-logo-img';
      img.src = el.closest('.site-header') ? 'logo-header.png' : 'logo.png';
      img.alt = 'شعار منصة د. محمود محمد ضيف';
      img.width = 38; img.height = 38;
      img.decoding = 'async';
      el.insertBefore(img, el.firstChild);
      el.dataset.upgraded = '1';
    });
  }

  /* ---------------- placeholders -> icons ---------------- */
  var ICONS = {
    user: '<svg class="ph-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>',
    book: '<svg class="ph-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    play: '<svg class="ph-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M8 5.5v13l11-6.5z"/></svg>'
  };
  function upgradePlaceholders() {
    $$('.ph').forEach(function (el) {
      if (el.querySelector('img,svg,video')) { el.classList.add('has-media'); return; }
      if (el.classList.contains('ph-round') || el.classList.contains('avatar')) {
        el.innerHTML = ICONS.user; el.classList.add('has-icon');
      } else if (el.classList.contains('ico')) {
        el.innerHTML = ICONS.play; el.classList.add('has-icon');
      }
    });
  }

  /* ---------------- header + active nav ---------------- */
  function initHeader() {
    var header = $('.site-header,.app-header');
    if (header) {
      var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
    var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    $$('.nav-links a, .side-list a, .drawer-panel a').forEach(function (a) {
      var href = (a.getAttribute('href') || '').split('#')[0].toLowerCase();
      if (href && href === page) {
        a.classList.add('is-active');
        if (a.closest('.nav-links')) a.setAttribute('aria-current', 'page');
      }
    });
  }

  /* ---------------- drawer (focus-safe) ---------------- */
  function initDrawer() {
    var drawer = $('#drawer');
    if (!drawer) return;
    var panel = $('.drawer-panel', drawer);
    var opener = null;
    function focusables() {
      return $$('a[href],button:not([disabled])', panel).filter(function (el) { return el.offsetParent !== null; });
    }
    function open(btn) {
      opener = btn || document.activeElement;
      drawer.classList.add('is-open');
      drawer.removeAttribute('inert');
      document.body.style.overflow = 'hidden';
      $$('[data-drawer-open]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
      var f = focusables();
      if (f.length) f[0].focus();
    }
    function close() {
      drawer.classList.remove('is-open');
      drawer.setAttribute('inert', '');
      document.body.style.overflow = '';
      $$('[data-drawer-open]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
      if (opener && opener.focus) opener.focus();
    }
    drawer.setAttribute('inert', '');
    $$('[data-drawer-open]').forEach(function (b) {
      b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-controls', 'drawer');
      b.addEventListener('click', function () { open(b); });
    });
    $$('[data-drawer-close]', drawer).forEach(function (b) { b.addEventListener('click', close); });
    drawer.addEventListener('click', function (e) { if (e.target === drawer) close(); });
    document.addEventListener('keydown', function (e) {
      if (!drawer.classList.contains('is-open')) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      var f = focusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  /* ---------------- scroll progress + back to top ---------------- */
  function initScrollUI() {
    var bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var top = document.createElement('button');
    top.type = 'button';
    top.className = 'scroll-top';
    top.setAttribute('aria-label', 'العودة للأعلى');
    top.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 15l-6-6-6 6"/></svg>';
    document.body.appendChild(top);
    top.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: motionOK ? 'smooth' : 'auto' });
    });
    var raf = false;
    function update() {
      raf = false;
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0) + '%';
      top.classList.toggle('is-visible', window.scrollY > 500);
    }
    window.addEventListener('scroll', function () {
      if (!raf) { raf = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---------------- reveal on scroll ---------------- */
  function initReveal() {
    var targets = $$('.reveal');
    if (!targets.length) return;
    if (!motionOK || !('IntersectionObserver' in window)) {
      targets.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.01, rootMargin: '0px 0px -4% 0px' });
    targets.forEach(function (el) {
      io.observe(el);
      /* anything already on screen, or above the fold, must never wait for a scroll */
      var box = el.getBoundingClientRect();
      if (box.top < window.innerHeight && box.bottom > 0) el.classList.add('is-visible');
    });
    /* safety net: a section must never sit blank because a scroll was too fast or
       the observer missed its first frame */
    var sweep = function () {
      targets.forEach(function (el) {
        if (el.classList.contains('is-visible')) return;
        var box = el.getBoundingClientRect();
        if (box.top < window.innerHeight * 0.9 && box.bottom > 0) el.classList.add('is-visible');
      });
    };
    window.addEventListener('scroll', sweep, { passive: true });
    window.addEventListener('pageshow', sweep);
    setTimeout(sweep, 700);
  }

  /* ---------------- tabs ---------------- */
  function initTabs() {
    $$('[data-tabs]').forEach(function (group) {
      var tabs = $$('.tab, .chip', group);
      tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          tabs.forEach(function (t) { t.classList.remove('is-active'); t.setAttribute('aria-selected', 'false'); });
          tab.classList.add('is-active');
          tab.setAttribute('aria-selected', 'true');
          var target = tab.getAttribute('data-panel');
          if (!target) return;
          var scope = group.getAttribute('data-tabs');
          $$('[data-panel-id]').forEach(function (p) {
            if (p.getAttribute('data-scope') === scope) {
              p.classList.toggle('hidden', p.getAttribute('data-panel-id') !== target);
            }
          });
        });
      });
    });
  }

  /* ---------------- accordions ---------------- */
  function initAccordions() {
    $$('.acc-head').forEach(function (head) {
      var acc = head.closest('.acc');
      if (!acc) return;
      head.setAttribute('aria-expanded', acc.classList.contains('is-open') ? 'true' : 'false');
      head.addEventListener('click', function () {
        var open = acc.classList.toggle('is-open');
        head.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
  }

  /* ---------------- carousels (RTL-safe) ---------------- */
  function initCarousels() {
    $$('[data-carousel]').forEach(function (wrap) {
      var track = $('.carousel-track,.medal-row', wrap);
      if (!track) return;
      var dots = $$('.dot', wrap);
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
          var rtl = getComputedStyle(track).direction === 'rtl';
          track.scrollTo({ left: (rtl ? -1 : 1) * max * ratio, behavior: motionOK ? 'smooth' : 'auto' });
        });
      });
      $$('[data-carousel-prev],[data-carousel-next]', wrap).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var dir = btn.hasAttribute('data-carousel-next') ? -1 : 1;
          track.scrollBy({ left: dir * track.clientWidth * 0.85, behavior: motionOK ? 'smooth' : 'auto' });
        });
      });
    });
  }

  /* ---------------- modals ---------------- */
  function initModals() {
    var lastFocus = null;
    function open(m, trigger) {
      lastFocus = trigger || document.activeElement;
      m.classList.add('is-open');
      var f = $$('a[href],button:not([disabled]),input,select,textarea', m)[0];
      if (f) f.focus();
    }
    function close(m) {
      m.classList.remove('is-open');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    $$('[data-modal-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var m = document.getElementById(btn.getAttribute('data-modal-open'));
        if (m) open(m, btn);
      });
    });
    $$('.modal').forEach(function (m) {
      m.addEventListener('click', function (e) {
        if (e.target === m || e.target.hasAttribute('data-modal-close')) close(m);
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var m = $('.modal.is-open');
      if (m) close(m);
    });
  }

  /* ---------------- multi-step form ---------------- */
  function initSteps() {
    var form = $('[data-multistep]');
    if (!form) return;
    var steps = $$('[data-step]', form);
    var bars = $$('.steps .s', form);
    var i = 0;
    function render() {
      steps.forEach(function (s, idx) { s.classList.toggle('hidden', idx !== i); });
      bars.forEach(function (b, idx) { b.classList.toggle('is-done', idx <= i); });
    }
    $$('[data-next]', form).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        if (i < steps.length - 1) { i++; render(); }
      });
    });
    $$('[data-prev]', form).forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        if (i > 0) { i--; render(); }
      });
    });
    render();
  }

  /* ---------------- password visibility ---------------- */
  function initPasswordToggles() {
    $$('[data-toggle-pass]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var input = document.getElementById(btn.getAttribute('data-toggle-pass'));
        if (!input) return;
        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.setAttribute('aria-label', show ? 'إخفاء كلمة السر' : 'إظهار كلمة السر');
      });
    });
  }

  /* ---------------- list + category filters ---------------- */
  function initFilters() {
    $$('[data-filter-input]').forEach(function (input) {
      var scopeSel = input.getAttribute('data-filter-input');
      input.addEventListener('input', function () {
        var term = input.value.trim();
        $$(scopeSel).forEach(function (item) {
          item.classList.toggle('hidden', !!term && item.textContent.indexOf(term) === -1);
        });
      });
    });
    $$('[data-cat-filter]').forEach(function (group) {
      var chips = $$('[data-cat]', group);
      var scope = $(group.getAttribute('data-cat-filter'));
      if (!scope) return;
      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          chips.forEach(function (c) { c.classList.remove('is-active'); });
          chip.classList.add('is-active');
          var cat = chip.getAttribute('data-cat');
          $$('[data-card-cat]', scope).forEach(function (card) {
            card.classList.toggle('hidden', cat !== 'all' && card.getAttribute('data-card-cat') !== cat);
          });
        });
      });
    });
  }

  /* ---------------- floating helpers ---------------- */
  function initFloatingHelpers() {
    $$('.floating-bar .fab').forEach(function (fab) {
      fab.addEventListener('click', function () {
        if (fab.classList.contains('fab-chat')) {
          showToast('تواصل مع الدعم من صفحة المساعدة والمقترحات', '💬');
        } else {
          showToast('مرحبًا بك في منصة د. محمود محمد ضيف', '?');
        }
      });
    });
  }

  /* ---------------- ripple on filled buttons ---------------- */
  function initRipples() {
    if (!motionOK) return;
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-gold,.btn-maroon,.btn-blue');
      if (!btn) return;
      var r = btn.getBoundingClientRect();
      var size = Math.max(r.width, r.height);
      var span = document.createElement('span');
      span.className = 'btn-ripple';
      span.style.width = span.style.height = size + 'px';
      span.style.left = (e.clientX - r.left - size / 2) + 'px';
      span.style.top = (e.clientY - r.top - size / 2) + 'px';
      btn.appendChild(span);
      setTimeout(function () { if (span.parentNode) span.parentNode.removeChild(span); }, 600);
    });
  }

  /* ---------------- card tilt (fine pointers only) ---------------- */
  function initTilt() {
    if (!motionOK || coarse) return;
    $$('.course-card, .year-card').forEach(function (card) {
      var max = 3.5;
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transition = 'transform 60ms ease-out';
        card.style.transform = 'perspective(900px) rotateX(' + (-py * max).toFixed(2) + 'deg) rotateY(' + (px * max).toFixed(2) + 'deg) translateY(-3px)';
      });
      card.addEventListener('pointerleave', function () {
        card.style.transition = 'transform 420ms cubic-bezier(.22,1,.36,1)';
        card.style.transform = '';
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    applyBrand();
    upgradeLogos();
    upgradePlaceholders();
    initHeader();
    initScrollUI();
    initReveal();
    initDrawer();
    initTabs();
    initAccordions();
    initCarousels();
    initModals();
    initSteps();
    initPasswordToggles();
    initFilters();
    initFloatingHelpers();
    initRipples();
    initTilt();
    if (window.MP && window.MP.boot) window.MP.boot();
  });
})();
