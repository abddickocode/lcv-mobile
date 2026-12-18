/*=====================
    Dock LCV : acces a l'abonnement et a SIRA sans bouton flottant
    - les deux anciennes bulles (abonnement a droite, SIRA a gauche) sont masquees en permanence
    - leur contenu s'ouvre dans une feuille en bas d'ecran (bottom sheet), comme les applications mobiles recentes
    - points d'entree : menu lateral (Mon abonnement, SIRA), barre de recherche d'accueil pour SIRA,
      carte Abonnement de la page Compte ; API : LcvDock.open('sub' | 'ai'), LcvDock.close()
==========================*/
(function () {
    'use strict';
    if (window.LcvDock) return;

    var CSS = [
        '.subscription-display-btn,.ai-search-btn{display:none !important}',
        'body.lcv-sheet-open{overflow:hidden}',
        '.lcv-sheet-backdrop{position:fixed;inset:0;z-index:10040;background:rgba(0,18,46,.45);opacity:0;pointer-events:none;transition:opacity .22s ease}',
        'body.lcv-sheet-open .lcv-sheet-backdrop{opacity:1;pointer-events:auto}',
        'body.lcv-sheet-sub .subscription-display-btn,body.lcv-sheet-ai .ai-search-btn{',
        'display:block !important;position:fixed !important;left:0 !important;right:0 !important;bottom:0 !important;top:auto !important;',
        'width:100% !important;max-width:560px;margin:0 auto !important;transform:none !important;opacity:1 !important;',
        'max-height:86vh;border:0 !important;border-radius:20px 20px 0 0 !important;background:#fff;box-shadow:0 -10px 40px rgba(0,18,46,.25);',
        'z-index:10050 !important;overflow:hidden;animation:lcvSheetUp .26s cubic-bezier(.2,.8,.2,1)}',
        '@keyframes lcvSheetUp{from{transform:translateY(100%)}to{transform:none}}',
        'body.lcv-sheet-sub .subscription-toggle,body.lcv-sheet-ai .ai-search-toggle{display:none !important}',
        'body.lcv-sheet-sub .subscription-menu,body.lcv-sheet-ai .ai-search-menu{display:block !important;opacity:1 !important;transform:none !important;',
        'border-top:0 !important;max-height:calc(86vh - 30px) !important;overflow-y:auto;-webkit-overflow-scrolling:touch;padding-bottom:env(safe-area-inset-bottom)}',
        '.lcv-sheet-handle{display:none;height:30px;align-items:center;justify-content:center;touch-action:none;cursor:grab;background:#fff}',
        '.lcv-sheet-handle::before{content:"";width:40px;height:4px;border-radius:2px;background:rgba(0,18,46,.18)}',
        'body.lcv-sheet-sub .subscription-display-btn .lcv-sheet-handle,body.lcv-sheet-ai .ai-search-btn .lcv-sheet-handle{display:flex}',
        '.lcv-dock-li .lcv-dock-badge{margin-left:auto;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(0,18,46,.08);color:rgb(0,18,46)}',
        '.lcv-dock-li .lcv-dock-badge.ok{background:rgba(40,167,69,.14);color:#1e7e34}',
        '.lcv-dock-li .lcv-dock-badge.warn{background:rgba(255,193,7,.22);color:#8a6500}'
    ].join('\n');

    var st = document.createElement('style');
    st.id = 'lcv-dock-style';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);

    var openKind = null;

    function box(kind) {
        return document.querySelector(kind === 'sub' ? '.subscription-display-btn' : '.ai-search-btn');
    }
    function backdrop() {
        var b = document.querySelector('.lcv-sheet-backdrop');
        if (!b) {
            b = document.createElement('div');
            b.className = 'lcv-sheet-backdrop';
            b.addEventListener('click', close);
            document.body.appendChild(b);
        }
        return b;
    }
    function ensureHandle(container) {
        if (container.querySelector('.lcv-sheet-handle')) return;
        var h = document.createElement('div');
        h.className = 'lcv-sheet-handle';
        h.setAttribute('aria-label', 'Fermer');
        var y0 = null;
        h.addEventListener('touchstart', function (e) { y0 = e.touches[0].clientY; }, { passive: true });
        h.addEventListener('touchmove', function (e) {
            if (y0 !== null && e.touches[0].clientY - y0 > 60) { y0 = null; close(); }
        }, { passive: true });
        h.addEventListener('click', close);
        container.insertBefore(h, container.firstChild);
    }
    function hideSidebar() {
        try {
            var sb = document.getElementById('sidebar');
            if (sb && window.bootstrap && window.bootstrap.Offcanvas) {
                var inst = window.bootstrap.Offcanvas.getInstance(sb);
                if (inst) inst.hide();
            }
        } catch (e) { /* menu absent */ }
    }

    function open(kind) {
        var c = box(kind);
        if (!c) {
            // la page ne charge pas ce module : on envoie vers la page qui l'affiche
            window.location.href = kind === 'sub' ? 'subscription.html' : 'home.html?sira=1';
            return;
        }
        close();
        hideSidebar();
        ensureHandle(c);
        backdrop();
        openKind = kind;
        document.body.classList.add('lcv-sheet-open', 'lcv-sheet-' + kind);
        if (kind === 'sub' && window.subscriptionManager && typeof window.subscriptionManager.loadSubscription === 'function') {
            try { window.subscriptionManager.loadSubscription(); } catch (e) { /* on garde l'affichage courant */ }
        }
        if (kind === 'ai') {
            setTimeout(function () {
                var i = c.querySelector('.ai-search-input');
                if (i) i.focus();
            }, 280);
        }
    }
    function close() {
        if (!openKind) return;
        document.body.classList.remove('lcv-sheet-open', 'lcv-sheet-' + openKind);
        openKind = null;
    }

    // Les boutons de fermeture d'origine reduisaient la bulle : ici ils ferment la feuille
    document.addEventListener('click', function (e) {
        if (!openKind) return;
        if (e.target.closest && e.target.closest('.btn-close-menu, .ai-btn-close')) {
            e.stopPropagation();
            e.preventDefault();
            close();
        }
    }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

    // ----- Menu lateral : entrees Abonnement et SIRA -----
    var ICONS = {
        sub: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M8 2.5v4M16 2.5v4M3 10h18M9 15.2l2 2 4-4"/></svg>',
        ai: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg>'
    };

    function makeItem(kind, label, href) {
        var li = document.createElement('li');
        li.className = 'lcv-dock-li';
        var a = document.createElement('a');
        a.className = 'pages';
        a.href = href;
        a.setAttribute('data-lcv-dock', kind);
        var i = document.createElement('i');
        i.className = 'iconsax sidebar-icon icon';
        i.innerHTML = ICONS[kind];
        var h = document.createElement('h3');
        h.textContent = label;
        a.appendChild(i);
        a.appendChild(h);
        li.appendChild(a);
        return li;
    }

    function addSidebarItems() {
        var list = document.querySelector('.sidebar-offcanvas .link-section');
        if (!list || list.querySelector('.lcv-dock-li')) return;
        var anchor = null;
        var links = list.querySelectorAll('a[href]');
        for (var k = 0; k < links.length; k++) {
            if (/account\.html/.test(links[k].getAttribute('href'))) { anchor = links[k].closest('li'); break; }
        }
        var onHome = !!document.getElementById('search-input') && !!document.getElementById('sira-inline-results');
        var noPurchase = (function () { try { var p = window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform(); return p === 'ios' || p === 'android'; } catch (e) { return false; } })();
        var subItem = noPurchase ? null : makeItem('sub', 'Mon abonnement', 'subscription.html');
        var aiItem = makeItem('ai', 'SIRA, assistant de recherche', onHome ? '#search-input' : 'home.html?sira=1');
        [subItem, aiItem].filter(Boolean).forEach(function (li) {
            if (anchor) list.insertBefore(li, anchor); else list.appendChild(li);
        });
    }

    document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('[data-lcv-dock]');
        if (!a) return;
        var kind = a.getAttribute('data-lcv-dock');
        if (kind === 'sub') {
            if (box('sub')) { e.preventDefault(); open('sub'); }
        } else if (kind === 'ai') {
            var inline = document.getElementById('search-input');
            if (document.getElementById('sira-inline-results') && inline) {
                e.preventDefault();
                hideSidebar();
                inline.scrollIntoView({ behavior: 'smooth', block: 'center' });
                setTimeout(function () { inline.focus(); }, 350);
            } else if (box('ai')) {
                e.preventDefault();
                open('ai');
            }
        }
    });

    // Pastille d'etat de l'abonnement dans le menu lateral
    function refreshBadge() {
        var a = document.querySelector('.lcv-dock-li a[data-lcv-dock="sub"]');
        var m = window.subscriptionManager;
        if (!a || !m || !m.subscriptionData) return;
        var d = m.subscriptionData, label = '', cls = '';
        var sub = d.subscription || d;
        if (d.service && d.service.is_free && !sub.end_date) { label = 'Gratuit'; cls = 'ok'; }
        else if (sub.end_date) {
            var days = Math.ceil((new Date(sub.end_date).getTime() - Date.now()) / 86400000);
            if (days >= 0) { label = days + ' j'; cls = days <= 5 ? 'warn' : 'ok'; }
        }
        var old = a.querySelector('.lcv-dock-badge');
        if (old) old.remove();
        if (label) {
            var s = document.createElement('span');
            s.className = 'lcv-dock-badge ' + cls;
            s.textContent = label;
            a.appendChild(s);
        }
    }

    function init() {
        addSidebarItems();
        var tries = 0;
        var t = setInterval(function () {
            addSidebarItems();
            refreshBadge();
            if (++tries > 12) clearInterval(t);
        }, 700);
        if (/[?&]sira=1/.test(location.search)) {
            var inline = document.getElementById('search-input');
            if (inline) setTimeout(function () { inline.scrollIntoView({ block: 'center' }); inline.focus(); }, 600);
        }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

    window.LcvDock = { open: open, close: close };
})();
