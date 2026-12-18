/* lcv-trust.js - confiance entre membres : indicateurs et badges du vendeur, bouton Suivre, avis après une vente, liste d'avis.
   Utilisé par view.html, shop.html et deal.html. Aucune dépendance. Texte en français, sans emoji, aucune insertion de HTML (textContent uniquement). */
(function (w, d) {
    'use strict';
    var API = 'https://api.lecoinventes.com/';
    var CSS = '.lcv-tr{margin:10px 0;font-size:13.5px}' +
        '.lcv-tr-line{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}' +
        '.lcv-tr-stars{display:inline-flex;gap:1px;vertical-align:middle}.lcv-tr-star{width:15px;height:15px;fill:rgba(128,128,128,.35)}.lcv-tr-star.on{fill:#f5a623}' +
        '.lcv-tr-note{font-weight:700}.lcv-tr-muted{opacity:.72}' +
        '.lcv-tr-badges{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}' +
        '.lcv-tr-badge{padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600;background:rgba(40,167,69,.13);color:#1e7e34;border:1px solid rgba(40,167,69,.25)}' +
        '.lcv-tr-badge.b-FAST_REPLY{background:rgba(13,110,253,.1);color:#0b5ed7;border-color:rgba(13,110,253,.25)}' +
        '.lcv-tr-badge.b-TOP_RATED{background:rgba(245,166,35,.15);color:#a86400;border-color:rgba(245,166,35,.35)}' +
        '.lcv-tr-btn{height:38px;border:1px solid rgba(128,128,128,.4);background:transparent;color:inherit;border-radius:12px;padding:0 16px;font-weight:600;cursor:pointer}' +
        '.lcv-tr-btn.on{background:rgba(128,128,128,.14)}.lcv-tr-btn.primary{background:rgb(var(--theme-color,40,100,220));border-color:transparent;color:#fff}.lcv-tr-btn:disabled{opacity:.5;cursor:wait}' +
        '.lcv-tr-box{border:1px solid rgba(128,128,128,.28);border-radius:14px;padding:14px;margin:12px 0;background:rgba(128,128,128,.06)}' +
        '.lcv-tr-box h4{font-size:15px;margin:0 0 4px}.lcv-tr-box p{margin:0 0 10px;font-size:13px;opacity:.78}' +
        '.lcv-tr-pick{display:inline-flex;gap:4px;margin:4px 0 10px}.lcv-tr-pick button{border:0;background:transparent;padding:2px;cursor:pointer}' +
        '.lcv-tr-pick svg{width:30px;height:30px;fill:rgba(128,128,128,.4)}.lcv-tr-pick button.on svg{fill:#f5a623}' +
        '.lcv-tr-box textarea{width:100%;min-height:70px;border:1px solid rgba(128,128,128,.4);border-radius:10px;padding:8px 10px;background:transparent;color:inherit;resize:vertical;font:inherit}' +
        '.lcv-tr-msg{font-size:12.5px;min-height:16px;margin-top:6px}.lcv-tr-msg.err{color:#b02a37}.lcv-tr-msg.ok{color:#1e7e34}' +
        '.lcv-tr-rev{padding:10px 0;border-top:1px solid rgba(128,128,128,.2)}.lcv-tr-rev:first-child{border-top:0}' +
        '.lcv-tr-rev-h{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;opacity:.8;margin-bottom:3px}';
    var STAR = 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z';

    function css() { if (d.getElementById('lcv-tr-css')) return; var s = d.createElement('style'); s.id = 'lcv-tr-css'; s.textContent = CSS; d.head.appendChild(s); }
    function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function svgStar(on, cls) {
        var s = d.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', cls + (on ? ' on' : ''));
        var p = d.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', STAR); s.appendChild(p); return s;
    }
    function stars(avg) { var h = el('span', 'lcv-tr-stars'); for (var i = 1; i <= 5; i++) h.appendChild(svgStar(avg >= i - 0.5, 'lcv-tr-star')); return h; }
    function token() { try { var a = JSON.parse(w.localStorage.getItem('lecoinventes_auth_v2') || '{}'); return (a.auth && a.auth.token) || a.token || ''; } catch (e) { return ''; } }
    function me() { try { var a = JSON.parse(w.localStorage.getItem('lecoinventes_auth_v2') || '{}'); return (a.user && a.user.uuid) || (a.auth && a.auth.user && a.auth.user.uuid) || ''; } catch (e) { return ''; } }
    function call(file, payload) {
        var h = { 'Content-Type': 'application/json' }, t = token(); if (t) h.Authorization = 'Bearer ' + t;
        return fetch(API + file, { method: 'POST', headers: h, body: JSON.stringify(payload) }).then(function (r) { return r.json(); });
    }

    var T = {
        /** Note, ventes, délai de réponse et badges d'un vendeur. */
        sellerTrust: function (host, sellerUuid) {
            if (!host || !sellerUuid) return; css();
            call('trust_api.php', { action: 'seller_trust', seller_uuid: sellerUuid }).then(function (r) {
                host.textContent = ''; if (!r || !r.success) { host.style.display = 'none'; return; }
                var x = r.data, box = el('div', 'lcv-tr'), line = el('div', 'lcv-tr-line');
                if (x.rating_count > 0) {
                    var a = el('span'); a.appendChild(stars(x.rating_avg)); a.appendChild(el('span', 'lcv-tr-note', ' ' + Number(x.rating_avg).toFixed(1).replace('.', ',')));
                    a.appendChild(el('span', 'lcv-tr-muted', ' (' + x.rating_count + ' avis)')); line.appendChild(a);
                } else { line.appendChild(el('span', 'lcv-tr-muted', 'Pas encore d\'avis')); }
                if (x.completed_sales > 0) line.appendChild(el('span', null, x.completed_sales + (x.completed_sales > 1 ? ' ventes réalisées' : ' vente réalisée')));
                if (x.completion_rate != null) line.appendChild(el('span', null, x.completion_rate + ' % des ventes menées à terme'));
                if (x.reply_label) line.appendChild(el('span', null, x.reply_label));
                box.appendChild(line);
                if (x.badges && x.badges.length) { var b = el('div', 'lcv-tr-badges'); x.badges.forEach(function (g) { b.appendChild(el('span', 'lcv-tr-badge b-' + g.code, g.label)); }); box.appendChild(b); }
                host.appendChild(box);
            }).catch(function () { host.style.display = 'none'; });
        },

        /** Bouton Suivre / Ne plus suivre. Masqué pour le vendeur lui-même. */
        followButton: function (host, sellerUuid) {
            if (!host || !sellerUuid) return; css();
            if (me() && me() === sellerUuid) { host.style.display = 'none'; return; }
            var btn = el('button', 'lcv-tr-btn', 'Suivre'), cnt = el('span', 'lcv-tr-muted'), wrap = el('div', 'lcv-tr-line');
            btn.type = 'button'; wrap.appendChild(btn); wrap.appendChild(cnt); host.textContent = ''; host.appendChild(wrap);
            var following = false;
            function paint(data) { following = !!data.following; btn.textContent = following ? 'Abonné' : 'Suivre'; btn.className = 'lcv-tr-btn' + (following ? ' on' : ''); cnt.textContent = data.followers > 0 ? data.followers + (data.followers > 1 ? ' abonnés' : ' abonné') : ''; }
            call('follow_api.php', { action: 'status', seller_uuid: sellerUuid }).then(function (r) { if (r && r.success) paint(r.data); else wrap.style.display = 'none'; }).catch(function () { wrap.style.display = 'none'; });
            btn.addEventListener('click', function () {
                if (!token()) { w.location.href = 'login.html'; return; }
                btn.disabled = true;
                call('follow_api.php', { action: following ? 'unfollow' : 'follow', seller_uuid: sellerUuid }).then(function (r) { btn.disabled = false; if (r && r.success) paint(r.data); else if (r && r.message) { cnt.textContent = r.message; } }).catch(function () { btn.disabled = false; });
            });
        },

        /** Formulaire d'avis pour une transaction terminée. opts : transactionUuid, role ('buyer'|'seller'), otherName, onDone() */
        reviewBox: function (host, opts) {
            if (!host || !opts || !opts.transactionUuid) return; css(); host.textContent = '';
            var seller = opts.role === 'buyer';
            var box = el('div', 'lcv-tr-box');
            box.appendChild(el('h4', null, seller ? 'Comment s\'est passée cette vente ?' : 'Comment s\'est passé cet achat ?'));
            box.appendChild(el('p', null, 'Votre avis aide les autres membres' + (opts.otherName ? ' et concerne ' + opts.otherName : '') + '. Il sera publié quand l\'autre partie aura donné le sien, ou dans 7 jours.'));
            var rating = 0, pick = el('div', 'lcv-tr-pick'), btns = [];
            for (var i = 1; i <= 5; i++) (function (n) {
                var b = el('button'); b.type = 'button'; b.setAttribute('aria-label', n + (n > 1 ? ' étoiles' : ' étoile')); b.appendChild(svgStar(false, ''));
                b.addEventListener('click', function () { rating = n; btns.forEach(function (x, k) { x.className = k < n ? 'on' : ''; }); });
                btns.push(b); pick.appendChild(b);
            })(i);
            var ta = el('textarea'); ta.maxLength = 500; ta.placeholder = seller ? 'Communication, état de l\'article, respect du rendez-vous... (facultatif)' : 'Paiement, ponctualité, échange... (facultatif)';
            var go = el('button', 'lcv-tr-btn primary', 'Envoyer mon avis'); go.type = 'button'; go.style.marginTop = '10px';
            var msg = el('div', 'lcv-tr-msg');
            go.addEventListener('click', function () {
                if (!rating) { msg.className = 'lcv-tr-msg err'; msg.textContent = 'Choisissez une note de 1 à 5 étoiles.'; return; }
                go.disabled = true; msg.className = 'lcv-tr-msg'; msg.textContent = '';
                call('trust_api.php', { action: 'submit_review', transaction_uuid: opts.transactionUuid, rating: rating, comment: ta.value.trim() }).then(function (r) {
                    go.disabled = false;
                    if (r && r.success) { box.textContent = ''; box.appendChild(el('h4', null, 'Merci pour votre avis')); box.appendChild(el('p', null, r.message)); if (opts.onDone) opts.onDone(); }
                    else { msg.className = 'lcv-tr-msg err'; msg.textContent = (r && r.message) || 'Envoi impossible pour le moment.'; if (r && /déjà/.test(r.message || '')) host.style.display = 'none'; }
                }).catch(function () { go.disabled = false; msg.className = 'lcv-tr-msg err'; msg.textContent = 'Connexion impossible. Réessayez.'; });
            });
            box.appendChild(pick); box.appendChild(ta); box.appendChild(go); box.appendChild(msg); host.appendChild(box);
            // masque le formulaire si l'avis a déjà été donné
            call('trust_api.php', { action: 'pending_reviews' }).then(function (r) {
                if (!r || !r.success) return;
                var still = (r.data.pending || []).some(function (p) { return p.transaction_uuid === opts.transactionUuid; });
                if (!still) host.style.display = 'none';
            }).catch(function () { });
        },

        /** Derniers avis reçus par un membre. */
        reviewsList: function (host, userUuid) {
            if (!host || !userUuid) return; css();
            call('trust_api.php', { action: 'reviews_for', user_uuid: userUuid }).then(function (r) {
                host.textContent = ''; if (!r || !r.success || !r.data.reviews.length) { host.style.display = 'none'; return; }
                var box = el('div', 'lcv-tr'); box.appendChild(el('h4', null, 'Avis des membres')); box.firstChild.style.cssText = 'font-size:15px;margin:0 0 6px';
                r.data.reviews.forEach(function (v) {
                    var row = el('div', 'lcv-tr-rev'), h = el('div', 'lcv-tr-rev-h'), left = el('span'); left.appendChild(stars(v.rating)); left.appendChild(el('span', null, ' ' + v.author));
                    h.appendChild(left); h.appendChild(el('span', null, v.about + ' - ' + String(v.created_at).slice(0, 10).split('-').reverse().join('/')));
                    row.appendChild(h); if (v.comment) row.appendChild(el('div', null, v.comment)); box.appendChild(row);
                });
                host.appendChild(box);
            }).catch(function () { host.style.display = 'none'; });
        }
    };
    w.LCVTrust = T;
})(window, document);
