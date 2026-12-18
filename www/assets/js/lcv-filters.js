/* LCV - comportement complementaire de la barre de filtres (category.html, search.html)
   N'ajoute que de l'ergonomie : fermeture a Echap, geste vers le bas, attributs ARIA,
   badge masque a zero. La logique de filtrage reste dans la page. */
(function () {
  'use strict';
  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }
  ready(function () {
    var sheet = document.getElementById('filters-sidebar');
    if (!sheet) return;
    var overlay = document.getElementById('sidebar-overlay');
    var closeBtn = document.getElementById('close-filters-sidebar');
    var toggle = document.getElementById('filter-toggle-btn');
    var badge = document.getElementById('filter-toggle-badge');
    var mq = window.matchMedia('(max-width: 100000px)');

    function isOpen() { return sheet.classList.contains('active'); }

    function syncAria() {
      if (mq.matches) {
        sheet.setAttribute('role', 'dialog');
        sheet.setAttribute('aria-modal', 'true');
        sheet.setAttribute('aria-label', 'Filtres');
        sheet.setAttribute('aria-hidden', isOpen() ? 'false' : 'true');
      } else {
        sheet.removeAttribute('role');
        sheet.removeAttribute('aria-modal');
        sheet.removeAttribute('aria-hidden');
        sheet.removeAttribute('aria-label');
      }
      if (toggle) {
        toggle.setAttribute('aria-expanded', isOpen() ? 'true' : 'false');
        toggle.setAttribute('aria-controls', 'filters-sidebar');
        if (!toggle.getAttribute('aria-label')) toggle.setAttribute('aria-label', 'Ouvrir les filtres');
      }
      if (closeBtn && !closeBtn.getAttribute('aria-label')) closeBtn.setAttribute('aria-label', 'Fermer les filtres');
    }

    function syncBadge() {
      if (!toggle || !badge) return;
      var n = parseInt((badge.textContent || '0').trim(), 10) || 0;
      toggle.classList.toggle('is-zero', n === 0);
    }

    new MutationObserver(function () { syncAria(); }).observe(sheet, { attributes: true, attributeFilter: ['class'] });
    if (badge) new MutationObserver(syncBadge).observe(badge, { childList: true, characterData: true, subtree: true });
    if (mq.addEventListener) mq.addEventListener('change', syncAria);
    else if (mq.addListener) mq.addListener(syncAria);
    syncAria();
    syncBadge();

    function close() {
      if (!isOpen()) return;
      if (closeBtn) closeBtn.click();
      else {
        sheet.classList.remove('active');
        if (overlay) overlay.classList.remove('active');
        document.body.style.overflow = '';
      }
      if (toggle && mq.matches) { try { toggle.focus({ preventScroll: true }); } catch (e) {} }
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mq.matches) close();
    });

    // Geste : glisser l'en-tete vers le bas pour fermer le panneau
    var header = sheet.querySelector('.filters-sidebar-header');
    if (header && window.PointerEvent) {
      var startY = 0, dy = 0, dragging = false, pid = null;
      header.addEventListener('pointerdown', function (e) {
        if (!mq.matches || !isOpen()) return;
        if (e.target.closest('.close-filters-sidebar')) return;
        dragging = true; startY = e.clientY; dy = 0; pid = e.pointerId;
        try { header.setPointerCapture(pid); } catch (x) {}
        sheet.classList.add('is-dragging');
      });
      header.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        dy = Math.max(0, e.clientY - startY);
        sheet.style.setProperty('transform', 'translateY(' + dy + 'px)', 'important');
      });
      function end() {
        if (!dragging) return;
        dragging = false;
        sheet.classList.remove('is-dragging');
        sheet.style.removeProperty('transform');
        if (dy > 90) close();
        dy = 0;
      }
      header.addEventListener('pointerup', end);
      header.addEventListener('pointercancel', end);
    }
  });
})();
