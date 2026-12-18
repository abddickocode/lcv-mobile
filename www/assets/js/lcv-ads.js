/* assets/js/lcv-ads.js - Emplacements publicitaires génériques.
 *
 * Usage : placer <div class="lcv-ad-slot" data-placement="ITEM_PAGE"></div> dans une page, puis charger ce script (defer).
 * Attributs facultatifs : data-limit, data-city, data-category, data-category-param (nom du paramètre d'adresse qui porte la catégorie), data-defer="1" (attend lcvAds.refresh()).
 * Contexte de page : window.LCV_AD_CONTEXT = { city: 'Libreville', category: 12 }, puis lcvAds.refresh().
 * L'emplacement reste invisible (aucun vide) tant qu'aucune publicité n'est disponible. Le mot « Publicité » est toujours affiché.
 * Impression comptée quand la publicité est visible à moitié pendant 1 seconde ; clic compté à l'ouverture du lien.
 * Suit les modes jour, nuit et verre liquide (classes body.dark et body.glass).
 */
(function () {
    'use strict';
    if (window.lcvAds) return;

    var API = 'https://api.lecoinventes.com/';
    var seen = {};            // publicités déjà comptées pendant cette page
    var timers = [];
    var io = null;

    function platform() {
        try {
            if (window.Capacitor && typeof window.Capacitor.getPlatform === 'function') {
                var p = String(window.Capacitor.getPlatform()).toUpperCase();
                if (p === 'ANDROID' || p === 'IOS') return p;
            }
        } catch (e) { /* ignore */ }
        return 'WEB';
    }

    function safeUrl(u) {
        u = String(u || '').trim();
        if (!u) return '';
        if (/^(https?:)?\/\//i.test(u)) return u;
        if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return '';   // javascript:, data:, etc.
        return u;                                         // page du site (catalog.html?cat=3)
    }

    function injectCss() {
        if (document.getElementById('lcv-ads-css')) return;
        var s = document.createElement('style'); s.id = 'lcv-ads-css';
        s.textContent =
            '.lcv-ad-slot{display:none;margin:14px 0}' +
            '.lcv-ad-slot.has-ads{display:block}' +
            '.lcv-ad-strip{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch}' +
            '.lcv-ad-strip::-webkit-scrollbar{display:none}' +
            '.lcv-ad{position:relative;flex:0 0 100%;scroll-snap-align:start;display:block;border-radius:14px;overflow:hidden;text-decoration:none;color:inherit;background:#fff;border:1px solid rgba(20,35,60,.1);box-shadow:0 1px 3px rgba(20,35,60,.06)}' +
            '.lcv-ad-slot[data-many="0"] .lcv-ad{flex-basis:100%}' +
            '.lcv-ad-img{display:block;width:100%;height:auto;aspect-ratio:3/1;object-fit:cover;background:#eef1f6}' +
            '.lcv-ad.is-square .lcv-ad-img{aspect-ratio:1/1;max-height:340px}' +
            '.lcv-ad-body{padding:10px 14px 12px;display:flex;align-items:center;gap:12px}' +
            '.lcv-ad-txt{min-width:0;flex:1}' +
            '.lcv-ad-tag{font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;opacity:.6;margin:0 0 2px}' +
            '.lcv-ad-h{font-size:14.5px;font-weight:700;line-height:1.25;margin:0;overflow-wrap:anywhere}' +
            '.lcv-ad-d{font-size:12.5px;opacity:.75;margin:3px 0 0;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
            '.lcv-ad-cta{flex:none;font-size:12.5px;font-weight:700;padding:8px 14px;border-radius:999px;background:#2d7bff;color:#fff;white-space:nowrap}' +
            '.lcv-ad.is-text .lcv-ad-body{padding:14px}' +
            '.lcv-ad-dots{display:flex;justify-content:center;gap:6px;margin-top:8px}' +
            '.lcv-ad-dots i{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.22;transition:opacity .2s}' +
            '.lcv-ad-dots i.on{opacity:.75}' +
            'body.dark .lcv-ad{background:#16212b;color:#eef3f8;border-color:rgba(255,255,255,.12);box-shadow:none}' +
            'body.dark .lcv-ad-img{background:#0f1820}' +
            'body.glass .lcv-ad{background:rgba(255,255,255,.62);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-color:rgba(255,255,255,.5)}' +
            'body.glass.dark .lcv-ad{background:rgba(22,33,43,.7);border-color:rgba(255,255,255,.14)}' +
            '@media (min-width:769px){.lcv-ad-slot[data-placement="SIDEBAR"] .lcv-ad-img{aspect-ratio:1/2;max-height:420px}.lcv-ad-img{aspect-ratio:4/1}}';
        document.head.appendChild(s);
    }

    function post(path, body) {
        try {
            fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true, mode: 'cors' }).catch(function () { });
        } catch (e) { /* ignore */ }
    }

    function observe(el, id) {
        if (seen[id]) return;
        if (!('IntersectionObserver' in window)) { count(id); return; }
        if (!io) {
            io = new IntersectionObserver(function (entries) {
                entries.forEach(function (en) {
                    var adId = en.target.getAttribute('data-ad-id');
                    if (en.isIntersecting && en.intersectionRatio >= 0.5) {
                        if (!en.target._t) en.target._t = setTimeout(function () { count(adId); io.unobserve(en.target); }, 1000);
                    } else if (en.target._t) { clearTimeout(en.target._t); en.target._t = null; }
                });
            }, { threshold: [0, 0.5, 1] });
        }
        io.observe(el);
    }
    function count(id) {
        if (seen[id]) return;
        seen[id] = true;
        post('update_ad_impression.php', { ad_id: parseInt(id, 10), timestamp: Math.floor(Date.now() / 1000) });
    }

    function card(ad) {
        var url = safeUrl(ad.target_url);
        var a = document.createElement(url ? 'a' : 'div');
        a.className = 'lcv-ad' + (ad.format === 'CARD' ? ' is-square' : '') + (ad.format === 'TEXT' ? ' is-text' : '');
        a.setAttribute('data-ad-id', ad.advertisement_id);
        if (ad.bg_color && /^#[0-9a-f]{6}$/i.test(ad.bg_color) && ad.bg_color.toLowerCase() !== '#ffffff') a.style.background = ad.bg_color;
        if (url) {
            a.href = url;
            if (/^(https?:)?\/\//i.test(url)) { a.target = '_blank'; a.rel = 'noopener sponsored'; }
            a.addEventListener('click', function () { post('track_ad_click.php', { ad_id: parseInt(ad.advertisement_id, 10), tracking_id: 'slot_' + ad.advertisement_id + '_' + Date.now() }); });
        }
        if (ad.format !== 'TEXT' && ad.image_url) {
            var pic = document.createElement('picture');
            if (ad.image_url_wide) { var so = document.createElement('source'); so.media = '(min-width:769px)'; so.srcset = ad.image_url_wide; pic.appendChild(so); }
            var img = document.createElement('img');
            img.className = 'lcv-ad-img'; img.src = ad.image_url; img.alt = ad.headline || ad.name || 'Publicité'; img.loading = 'lazy'; img.decoding = 'async';
            img.onerror = function () { var p = a.parentNode; a.remove(); if (p && !p.querySelector('.lcv-ad')) p.closest('.lcv-ad-slot').classList.remove('has-ads'); };
            pic.appendChild(img); a.appendChild(pic);
        }
        var title = ad.headline || ad.name || '';
        var body = document.createElement('div'); body.className = 'lcv-ad-body';
        var txt = document.createElement('div'); txt.className = 'lcv-ad-txt';
        var tag = document.createElement('p'); tag.className = 'lcv-ad-tag'; tag.textContent = 'Publicité' + (ad.business_name ? ' · ' + ad.business_name : ''); txt.appendChild(tag);
        if (title) { var h = document.createElement('p'); h.className = 'lcv-ad-h'; h.textContent = title; txt.appendChild(h); }
        if (ad.description) { var d = document.createElement('p'); d.className = 'lcv-ad-d'; d.textContent = ad.description; txt.appendChild(d); }
        body.appendChild(txt);
        if (url && (ad.cta_label || ad.format === 'TEXT')) { var c = document.createElement('span'); c.className = 'lcv-ad-cta'; c.textContent = ad.cta_label || 'Découvrir'; body.appendChild(c); }
        if (title || ad.description || ad.cta_label || ad.format === 'TEXT') a.appendChild(body);
        return a;
    }

    function render(slot, ads, rotation) {
        slot.innerHTML = '';
        var strip = document.createElement('div'); strip.className = 'lcv-ad-strip';
        ads.forEach(function (ad) { var el = card(ad); strip.appendChild(el); observe(el, ad.advertisement_id); });
        slot.appendChild(strip);
        slot.setAttribute('data-many', ads.length > 1 ? '1' : '0');
        if (ads.length > 1) {
            var dots = document.createElement('div'); dots.className = 'lcv-ad-dots';
            ads.forEach(function (_, i) { var d = document.createElement('i'); if (!i) d.className = 'on'; dots.appendChild(d); });
            slot.appendChild(dots);
            strip.addEventListener('scroll', function () {
                var i = Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth));
                Array.prototype.forEach.call(dots.children, function (d, k) { d.className = k === i ? 'on' : ''; });
            }, { passive: true });
            if (rotation === 'CAROUSEL') {
                var n = 0;
                timers.push(setInterval(function () {
                    if (!document.body.contains(strip) || document.hidden) return;
                    n = (n + 1) % ads.length; strip.scrollTo({ left: n * strip.clientWidth, behavior: 'smooth' });
                }, 6000));
            }
        }
        slot.classList.add('has-ads');
    }

    function load(slot) {
        var ctx = window.LCV_AD_CONTEXT || {};
        var p = slot.getAttribute('data-placement'); if (!p) return;
        var q = ['placement=' + encodeURIComponent(p), 'platform=' + platform()];
        var limit = slot.getAttribute('data-limit'); if (limit) q.push('limit=' + encodeURIComponent(limit));
        var city = slot.getAttribute('data-city') || ctx.city; if (city) q.push('city=' + encodeURIComponent(city));
        var cat = slot.getAttribute('data-category') || ctx.category || ctx.category_uuid;
        var cp = slot.getAttribute('data-category-param');
        if (!cat && cp) { try { cat = new URLSearchParams(location.search).get(cp); } catch (e) { /* ignore */ } }
        if (cat && /^\d+$/.test(String(cat))) q.push('category=' + cat);
        else if (cat && /^[0-9a-f-]{36}$/i.test(String(cat))) q.push('category_uuid=' + cat);
        fetch(API + 'get_ads.php?' + q.join('&'), { cache: 'no-store' })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (j) { if (j && j.success && j.ads && j.ads.length) render(slot, j.ads, j.rotation); else slot.classList.remove('has-ads'); })
            .catch(function () { slot.classList.remove('has-ads'); });
    }

    function init(root) {
        injectCss();
        Array.prototype.forEach.call((root || document).querySelectorAll('.lcv-ad-slot'), function (slot) {
            if (slot.getAttribute('data-defer') === '1' && !slot._go) return;
            if (slot._loaded) return; slot._loaded = true; load(slot);
        });
    }

    window.lcvAds = {
        init: init,
        /** Relance les emplacements (après avoir renseigné window.LCV_AD_CONTEXT). */
        refresh: function (root) {
            Array.prototype.forEach.call((root || document).querySelectorAll('.lcv-ad-slot'), function (s) { s._go = true; s._loaded = false; });
            init(root);
        }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); }); else init();
})();
