/* Carte d'annonce unique de Le Coin Ventes (modele : page d'accueil).
   window.LcvCard.create(listing, options) -> HTMLElement
   options : type ('flash_sale'|'recommended'|'new_arrivals'|'most_favorited'|'daily_selection'),
             badge {text, cls}, statusBadge {text, cls}, hideFavorite, extraHtml, extraClass,
             imageBase, onFavoriteChange(uuid, isFav) */
(function () {
    'use strict';
    if (window.LcvCard) return;

    var NS = 'http://www.w3.org/2000/svg';
    var ICONS = {
        star: '<path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8 6.6 19.7l1-6.1L3.2 9.3l6.1-.9z"/>',
        heart: '<path d="M12 20.5S3.5 15.2 3.5 9.1A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.5 2.5c0 6.1-8.5 11.4-8.5 11.4z"/>',
        eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
        image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 9"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
        truck: '<path d="M2 6h11v10H2zM13 9h4.5l3.5 3.5V16h-8"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>',
        bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'
    };

    function ic(name, extra) {
        return '<svg class="lcv-ic' + (extra ? ' ' + extra : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
    }
    function esc(t) {
        if (t === null || t === undefined) return '';
        return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
    function cfg() { try { return (typeof CONFIG !== 'undefined' && CONFIG) || window.CONFIG || {}; } catch (e) { return window.CONFIG || {}; } }

    function fmtPrice(price, currency) {
        var p = Math.round(num(price));
        if (!p) return '';
        return p.toLocaleString('fr-FR', { useGrouping: true, minimumFractionDigits: 0 }).replace(/[  \s]/g, '.') + ' ' + (currency || 'FCFA');
    }
    function fmtCount(n) {
        n = Math.round(num(n));
        if (n >= 1000000) return (n / 1000000).toFixed(1).replace('.0', '').replace('.', ',') + ' M';
        if (n >= 1000) return (n / 1000).toFixed(1).replace('.0', '').replace('.', ',') + ' k';
        return String(n);
    }

    function imageUrl(listing, base) {
        var u = listing.image_url || listing.main_image || listing.thumbnail_url || listing.display_image ||
            (listing.images && listing.images[0] && (listing.images[0].image_url || listing.images[0].url));
        if (!u || u === 'null' || !String(u).trim()) return '';
        u = String(u).trim();
        if (/^(https?:|data:)/i.test(u)) return u;
        var b = base || cfg().BASE_URL || '';
        return b + (u.charAt(0) === '/' ? u.slice(1) : u);
    }

    function pricing(l) {
        var price = num(l.price), final = price, original = 0, pct = 0;
        var type = l.discount_type, val = num(l.discount_value);
        if (type && val > 0 && l.promotion_type && price > 0) {
            if (type === 'PERCENTAGE') { final = price * (1 - val / 100); pct = val; }
            else if (type === 'FIXED') { final = price - val; pct = (val / price) * 100; }
            if (final > 0 && final < price) original = price; else { final = price; pct = 0; }
        }
        return { final: final, original: original, pct: Math.round(pct) };
    }

    function priceHtml(l, p) {
        if (p.final > 0) {
            var h = '<span class="lcv-card-now">' + esc(fmtPrice(p.final, l.currency)) + '</span>';
            if (p.original > p.final) h += '<span class="lcv-card-was">' + esc(fmtPrice(p.original, l.currency)) + '</span>';
            return h;
        }
        if (num(l.price_min) > 0 && num(l.price_max) > 0) {
            return '<span class="lcv-card-range">' + esc(fmtPrice(l.price_min, l.currency)) + ' - ' + esc(fmtPrice(l.price_max, l.currency)) + '</span>';
        }
        return '<span class="lcv-card-range">Prix sur demande</span>';
    }

    function starsHtml(r) {
        var full = Math.floor(r), half = (r % 1) >= 0.5, h = '';
        for (var i = 1; i <= 5; i++) {
            h += ic('star', (i <= full || (i === full + 1 && half)) ? '' : 'is-off');
        }
        return h;
    }

    function isRecent(d, days) {
        if (!d) return false;
        var t = new Date(String(d).replace(' ', 'T')).getTime();
        return isFinite(t) && (Date.now() - t) < days * 86400000;
    }

    function typeBadge(type, l) {
        switch (type) {
            case 'daily_selection': return { text: 'Top vues', cls: '' };
            case 'recommended': return { text: l.is_personalized ? 'Pour vous' : 'Recommandé', cls: '' };
            case 'new_arrivals': return { text: 'Nouveau', cls: '' };
            case 'most_favorited': return { text: 'Populaire', cls: '' };
            case 'flash_sale': return { text: 'Flash', cls: 'is-flash' };
        }
        return null;
    }

    function badgeFor(l, o, p) {
        if (o.statusBadge) return o.statusBadge;
        if (l.is_sponsored) return { text: l.boost_label || 'Sponsorisé', cls: 'is-info' };
        if (o.badge && o.badge.text) return o.badge;
        if (p.pct > 0) return { text: '-' + p.pct + '%', cls: 'is-discount' };
        if (String(l.promotion_type || '').toUpperCase() === 'FLASH') return { text: 'Flash', cls: 'is-flash' };
        var tb = typeBadge(o.type, l);
        if (tb) return tb;
        if (isRecent(l.created_at, 7)) return { text: 'Nouveau', cls: '' };
        return null;
    }

    var COND = { NEW: 'Neuf', USED: 'Occasion', REFURBISHED: 'Reconditionné' };

    function metricsHtml(l) {
        var rating = num(l.average_rating !== undefined ? l.average_rating : l.avg_rating);
        var reviews = Math.round(num(l.review_count !== undefined ? l.review_count : l.reviews_count));
        var left = rating > 0
            ? '<span class="lcv-card-stars" aria-hidden="true">' + starsHtml(rating) + '</span>' +
              '<span class="lcv-card-rate">' + rating.toFixed(1).replace('.', ',') + '</span>' +
              (reviews > 0 ? '<span class="lcv-card-count">(' + reviews + ')</span>' : '')
            : '<span class="lcv-card-none">Aucun avis</span>';
        var favs = Math.round(num(l.favorite_count));
        var right = '';
        if (favs > 0) right = '<span class="lcv-card-sold" title="Ajouté en favori">' + ic('heart') + fmtCount(favs) + (favs > 1 ? ' favoris' : ' favori') + '</span>';
        var aria = rating > 0 ? ' role="img" aria-label="Note ' + rating.toFixed(1) + ' sur 5' + (reviews ? ', ' + reviews + ' avis' : '') + '"' : '';
        return '<div class="lcv-card-meta"><div class="lcv-card-rating"' + aria + '>' + left + '</div>' + right + '</div>';
    }

    function tagsHtml(l) {
        var tags = '', sell = !l.ad_type || String(l.ad_type).toUpperCase() === 'SELL';
        var cond = COND[String(l.condition || '').toUpperCase()];
        if (cond && sell) tags += '<span class="lcv-card-tag">' + cond + '</span>';
        var ds = String(l.delivery_status || '').toUpperCase();
        if (ds === 'DELIVERY_AVAILABLE' || ds === 'DELIVERY_ONLY') tags += '<span class="lcv-card-tag is-ok">' + ic('truck') + 'Livraison</span>';
        var where = l.location_city || l.location_name || l.location_region || '';
        if (where) tags += '<span class="lcv-card-where" title="' + esc(where) + '">' + ic('pin') + esc(where) + '</span>';
        return '<div class="lcv-card-tags">' + tags + '</div>';
    }

    function timerHtml(l, o) {
        if (o.type !== 'flash_sale' || !l.expires_at) return '';
        var h = Math.max(0, Math.floor((new Date(String(l.expires_at).replace(' ', 'T')) - new Date()) / 3600000));
        if (!isFinite(h) || h >= 48) return '';
        return '<div class="lcv-card-timer">' + ic('clock') + '<span>' + h + 'h restantes</span></div>';
    }

    /* ---------- Favoris ---------- */
    var favCache = {};
    var queue = [], running = 0;

    function authUser() {
        try {
            var c = cfg();
            var raw = JSON.parse(localStorage.getItem(c.AUTH_STORAGE_KEY || 'lecoinventes_auth_v2') || '{}');
            var u = raw.user || (raw.auth && raw.auth.user);
            return u && u.uuid ? u.uuid : null;
        } catch (e) { return null; }
    }
    function favUrl() { var c = cfg(); return c.FAVORITE_API_URL || ((c.API_URL || 'https://api.lecoinventes.com/') + 'toggle_favorite.php'); }
    function toast(msg) {
        try { if (typeof window.showToast === 'function') { window.showToast(msg); return; } } catch (e) {}
        var t = document.createElement('div');
        t.setAttribute('role', 'status');
        t.textContent = msg;
        t.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:100000;background:#202326;color:#fff;padding:10px 16px;border-radius:8px;font-size:13px;max-width:90vw;box-shadow:0 4px 12px rgba(0,0,0,.25)';
        document.body.appendChild(t);
        setTimeout(function () { t.remove(); }, 2200);
    }
    function guestFavs() { try { return JSON.parse(localStorage.getItem('product_favorites') || '[]'); } catch (e) { return []; } }
    function setFavUi(btn, on) {
        btn.classList.toggle('is-fav', !!on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.title = on ? 'Retirer des favoris' : 'Ajouter aux favoris';
        btn.setAttribute('aria-label', btn.title);
    }
    function pump() {
        while (running < 3 && queue.length) {
            var job = queue.shift(); running++;
            job().then(function () { running--; pump(); }, function () { running--; pump(); });
        }
    }
    function checkFav(btn, uuid) {
        if (uuid in favCache) { setFavUi(btn, favCache[uuid]); return; }
        var user = authUser();
        if (!user) { setFavUi(btn, guestFavs().indexOf(uuid) !== -1); return; }
        queue.push(function () {
            return fetch(favUrl() + '?user_uuid=' + encodeURIComponent(user) + '&listing_uuid=' + encodeURIComponent(uuid) + '&action=check')
                .then(function (r) { return r.json(); })
                .then(function (d) { if (d && d.success) { favCache[uuid] = !!d.is_favorite; setFavUi(btn, favCache[uuid]); } })
                .catch(function () {});
        });
        pump();
    }
    function toggleFav(btn, uuid, o) {
        var user = authUser(), was = btn.classList.contains('is-fav'), next = !was;
        btn.style.transform = 'scale(1.2)';
        setTimeout(function () { btn.style.transform = ''; }, 200);
        if (!user) {
            var g = guestFavs(), i = g.indexOf(uuid);
            if (next && i === -1) g.push(uuid); else if (!next && i !== -1) g.splice(i, 1);
            try { localStorage.setItem('product_favorites', JSON.stringify(g)); } catch (e) {}
            setFavUi(btn, next); favCache[uuid] = next;
            if (o.onFavoriteChange) o.onFavoriteChange(uuid, next);
            return;
        }
        fetch(favUrl(), {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_uuid: user, listing_uuid: uuid, action: next ? 'add' : 'remove' })
        }).then(function (r) { return r.json(); }).then(function (d) {
            if (d && d.success) {
                favCache[uuid] = next; setFavUi(btn, next);
                toast(next ? 'Ajouté aux favoris' : 'Retiré des favoris');
                if (o.onFavoriteChange) o.onFavoriteChange(uuid, next);
            } else toast((d && d.message) || 'Action impossible pour le moment');
        }).catch(function () { toast('Erreur de connexion'); });
    }

    /* ---------- Rendu ---------- */
    function create(listing, options) {
        var l = listing || {}, o = options || {};
        var uuid = l.uuid || l.listing_uuid || '';
        var url = o.url || ('view.html?id=' + encodeURIComponent(uuid));
        var img = imageUrl(l, o.imageBase);
        var p = pricing(l);
        var b = badgeFor(l, o, p);
        var title = l.title || 'Sans titre';

        var card = document.createElement('article');
        card.className = 'lcv-card' + (o.extraClass ? ' ' + o.extraClass : '');
        if (uuid) card.setAttribute('data-listing-uuid', uuid);

        var media = img
            ? '<img src="' + esc(img) + '" alt="' + esc(title) + '" loading="lazy" decoding="async">'
            : '<div class="lcv-card-noimg">' + ic('image') + '</div>';

        card.innerHTML =
            '<div class="lcv-card-media">' +
                '<a href="' + esc(url) + '" class="lcv-card-medialink" tabindex="-1" aria-hidden="true" style="display:block;width:100%;height:100%">' + media + '</a>' +
                (b ? '<span class="lcv-card-badge ' + esc(b.cls || '') + '">' + esc(b.text) + '</span>' : '') +
                '<div class="lcv-card-actions">' +
                    (o.hideFavorite ? '' : '<button type="button" class="lcv-card-btn lcv-card-fav" aria-pressed="false" title="Ajouter aux favoris" aria-label="Ajouter aux favoris">' + ic('heart') + '</button>') +
                    '<a href="' + esc(url) + '" class="lcv-card-btn lcv-card-eye" title="Voir l\'annonce" aria-label="Voir l\'annonce">' + ic('eye') + '</a>' +
                '</div>' +
            '</div>' +
            '<div class="lcv-card-body">' +
                '<span class="lcv-card-cat">' + esc(l.category_name || 'Catégorie') + '</span>' +
                '<a href="' + esc(url) + '" class="lcv-card-title" title="' + esc(title) + '">' + esc(title) + '</a>' +
                timerHtml(l, o) +
                metricsHtml(l) +
                tagsHtml(l) +
                '<div class="lcv-card-bottom">' +
                    '<div class="lcv-card-price">' + priceHtml(l, p) + '</div>' +
                    '<a href="' + esc(url) + '" class="lcv-card-view">' + ic('eye') + 'Voir</a>' +
                '</div>' +
                (o.extraHtml ? '<div class="lcv-card-extra">' + o.extraHtml + '</div>' : '') +
            '</div>';

        var imgEl = card.querySelector('.lcv-card-media img');
        if (imgEl) imgEl.addEventListener('error', function () {
            var a = card.querySelector('.lcv-card-medialink');
            if (a) a.innerHTML = '<div class="lcv-card-noimg">' + ic('image') + '</div>';
        });

        var fav = card.querySelector('.lcv-card-fav');
        if (fav && uuid) {
            if (o.isFavorite) { favCache[uuid] = true; setFavUi(fav, true); } else checkFav(fav, uuid);
            fav.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggleFav(fav, uuid, o); });
        }
        return card;
    }


    /* ---------- Carte DEME (prestataire) : meme gabarit que la carte d'annonce ---------- */
    function createHelper(h, options) {
        var o = options || {}, d = h || {};
        var url = o.url || ('helper.html?id=' + encodeURIComponent(d.uuid || ''));
        var img = imageUrl({ image_url: d.profile_picture_url }, o.imageBase);
        var name = d.display_name || d.first_name || 'DEME';
        var services = d.services || [];
        var firstSvc = services[0] && services[0].name ? services[0].name : '';
        var b = d.is_sponsored ? { text: d.boost_label || 'Sponsorisé', cls: 'is-info' }
              : (d.is_available ? { text: 'Disponible', cls: 'is-discount' } : { text: 'Occupé', cls: 'is-muted' });
        var rating = num(d.average_rating), reviews = Math.round(num(d.reviews_count));
        var left = rating > 0
            ? '<span class="lcv-card-stars" aria-hidden="true">' + starsHtml(rating) + '</span><span class="lcv-card-rate">' + rating.toFixed(1).replace('.', ',') + '</span>' + (reviews > 0 ? '<span class="lcv-card-count">(' + reviews + ')</span>' : '')
            : '<span class="lcv-card-none">Nouveau</span>';
        var missions = Math.round(num(d.missions_completed));
        var right = missions > 0 ? '<span class="lcv-card-sold">' + ic('bag') + fmtCount(missions) + (missions > 1 ? ' missions' : ' mission') + '</span>' : '';
        var tags = '';
        services.slice(0, 2).forEach(function (s) { if (s && s.name) tags += '<span class="lcv-card-tag">' + esc(s.name) + '</span>'; });
        if (d.accepts_urgent) tags += '<span class="lcv-card-tag is-ok">Urgences</span>';
        var where = d.location_display || d.city || '';
        if (d.distance_km !== null && d.distance_km !== undefined && isFinite(Number(d.distance_km))) {
            var km = Number(d.distance_km);
            var dist = (window.LcvGeo && window.LcvGeo.km) ? window.LcvGeo.km(km) : (km < 1 ? Math.round(km * 1000) + ' m' : km.toFixed(1).replace('.', ',') + ' km');
            where = (where ? where + ' · ' : '') + dist;
        }
        if (where) tags += '<span class="lcv-card-where" title="' + esc(where) + '">' + ic('pin') + esc(where) + '</span>';
        var rmin = num(d.hourly_rate_min), rmax = num(d.hourly_rate_max), rate = '';
        if (rmin > 0 || rmax > 0) rate = '<span class="lcv-card-now">' + esc(fmtPrice(rmin || rmax, d.currency || 'FCFA')) + '</span><span class="lcv-card-was is-plain">par heure</span>';
        else rate = '<span class="lcv-card-range">Sur devis</span>';

        var card = document.createElement('article');
        card.className = 'lcv-card lcv-card--deme' + (o.extraClass ? ' ' + o.extraClass : '');
        if (d.uuid) card.setAttribute('data-helper-uuid', d.uuid);
        var initial = esc((name || '?').charAt(0).toUpperCase());
        var media = img ? '<img src="' + esc(img) + '" alt="' + esc(name) + '" loading="lazy" decoding="async">' : '<div class="lcv-card-noimg lcv-card-initial">' + initial + '</div>';
        card.innerHTML =
            '<div class="lcv-card-media">' +
                '<a href="' + esc(url) + '" class="lcv-card-medialink" tabindex="-1" aria-hidden="true" style="display:block;width:100%;height:100%">' + media + '</a>' +
                '<span class="lcv-card-badge ' + esc(b.cls) + '">' + esc(b.text) + '</span>' +
                '<div class="lcv-card-actions"><a href="' + esc(url) + '" class="lcv-card-btn lcv-card-eye" title="Voir le profil" aria-label="Voir le profil">' + ic('eye') + '</a></div>' +
            '</div>' +
            '<div class="lcv-card-body">' +
                '<span class="lcv-card-cat">DEME' + (firstSvc ? ' · ' + esc(firstSvc) : '') + '</span>' +
                '<a href="' + esc(url) + '" class="lcv-card-title" title="' + esc(name) + '">' + esc(name) + (d.headline ? ' · ' + esc(d.headline) : '') + '</a>' +
                '<div class="lcv-card-meta"><div class="lcv-card-rating">' + left + '</div>' + right + '</div>' +
                '<div class="lcv-card-tags">' + tags + '</div>' +
                '<div class="lcv-card-bottom"><div class="lcv-card-price">' + rate + '</div><a href="' + esc(url) + '" class="lcv-card-view">' + ic('eye') + 'Profil</a></div>' +
            '</div>';
        var imgEl = card.querySelector('.lcv-card-media img');
        if (imgEl) imgEl.addEventListener('error', function () {
            var a = card.querySelector('.lcv-card-medialink');
            if (a) a.innerHTML = '<div class="lcv-card-noimg lcv-card-initial">' + initial + '</div>';
        });
        return card;
    }

    window.LcvCard = { create: create, createHelper: createHelper, price: pricing, formatPrice: fmtPrice };
})();
