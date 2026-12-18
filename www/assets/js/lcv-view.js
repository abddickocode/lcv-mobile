/* lcv-view.js : ameliorations de la page detail (view.html), sans toucher a la logique existante.
   - fil d'Ariane, regroupement galerie + bloc d'achat, boutons d'action, pastilles de confiance
   - annonces similaires et autres annonces du vendeur (carte LcvCard)
   - gestes : balayage et fleches du clavier dans la galerie */
(function () {
    'use strict';
    if (window.__lcvView) return;
    window.__lcvView = true;

    var $ = function (id) { return document.getElementById(id); };
    var API = 'https://api.lecoinventes.com/';
    var built = false, loaded = false;

    function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
    function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

    ready(function () { document.body.classList.add('lcv-view'); });

    function proxy(id) {
        return function (e) { e.preventDefault(); var el = $(id); if (el) el.click(); };
    }

    function buildLayout() {
        if (built) return;
        var content = $('content'), images = $('imagesSection'), info = document.querySelector('#content .info-section');
        if (!content || !images || !info) return;
        built = true;

        // 1) galerie + bloc d'achat cote a cote
        var top = document.createElement('div');
        top.className = 'lcv-view-top';
        content.insertBefore(top, images);
        top.appendChild(images);
        top.appendChild(info);

        // 2) fil d'Ariane
        var crumbs = document.createElement('nav');
        crumbs.className = 'lcv-crumbs';
        crumbs.setAttribute('aria-label', 'Fil d\'Ariane');
        crumbs.innerHTML = '<a href="home.html">Accueil</a><span class="sep">&rsaquo;</span><a href="item.html">Annonces</a><span class="sep">&rsaquo;</span><span id="lcvCrumbCat"></span><span class="sep">&rsaquo;</span><span class="cur" id="lcvCrumbCur"></span>';
        content.insertBefore(crumbs, top);

        // 3) boutons d'action du bloc d'achat
        var host = $('stockBox') || info.querySelector('.price-section');
        var buy = document.createElement('div');
        buy.className = 'lcv-buy';
        buy.innerHTML =
            '<button type="button" class="b-msg"><i class="fas fa-comment"></i> Envoyer un message</button>' +
            '<button type="button" class="b-offer"><i class="fas fa-hand-holding-usd"></i> Faire une offre</button>' +
            '<button type="button" class="b-fav" aria-pressed="false"><i class="far fa-heart"></i> <span>Favoris</span></button>' +
            '<button type="button" class="b-share"><i class="fas fa-share-alt"></i> Partager l\'annonce</button>';
        host.parentNode.insertBefore(buy, host.nextSibling);
        buy.querySelector('.b-msg').addEventListener('click', proxy('chatBtn'));
        buy.querySelector('.b-offer').addEventListener('click', proxy('offerFixedBtn'));
        buy.querySelector('.b-fav').addEventListener('click', proxy('favoriteBtn'));
        buy.querySelector('.b-share').addEventListener('click', proxy('shareBtn'));

        // reflet de l'etat "favori" (le bouton d'origine est reecrit par la page)
        var fav = $('favoriteBtn');
        if (fav) {
            var sync = function () {
                var on = fav.classList.contains('active'), b = buy.querySelector('.b-fav');
                b.classList.toggle('is-on', on);
                b.setAttribute('aria-pressed', on ? 'true' : 'false');
                b.querySelector('i').className = on ? 'fas fa-heart' : 'far fa-heart';
                b.querySelector('span').textContent = on ? 'Dans mes favoris' : 'Favoris';
            };
            new MutationObserver(sync).observe(fav, { attributes: true, childList: true, subtree: true });
            sync();
        }

        // 4) barre fixe (mobile) : ajout du bouton Message
        var bar = document.querySelector('.fixed-actions');
        if (bar && !$('msgFixedBtn')) {
            var m = document.createElement('button');
            m.type = 'button'; m.id = 'msgFixedBtn'; m.className = 'fixed-btn message';
            m.innerHTML = '<i class="fas fa-comment"></i><span>Message</span>';
            m.addEventListener('click', proxy('chatBtn'));
            bar.appendChild(m);
        }

        // 5) emplacements des listes
        var seller = $('sellerSection');
        ['lcvSimilar', 'lcvSellerMore'].forEach(function (id) {
            var s = document.createElement('section');
            s.className = 'coupon-section'; s.id = id; s.hidden = true;
            s.innerHTML = '<div class="section-header"><div class="section-icon"><i class="fas ' + (id === 'lcvSimilar' ? 'fa-th-large' : 'fa-store') + '"></i></div><h3 class="section-title"></h3><a class="lcv-more-link" href="item.html">Voir plus</a></div><div class="lcv-more-grid"></div>';
            content.insertBefore(s, seller ? seller.nextSibling : null);
        });

        // 6) gestes dans la galerie
        var box = document.querySelector('.main-image-container');
        if (box) {
            var x0 = null;
            box.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
            box.addEventListener('touchend', function (e) {
                if (x0 === null) return;
                var dx = e.changedTouches[0].clientX - x0; x0 = null;
                if (Math.abs(dx) > 45) { var b = $(dx < 0 ? 'nextImage' : 'prevImage'); if (b && b.offsetParent !== null) b.click(); }
            }, { passive: true });
        }
        document.addEventListener('keydown', function (e) {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            var t = e.target && e.target.tagName;
            if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || document.querySelector('.modal.show')) return;
            var b = $(e.key === 'ArrowLeft' ? 'prevImage' : 'nextImage');
            if (b && b.offsetParent !== null) b.click();
        });
    }

    function trustChips(l) {
        var s = l.seller || {}, host = document.querySelector('#content .info-section');
        if (!host || host.querySelector('.lcv-trust')) return;
        var items = [];
        if (s.is_certified) items.push('<li class="ok"><i class="fas fa-certificate"></i>Vendeur certifié</li>');
        if (s.is_verified) items.push('<li class="ok"><i class="fas fa-check-circle"></i>Vendeur vérifié</li>');
        if (s.is_professional) items.push('<li><i class="fas fa-briefcase"></i>Professionnel</li>');
        if (s.member_since) items.push('<li><i class="fas fa-calendar-check"></i>Membre depuis ' + esc(s.member_since) + '</li>');
        var city = (l.location && (l.location.city || l.location.full)) || '';
        if (city) items.push('<li><i class="fas fa-map-marker-alt"></i>' + esc(city) + '</li>');
        if (!items.length) return;
        var ul = document.createElement('ul');
        ul.className = 'lcv-trust';
        ul.innerHTML = items.join('');
        var meta = host.querySelector('.meta-info');
        host.insertBefore(ul, meta || null);
    }

    function fillList(id, title, url, params, link) {
        var sec = $(id);
        if (!sec || !window.LcvCard) return;
        sec.querySelector('.section-title').textContent = title;
        var a = sec.querySelector('.lcv-more-link'); if (link) a.href = link; else a.remove();
        var grid = sec.querySelector('.lcv-more-grid');
        grid.innerHTML = '<div class="lcv-more-skel"></div><div class="lcv-more-skel"></div><div class="lcv-more-skel"></div><div class="lcv-more-skel"></div>';
        sec.hidden = false;
        fetch(url + '?' + params.toString())
            .then(function (r) { return r.json(); })
            .then(function (d) {
                var list = (d && d.success && d.listings) ? d.listings : [];
                if (!list.length) { sec.hidden = true; return; }
                grid.innerHTML = '';
                list.slice(0, id === 'lcvSimilar' ? 8 : 4).forEach(function (it) {
                    grid.appendChild(window.LcvCard.create(it, { imageBase: API, type: id === 'lcvSimilar' ? 'recommended' : '' }));
                });
            })
            .catch(function () { sec.hidden = true; });
    }

    function onListing(l) {
        if (!l || loaded) return;
        loaded = true;
        buildLayout();
        var cat = $('lcvCrumbCat'), cur = $('lcvCrumbCur');
        if (cat) cat.textContent = (l.category && l.category.name) || 'Catégorie';
        if (cur) cur.textContent = l.title || '';
        trustChips(l);

        var uuid = l.uuid;
        var url = API + 'get_listings.php';
        if (l.category && l.category.uuid) {
            fillList('lcvSimilar', 'Annonces similaires', url, new URLSearchParams({ type: 'recommended', limit: 8, category_uuid: l.category.uuid, exclude_uuid: uuid }), 'item.html');
        }
        var s = l.seller || {};
        if (s.uuid && !document.body.classList.contains('is-jago')) {
            var name = s.business_name || s.username || 'ce vendeur';
            fillList('lcvSellerMore', 'Autres annonces de ' + name, url, new URLSearchParams({ type: 'all_active', per_page: 4, seller_uuid: s.uuid, exclude_uuid: uuid }), s.business_name ? '' : '');
        }
    }

    document.addEventListener('lcv:listing', function (e) { ready(function () { onListing(e.detail); }); });
    if (window.__lcvListing) ready(function () { onListing(window.__lcvListing); });
})();
