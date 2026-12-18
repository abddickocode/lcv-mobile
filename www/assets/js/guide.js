/*=====================
    Guide interactif (visite guidee) - Le Coin Ventes
    Module autonome, identique sur le front mobile et le front web.

    - mise en lumiere de l'element explique, bulle d'explication, progression, Passer / Precedent / Suivant
    - sur telephone la bulle devient une fiche en bas (ou en haut si l'element est dans la moitie basse)
    - une visite par page, lancee automatiquement une seule fois (accueil) ou proposee par une invitation discrete
    - relancable a tout moment : entree "Guide d'utilisation" ajoutee au menu, adresse home.html?tour=1,
      ou window.LCVGuide.start('home')
    - aucune dependance ; les etapes dont l'element est absent de la page sont ignorees
==========================*/
(function () {
    'use strict';
    if (window.LCVGuide) return;

    var STORE_KEY = 'lcv_guide_v1';
    var MOBILE_QUERY = '(max-width: 991px)';
    var Z = 100000;

    /* ------------------------------------------------------------------
       Contenu des visites. target : selecteur, tableau de selecteurs (reunion des zones)
       ou { m: ..., w: ... } pour distinguer mobile et web. center : etape sans element.
       ------------------------------------------------------------------ */
    var TOURS = {
        home: {
            hint: false,
            steps: [
                { center: true, title: 'Bienvenue sur Le Coin Ventes',
                  text: 'Une visite de moins d\'une minute pour découvrir l\'essentiel : acheter, vendre, confier un bien ou trouver un service près de chez vous.' },
                { target: { m: '.sidebar-btn', w: '.nav-menu' }, title: { m: 'Le menu', w: 'La navigation' },
                  text: { m: 'Ouvrez le menu pour retrouver vos annonces, vos favoris, vos activités, DEME et JAGO.',
                          w: 'Accédez en un clic à l\'exploration, aux boutiques, aux DEME, à vos activités et à votre profil. Le bouton Plus ouvre le reste du menu.' } },
                { target: { m: ['a.header-icon-wrapper[href="pay.html"]', '.message-wrapper', '.notification-wrapper'], w: '.quick-actions' },
                  title: { m: 'Portefeuille, messages, notifications', w: 'Messages et notifications' },
                  text: { m: 'Suivez votre solde, vos conversations avec les acheteurs et vendeurs, et les alertes importantes.',
                          w: 'Retrouvez vos conversations avec les acheteurs et vendeurs, et les alertes importantes.' } },
                { target: '.sira-search-box', title: 'SIRA, votre assistant',
                  text: 'Décrivez ce que vous cherchez en une phrase : un article, un bien JAGO ou un service DEME. SIRA cherche pour vous et propose les bonnes actions.' },
                { target: '#deposit-hub', title: 'Déposer une annonce',
                  text: 'Vendez un article gratuitement : photos, prix, description, et votre annonce est en ligne après vérification.' },
                { target: '#jago-hub', title: 'JAGO : confiez-nous la vente',
                  text: 'Pour un terrain, une maison ou un véhicule : aucun frais d\'annonce, 5 % seulement si la vente a lieu. Nous gérons la promotion et les négociations.' },
                { target: '#neighbors-hub', title: 'DEME : des services près de chez vous',
                  text: 'Trouvez quelqu\'un pour un service, publiez une demande, ou proposez vos propres services gratuitement.' },
                { target: { m: '.bottom-menu', w: '.sell-btn' }, title: { m: 'Navigation rapide', w: 'Le bouton Vendre' },
                  text: { m: 'Accueil, exploration, dépôt d\'annonce, suivi de vos transactions et compte : tout est à portée de pouce.',
                          w: 'Déposez une annonce depuis n\'importe quelle page grâce au bouton Vendre.' } },
                { target: '.ai-search-btn', title: 'SIRA reste à portée de main',
                  text: 'Ce bouton est présent sur la page : touchez-le à tout moment pour poser une question à SIRA.' },
                { center: true, title: 'C\'est terminé',
                  text: 'Vous pouvez relancer ce guide à tout moment depuis le menu, rubrique Guide d\'utilisation.' }
            ]
        },
        inbox: {
            steps: [
                { target: '.wa-search', title: 'Rechercher un message',
                  text: 'Tapez un mot pour retrouver une conversation, un article ou un message précis.' },
                { target: '.wa-filters', title: 'Filtrer vos conversations',
                  text: 'Affichez toutes les conversations, seulement les non lues, ou celles où vous êtes acheteur ou vendeur.' },
                { target: ['#conversationsContainer', '#conversationsSkeleton'], title: 'Vos conversations',
                  text: 'Chaque ligne indique l\'article, votre rôle (acheteur ou vendeur) et l\'état de la transaction. Ouvrez une conversation pour la continuer.' }
            ]
        },
        activity: {
            steps: [
                { target: '.tx-filters', title: 'Filtrer vos transactions',
                  text: 'Séparez vos achats et vos ventes, ou affichez seulement les transactions à un statut précis : négociation, paiement, en cours, terminée, litige.' },
                { target: '#transactionsList', title: 'Vos transactions',
                  text: 'Ouvrez une transaction pour voir son détail et les actions possibles : accepter, payer, confirmer la réception ou ouvrir un litige.' }
            ]
        },
        create: {
            steps: [
                { center: true, title: 'Déposer une annonce',
                  text: 'Une annonce claire se vend plus vite : une catégorie juste, des photos nettes, un titre précis et un prix réaliste.' },
                { target: '#categoryCouponsContainer', title: 'Choisissez la catégorie',
                  text: 'Commencez par la catégorie : les champs à remplir s\'adaptent ensuite à ce que vous vendez.' }
            ]
        },
        jago: {
            steps: [
                { center: true, title: 'JAGO en bref',
                  text: 'Vous confiez la vente de votre bien à Le Coin Ventes. Aucun frais d\'annonce, 5 % du prix seulement si la vente a lieu. Les acheteurs nous appellent, nous négocions pour vous.' },
                { target: '#jagoForm', title: 'Le mandat de vente',
                  text: 'Décrivez le bien, indiquez le prix souhaité et ajoutez des photos. Votre dossier est vérifié avant publication.' },
                { target: '#mineList', title: 'Suivre vos mandats',
                  text: 'Retrouvez ici l\'avancement de chaque bien confié : en attente, publié ou vendu.' }
            ]
        }
    };

    /* ------------------------------------------------------------------ utilitaires */
    function isMobile() { return window.matchMedia(MOBILE_QUERY).matches; }

    function pageName() {
        var file = (location.pathname.split('/').pop() || '').replace(/\.html$/i, '').toLowerCase();
        return file || 'index';
    }

    function readStore() {
        try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { return {}; }
    }
    function markSeen(id) {
        try {
            var s = readStore();
            s[id] = Date.now();
            localStorage.setItem(STORE_KEY, JSON.stringify(s));
        } catch (e) { /* stockage indisponible : la visite pourra se reproposer */ }
    }
    function wasSeen(id) { return !!readStore()[id]; }

    function pick(value) {
        if (value && typeof value === 'object' && !Array.isArray(value) && ('m' in value || 'w' in value)) {
            return isMobile() ? value.m : value.w;
        }
        return value;
    }

    function isVisible(el) {
        if (!el || !el.getClientRects().length) return false;
        var cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none') return false;
        var r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
    }

    /** Elements cibles d'une etape (premier selecteur visible, ou reunion si plusieurs zones distinctes). */
    function resolveTargets(step) {
        var t = pick(step.target);
        if (!t) return [];
        var list = Array.isArray(t) ? t : [t];
        var found = [];
        list.forEach(function (sel) {
            var el = document.querySelector(sel);
            if (isVisible(el)) found.push(el);
        });
        if (!found.length) return [];
        // une etape avec plusieurs selecteurs de repli (inbox) ne garde que le premier trouve ;
        // une etape "reunion" (icones d'en-tete) garde tout. Distinction : la reunion est declaree via {m:[...]}.
        var union = step.target && typeof step.target === 'object' && !Array.isArray(step.target);
        return union ? found : [found[0]];
    }

    function unionRect(els) {
        var l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
        els.forEach(function (el) {
            var q = el.getBoundingClientRect();
            l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom);
        });
        return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t };
    }

    function isFixedBranch(el) {
        for (var n = el; n && n !== document.body; n = n.parentElement) {
            var p = getComputedStyle(n).position;
            if (p === 'fixed' || p === 'sticky') return true;
        }
        return false;
    }

    function el(tag, cls, html) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (html != null) n.innerHTML = html;
        return n;
    }

    function esc(text) {
        var d = document.createElement('div');
        d.textContent = text == null ? '' : String(text);
        return d.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    /* ------------------------------------------------------------------ styles */
    function injectStyle() {
        if (document.getElementById('lcvg-style')) return;
        var css =
            '.lcvg-root{position:fixed;inset:0;z-index:' + Z + ';overflow:hidden;touch-action:none;font-family:inherit}' +
            '.lcvg-spot{position:absolute;border-radius:14px;box-shadow:0 0 0 200vmax rgba(0,22,40,.68);' +
                'transition:left .28s ease,top .28s ease,width .28s ease,height .28s ease,opacity .2s ease;pointer-events:none}' +
            '.lcvg-spot.lcvg-none{opacity:0}' +
            '.lcvg-dim{position:absolute;inset:0;background:rgba(0,22,40,.68);transition:opacity .2s ease}' +
            '.lcvg-dim.lcvg-off{opacity:0;pointer-events:none}' +
            '.lcvg-card{position:absolute;background:#fff;color:#1c2833;border-radius:16px;box-shadow:0 14px 40px rgba(0,22,40,.3);' +
                'padding:18px 18px 14px;box-sizing:border-box;width:340px;max-width:calc(100vw - 24px);' +
                'transition:left .28s ease,top .28s ease,opacity .2s ease;outline:none}' +
            '.lcvg-card.lcvg-sheet{left:12px!important;right:12px;width:auto;max-width:none;border-radius:18px;' +
                'padding:16px 16px 12px}' +
            '.lcvg-step{font-size:11.5px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;' +
                'color:rgba(var(--theme-color,0,49,83),1);margin:0 0 6px}' +
            '.lcvg-title{font-size:17px;font-weight:800;line-height:1.25;margin:0 0 6px;color:#14202b}' +
            '.lcvg-text{font-size:13.5px;line-height:1.5;margin:0;color:#4a5662}' +
            '.lcvg-bar{height:4px;background:#e8edf1;border-radius:4px;margin:14px 0 12px;overflow:hidden}' +
            '.lcvg-bar>span{display:block;height:100%;background:rgba(var(--theme-color,0,49,83),1);border-radius:4px;transition:width .28s ease}' +
            '.lcvg-actions{display:flex;align-items:center;gap:8px}' +
            '.lcvg-btn{border:1px solid transparent;border-radius:10px;padding:9px 14px;font-size:13.5px;font-weight:700;cursor:pointer;' +
                'font-family:inherit;line-height:1.2;background:none}' +
            '.lcvg-skip{color:#6a7782;padding-left:2px;padding-right:6px;margin-right:auto}' +
            '.lcvg-skip:hover{color:#14202b}' +
            '.lcvg-prev{border-color:rgba(var(--theme-color,0,49,83),.35);color:rgba(var(--theme-color,0,49,83),1);background:#fff}' +
            '.lcvg-next{background:rgba(var(--theme-color,0,49,83),1);color:#fff}' +
            '.lcvg-btn:focus-visible{outline:2px solid rgba(var(--theme-color,0,49,83),1);outline-offset:2px}' +
            '.lcvg-btn:hover{opacity:.92}' +
            '.lcvg-hint{position:fixed;z-index:' + (Z - 1) + ';right:16px;bottom:20px;width:320px;max-width:calc(100vw - 24px);background:#fff;color:#1c2833;' +
                'border-radius:14px;box-shadow:0 10px 32px rgba(0,22,40,.24);padding:14px 14px 12px;box-sizing:border-box;' +
                'border:1px solid rgba(0,0,0,.06);animation:lcvgIn .3s ease}' +
            '.lcvg-hint .lcvg-title{font-size:15px;margin-bottom:4px}' +
            '.lcvg-hint .lcvg-text{font-size:13px}' +
            '.lcvg-hint .lcvg-actions{margin-top:12px}' +
            '@media (max-width:991px){.lcvg-hint{left:12px;right:12px;width:auto;max-width:none;bottom:86px}}' +
            '@keyframes lcvgIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}' +
            '@media (prefers-reduced-motion:reduce){.lcvg-spot,.lcvg-card,.lcvg-bar>span,.lcvg-hint,.lcvg-dim{transition:none;animation:none}}' +
            '.lcvg-ico{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;flex-shrink:0;color:inherit}' +
            '#sidebar .lcvg-ico{color:rgba(var(--title-color,20,32,43),1)}' +
            '.lcvg-ico svg{width:20px;height:20px}';
        var s = document.createElement('style');
        s.id = 'lcvg-style';
        s.textContent = css;
        document.head.appendChild(s);
    }

    /* ------------------------------------------------------------------ moteur de la visite */
    var active = null;

    function start(tourId, options) {
        options = options || {};
        var tour = TOURS[tourId];
        if (!tour) return false;
        if (active) stop(false);
        injectStyle();

        // etapes reellement affichables sur cette page (les autres sont ignorees)
        var steps = tour.steps.filter(function (s) { return s.center || resolveTargets(s).length; });
        if (!steps.length) return false;

        var root = el('div', 'lcvg-root');
        var dim = el('div', 'lcvg-dim');
        var spot = el('div', 'lcvg-spot lcvg-none');
        var card = el('div', 'lcvg-card');
        card.setAttribute('role', 'dialog');
        card.setAttribute('aria-modal', 'true');
        card.tabIndex = -1;
        root.appendChild(dim);
        root.appendChild(spot);
        root.appendChild(card);
        document.body.appendChild(root);

        var previousFocus = document.activeElement;
        var state = { tourId: tourId, steps: steps, index: 0, root: root, dim: dim, spot: spot, card: card, timer: null, previousFocus: previousFocus, raf: 0 };
        active = state;

        function block(e) { if (!card.contains(e.target)) e.preventDefault(); }
        root.addEventListener('wheel', block, { passive: false });
        root.addEventListener('touchmove', block, { passive: false });
        state.block = block;

        state.onKey = function (e) {
            if (e.key === 'Escape') { e.preventDefault(); finish(true); }
            else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
            else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
            else if (e.key === 'Tab') trapFocus(e);
        };
        state.onResize = function () { schedule(); };
        document.addEventListener('keydown', state.onKey, true);
        window.addEventListener('resize', state.onResize);
        window.addEventListener('scroll', state.onResize, true);

        function trapFocus(e) {
            var items = card.querySelectorAll('button');
            if (!items.length) return;
            var first = items[0], last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }

        function schedule() {
            if (state.raf) return;
            state.raf = requestAnimationFrame(function () { state.raf = 0; place(); });
        }

        function current() { return steps[state.index]; }

        function go(delta) {
            var next = state.index + delta;
            if (next < 0) return;
            if (next >= steps.length) { finish(false); return; }
            state.index = next;
            render(delta);
        }

        function render(direction) {
            var step = current();
            // un element peut avoir disparu depuis le debut (contenu charge plus tard) : on saute l'etape
            if (!step.center && !resolveTargets(step).length) {
                var skip = state.index + (direction || 1);
                if (skip < 0 || skip >= steps.length) { finish(false); return; }
                state.index = skip;
                render(direction);
                return;
            }
            var total = steps.length, n = state.index + 1;
            var isFirst = state.index === 0, isLast = state.index === total - 1;
            var title = pick(step.title), text = pick(step.text);
            var welcome = isFirst && step.center && !isLast;
            card.innerHTML =
                '<p class="lcvg-step">' + (total > 1 ? 'Étape ' + n + ' sur ' + total : 'Guide') + '</p>' +
                '<h3 class="lcvg-title" id="lcvgTitle">' + esc(title) + '</h3>' +
                '<p class="lcvg-text">' + esc(text) + '</p>' +
                '<div class="lcvg-bar" aria-hidden="true"><span style="width:' + Math.round(n / total * 100) + '%"></span></div>' +
                '<div class="lcvg-actions">' +
                    (isLast ? '' : '<button type="button" class="lcvg-btn lcvg-skip" data-act="skip">' + (welcome ? 'Plus tard' : 'Passer') + '</button>') +
                    (isLast ? '<span style="margin-right:auto"></span>' : '') +
                    (!isFirst ? '<button type="button" class="lcvg-btn lcvg-prev" data-act="prev">Précédent</button>' : '') +
                    '<button type="button" class="lcvg-btn lcvg-next" data-act="next">' + (welcome ? 'Commencer' : (isLast ? 'Terminer' : 'Suivant')) + '</button>' +
                '</div>';
            card.setAttribute('aria-labelledby', 'lcvgTitle');
            card.querySelectorAll('[data-act]').forEach(function (b) {
                b.addEventListener('click', function () {
                    var act = b.getAttribute('data-act');
                    if (act === 'skip') finish(true);
                    else if (act === 'prev') go(-1);
                    else go(1);
                });
            });

            // mise en position de l'element : defilement puis calcul
            var targets = step.center ? [] : resolveTargets(step);
            if (targets.length && !isFixedBranch(targets[0])) scrollTo(targets);
            state.targets = targets;
            place();
            setTimeout(place, 120);
            clearInterval(state.timer);
            var ticks = 0;
            state.timer = setInterval(function () { place(); if (++ticks > 8) clearInterval(state.timer); }, 250);

            var primary = card.querySelector('.lcvg-next');
            if (primary) primary.focus({ preventScroll: true });
        }

        function scrollTo(targets) {
            var r = unionRect(targets);
            var vh = window.innerHeight;
            var desired;
            if (isMobile()) desired = 92;
            else desired = Math.max(140, (vh - r.height) / 2);
            var delta = r.top - desired;
            if (Math.abs(delta) > 2) window.scrollBy({ top: delta, left: 0, behavior: 'instant' });
        }

        function place() {
            var step = current();
            if (!step) return;
            var vw = window.innerWidth, vh = window.innerHeight;
            var targets = state.targets || [];
            var mobile = isMobile();
            card.classList.toggle('lcvg-sheet', mobile);

            if (!targets.length) {
                // etape sans element : fond assombri, carte centree (ou fiche en bas sur telephone)
                spot.classList.add('lcvg-none');
                dim.classList.remove('lcvg-off');
                if (mobile) {
                    card.style.top = 'auto';
                    card.style.bottom = 'calc(14px + env(safe-area-inset-bottom, 0px))';
                    card.style.left = '12px';
                } else {
                    card.style.bottom = 'auto';
                    var ch = card.offsetHeight, cw = card.offsetWidth;
                    card.style.left = Math.round((vw - cw) / 2) + 'px';
                    card.style.top = Math.round((vh - ch) / 2) + 'px';
                }
                return;
            }

            var r = unionRect(targets);
            var pad = 6;
            var left = Math.max(4, r.left - pad), top = Math.max(4, r.top - pad);
            var right = Math.min(vw - 4, r.right + pad), bottom = Math.min(vh - 4, r.bottom + pad);
            spot.classList.remove('lcvg-none');
            dim.classList.add('lcvg-off');
            spot.style.left = left + 'px';
            spot.style.top = top + 'px';
            spot.style.width = Math.max(0, right - left) + 'px';
            spot.style.height = Math.max(0, bottom - top) + 'px';

            var ch2 = card.offsetHeight, cw2 = card.offsetWidth;
            if (mobile) {
                // fiche en haut si l'element est dans la moitie basse, en bas sinon
                var center = (top + bottom) / 2;
                if (center > vh * 0.5) {
                    card.style.bottom = 'auto';
                    card.style.top = 'calc(12px + env(safe-area-inset-top, 0px))';
                } else {
                    card.style.top = 'auto';
                    card.style.bottom = 'calc(14px + env(safe-area-inset-bottom, 0px))';
                }
                card.style.left = '12px';
                return;
            }

            // web : sous l'element, sinon au-dessus, a droite, a gauche, sinon coin bas droit
            var gap = 14, m = 12, x, y;
            var spaceBelow = vh - bottom - m, spaceAbove = top - m;
            var spaceRight = vw - right - m, spaceLeft = left - m;
            if (spaceBelow >= ch2 + gap) { y = bottom + gap; x = left + (right - left) / 2 - cw2 / 2; }
            else if (spaceAbove >= ch2 + gap) { y = top - gap - ch2; x = left + (right - left) / 2 - cw2 / 2; }
            else if (spaceRight >= cw2 + gap) { x = right + gap; y = top + (bottom - top) / 2 - ch2 / 2; }
            else if (spaceLeft >= cw2 + gap) { x = left - gap - cw2; y = top + (bottom - top) / 2 - ch2 / 2; }
            else { x = vw - cw2 - 20; y = vh - ch2 - 20; }
            x = Math.min(Math.max(m, x), vw - cw2 - m);
            y = Math.min(Math.max(m, y), vh - ch2 - m);
            card.style.bottom = 'auto';
            card.style.left = Math.round(x) + 'px';
            card.style.top = Math.round(y) + 'px';
        }

        state.finish = finish;
        function finish(skipped) {
            markSeen(tourId);
            stop(true);
        }

        render(1);
        return true;
    }

    function stop(restoreFocus) {
        var s = active;
        if (!s) return;
        active = null;
        clearInterval(s.timer);
        if (s.raf) cancelAnimationFrame(s.raf);
        document.removeEventListener('keydown', s.onKey, true);
        window.removeEventListener('resize', s.onResize);
        window.removeEventListener('scroll', s.onResize, true);
        if (s.root && s.root.parentNode) s.root.parentNode.removeChild(s.root);
        if (restoreFocus && s.previousFocus && typeof s.previousFocus.focus === 'function') {
            try { s.previousFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
        }
    }

    /* ------------------------------------------------------------------ invitation discrete (pages secondaires) */
    function showHint(tourId) {
        if (document.querySelector('.lcvg-hint')) return;
        injectStyle();
        var box = el('div', 'lcvg-hint');
        box.setAttribute('role', 'region');
        box.setAttribute('aria-label', 'Guide de la page');
        box.innerHTML =
            '<h3 class="lcvg-title">Première visite sur cette page ?</h3>' +
            '<p class="lcvg-text">Découvrez en quelques secondes comment elle fonctionne.</p>' +
            '<div class="lcvg-actions">' +
                '<button type="button" class="lcvg-btn lcvg-skip" data-act="close">Plus tard</button>' +
                '<button type="button" class="lcvg-btn lcvg-next" data-act="open">Voir le guide</button>' +
            '</div>';
        document.body.appendChild(box);
        var timer = setTimeout(function () { close(true); }, 15000);
        function close(mark) {
            clearTimeout(timer);
            if (mark) markSeen(tourId);
            if (box.parentNode) box.parentNode.removeChild(box);
        }
        box.querySelector('[data-act="close"]').addEventListener('click', function () { close(true); });
        box.querySelector('[data-act="open"]').addEventListener('click', function () { close(false); start(tourId); });
    }

    /* ------------------------------------------------------------------ lancement automatique */
    function blocked() {
        var layers = document.querySelectorAll('.vc-overlay, .modal.show, .offcanvas.show');
        for (var i = 0; i < layers.length; i++) { if (isVisible(layers[i])) return true; }
        var loader = document.getElementById('loader');
        if (loader && isVisible(loader)) return true;
        return document.visibilityState === 'hidden';
    }

    function autoStart(tourId) {
        var tries = 0;
        (function attempt() {
            if (active) return;
            if (blocked() && tries < 12) { tries++; setTimeout(attempt, 900); return; }
            if (blocked()) return;
            var tour = TOURS[tourId];
            if (tour.hint === false) start(tourId); else showHint(tourId);
        })();
    }

    /* ------------------------------------------------------------------ entrees dans l'interface */
    var HELP_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<circle cx="12" cy="12" r="9.2"/><path d="M9.4 9.3a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.3-2.6 3.9"/><circle cx="12" cy="17.1" r=".6" fill="currentColor"/></svg>';

    function launchFromMenu(e) {
        e.preventDefault();
        var off = document.getElementById('sidebar');
        if (off && window.bootstrap && window.bootstrap.Offcanvas) {
            var inst = window.bootstrap.Offcanvas.getInstance(off);
            if (inst) inst.hide();
        }
        var id = TOURS[pageName()] ? pageName() : 'home';
        if (id === 'home' && pageName() !== 'home') { location.href = 'home.html?tour=1'; return; }
        setTimeout(function () { if (!start(id)) location.href = 'home.html?tour=1'; }, 350);
    }

    function lcvPanelAnchor(nav) { var it = nav.querySelectorAll('.mobile-nav-item'); for (var k = 0; k < it.length; k++) { var h = it[k].getAttribute('href') || '', t = it[k].textContent || ''; if (/^logout/i.test(h) || /d[ée]connexion|se d[ée]connecter/i.test(t)) { return it[k]; } } return null; }
    function addEntries() {
        // menu lateral (mobile et web : le bouton Plus ouvre ce meme menu)
        var side = document.querySelector('#sidebar .link-section');
        if (side && !side.querySelector('[data-lcvg-open]')) {
            var li = document.createElement('li');
            li.innerHTML = '<a href="#" class="pages" data-lcvg-open><span class="sidebar-icon lcvg-ico">' + HELP_SVG + '</span><h3>Guide d\'utilisation</h3></a>';
            li.querySelector('a').addEventListener('click', launchFromMenu);
            var contact = side.querySelector('a[href="contact.html"]');
            if (contact && contact.closest('li') && contact.closest('li').parentNode === side) side.insertBefore(li, contact.closest('li'));
            else side.appendChild(li);
        }
        // menu mobile du front web (#mobilePanel)
        var panel = document.getElementById('mobilePanel');
        var nav = panel && panel.querySelector('.mobile-nav');
        if (nav && !nav.querySelector('[data-lcvg-panel]')) {
            var pa = null, its = nav.querySelectorAll('.mobile-nav-item');
            for (var q = 0; q < its.length; q++) { var sp = its[q].querySelector('span'); if (sp && sp.textContent.trim() === 'Guide d\'utilisation') { pa = its[q]; break; } }
            if (!pa) { pa = document.createElement('a'); var anc = lcvPanelAnchor(nav); if (anc) { nav.insertBefore(pa, anc); } else { nav.appendChild(pa); } }
            pa.href = '#'; pa.className = 'mobile-nav-item'; pa.setAttribute('data-lcvg-open', ''); pa.setAttribute('data-lcvg-panel', '');
            pa.innerHTML = '<i class="lcv-mn-ico">' + HELP_SVG + '</i><span>Guide d\'utilisation</span>';
            pa.onclick = function (e) {
                e.preventDefault();
                panel.classList.remove('active');
                var ov = document.getElementById('mobileOverlay'); if (ov) ov.classList.remove('active');
                document.body.style.overflow = '';
                launchFromMenu(e);
            };
        }
        // barre superieure du front web
        var top = document.querySelector('.topbar-menu');
        if (top && !top.querySelector('[data-lcvg-open]')) {
            var a = document.createElement('a');
            a.href = '#';
            a.className = 'topbar-link';
            a.setAttribute('data-lcvg-open', '');
            a.innerHTML = '<span class="lcvg-ico" style="width:16px;height:16px">' + HELP_SVG.replace('<svg ', '<svg style="width:16px;height:16px" ') + '</span><span>Guide</span>';
            a.addEventListener('click', launchFromMenu);
            var div = document.createElement('div');
            div.className = 'topbar-divider';
            top.insertBefore(div, top.firstChild);
            top.insertBefore(a, top.firstChild);
        }
    }

    function init() {
        injectStyle();
        addEntries();
        // le menu latéral peut etre rempli apres coup par la page : on reessaie une fois
        setTimeout(addEntries, 1500);

        var page = pageName();
        var params = new URLSearchParams(location.search);
        if (params.get('tour') === '1' && TOURS[page]) {
            try {
                params.delete('tour');
                var qs = params.toString();
                history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
            } catch (e) { /* ignore */ }
            setTimeout(function () { start(page); }, 700);
            return;
        }
        if (TOURS[page] && !wasSeen(page)) setTimeout(function () { autoStart(page); }, 1400);
    }

    window.LCVGuide = {
        start: start,
        stop: function () { stop(true); },
        reset: function () { try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ } },
        tours: function () { return Object.keys(TOURS); }
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
