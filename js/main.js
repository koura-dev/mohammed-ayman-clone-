/* منصة د. محمود محمد — clone interactions
   Plain JS, no build step. Every behaviour here is presentational only:
   nothing talks to a server, every form is a no-op stub. */
(function () {
  'use strict';

  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- mobile drawer ---------- */
  function initDrawer() {
    var drawer = qs('#drawer');
    if (!drawer) return;
    qsa('[data-drawer-open]').forEach(function (b) {
      b.addEventListener('click', function () { drawer.classList.add('is-open'); });
    });
    qsa('[data-drawer-close], #drawer').forEach(function (b) {
      b.addEventListener('click', function (e) {
        if (e.target === b || b.hasAttribute('data-drawer-close')) drawer.classList.remove('is-open');
      });
    });
  }

  /* ---------- tabs (login, honor board, account, question bank) ---------- */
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

  /* ---------- horizontal carousels ---------- */
  function initCarousels() {
    qsa('[data-carousel]').forEach(function (wrap) {
      var track = qs('.carousel-track, .medal-row', wrap);
      var dots = qsa('.dot', wrap);
      if (!track) return;
      function sync() {
        if (!dots.length) return;
        var max = track.scrollWidth - track.clientWidth;
        var ratio = max > 0 ? track.scrollLeft / max : 0;
        var idx = Math.min(dots.length - 1, Math.round(ratio * (dots.length - 1)));
        dots.forEach(function (d, i) { d.classList.toggle('is-active', i === idx); });
      }
      track.addEventListener('scroll', sync);
      qsa('[data-carousel-prev],[data-carousel-next]', wrap).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var dir = btn.hasAttribute('data-carousel-next') ? -1 : 1; /* RTL */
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

  /* ---------- fake form submits ---------- */
  function initForms() {
    qsa('form[data-stub]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var note = qs('[data-stub-note]', form) || qs('#stub-note');
        if (note) { note.classList.remove('hidden'); }
        else { window.location.href = form.getAttribute('data-stub') || 'dashboard.html'; }
      });
    });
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

  /* ---------- search filter for lists (honor board, stores) ---------- */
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


  /* ---------- category chips that filter course cards ---------- */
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

  document.addEventListener('DOMContentLoaded', function () {
    initDrawer(); initTabs(); initAccordions(); initCarousels();
    initModals(); initSteps(); initForms(); initPasswordToggles(); initFilters(); initCategoryFilter();
  });
})();
