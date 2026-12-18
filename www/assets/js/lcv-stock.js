/* lcv-stock.js - choix de la quantité (acheteur) et gestion du stock (vendeur) pour les annonces à plusieurs exemplaires.
   Utilisé par view.html (fiche annonce) et chat.html (offre). Aucune dépendance. Texte en français, sans emoji. */
(function (w, d) {
    'use strict';
    var CSS = '.lcv-stk{border:1px solid rgba(128,128,128,.28);border-radius:14px;padding:12px 14px;margin:12px 0;background:rgba(128,128,128,.06)}' +
        '.lcv-stk-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}' +
        '.lcv-stk-title{font-weight:600;font-size:14px}.lcv-stk-sub{font-size:12.5px;opacity:.75;margin-top:2px}' +
        '.lcv-stk-step{display:inline-flex;align-items:center;border:1px solid rgba(128,128,128,.4);border-radius:12px;overflow:hidden}' +
        '.lcv-stk-step button{width:38px;height:38px;border:0;background:transparent;font-size:20px;line-height:1;cursor:pointer;color:inherit}' +
        '.lcv-stk-step button:disabled{opacity:.3;cursor:not-allowed}' +
        '.lcv-stk-step input{width:56px;height:38px;border:0;border-left:1px solid rgba(128,128,128,.3);border-right:1px solid rgba(128,128,128,.3);text-align:center;font-weight:600;background:transparent;color:inherit;-moz-appearance:textfield}' +
        '.lcv-stk-step input::-webkit-outer-spin-button,.lcv-stk-step input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}' +
        '.lcv-stk-total{font-size:13px;margin-top:8px}.lcv-stk-total b{font-size:15px}' +
        '.lcv-stk-pill{display:inline-block;padding:2px 10px;border-radius:999px;font-size:12px;font-weight:600;background:rgba(40,167,69,.14);color:#1e7e34}' +
        '.lcv-stk-pill.low{background:rgba(255,152,0,.16);color:#b45f00}.lcv-stk-pill.out{background:rgba(220,53,69,.14);color:#b02a37}' +
        '.lcv-stk-own{margin-top:10px;padding-top:10px;border-top:1px dashed rgba(128,128,128,.35);display:grid;gap:8px}' +
        '.lcv-stk-own label{font-size:12.5px;opacity:.8;display:block;margin-bottom:3px}' +
        '.lcv-stk-own .f{display:flex;gap:8px}.lcv-stk-own input{flex:1;min-width:0;height:36px;border:1px solid rgba(128,128,128,.4);border-radius:10px;padding:0 10px;background:transparent;color:inherit}' +
        '.lcv-stk-own button{height:36px;border:0;border-radius:10px;padding:0 14px;font-weight:600;cursor:pointer;background:rgb(var(--theme-color,40,120,255));color:#fff}' +
        '.lcv-stk-msg{font-size:12.5px;min-height:16px}.lcv-stk-msg.err{color:#b02a37}.lcv-stk-msg.ok{color:#1e7e34}';

    function css() { if (d.getElementById('lcv-stk-css')) return; var s = d.createElement('style'); s.id = 'lcv-stk-css'; s.textContent = CSS; d.head.appendChild(s); }
    function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function fmt(n) { try { return Number(n).toLocaleString('fr-FR') + ' FCFA'; } catch (e) { return n + ' FCFA'; } }
    function key(uuid) { return 'lcv_qty_' + uuid; }

    var S = {
        getQty: function (uuid) { try { var v = parseInt(w.sessionStorage.getItem(key(uuid)), 10); return v > 0 ? v : 1; } catch (e) { return 1; } },
        setQty: function (uuid, q) { try { w.sessionStorage.setItem(key(uuid), String(q)); } catch (e) { } },
        fromUrl: function () { try { var q = parseInt(new URLSearchParams(w.location.search).get('qty'), 10); return q > 0 ? q : 0; } catch (e) { return 0; } },
        /** Plafond de la quantité choisissable : stock restant et limite par commande. */
        limit: function (remaining, max) {
            var r = (remaining == null || isNaN(remaining)) ? 9999 : Math.max(0, Number(remaining));
            var m = (max && Number(max) > 0) ? Number(max) : 9999;
            return Math.min(r, m);
        },
        /** opts : uuid, adType, status, state ('IN_STOCK'|'LOW'|'OUT'), maxSelectable, max, unitPrice, isOwner, stockUrl, initial, onChange(q), onRestocked()
            Le public ne reçoit jamais le stock exact : seulement un état et la quantité maximale qu'il peut commander. */
        mount: function (host, opts) {
            if (!host) return null;
            css(); host.textContent = '';
            if (opts.adType && opts.adType !== 'SELL') { host.style.display = 'none'; return null; }
            var cap = (opts.maxSelectable == null || isNaN(opts.maxSelectable)) ? null : Number(opts.maxSelectable);
            var lim = cap === null ? 1 : S.limit(cap, opts.max);
            var sold = opts.status === 'SOLD' || opts.state === 'OUT' || (cap !== null && cap <= 0);
            var multi = lim > 1;
            if (!multi && !opts.isOwner && !sold) { host.style.display = 'none'; return null; }
            host.style.display = '';
            var box = el('div', 'lcv-stk'); host.appendChild(box);
            if (!opts.isOwner) {
                var row = el('div', 'lcv-stk-row'); box.appendChild(row);
                var left = el('div'); row.appendChild(left);
                left.appendChild(el('div', 'lcv-stk-title', sold ? 'Plus de stock disponible' : 'Quantité'));
                var pill = el('span', 'lcv-stk-pill');
                if (sold) { pill.className += ' out'; pill.textContent = opts.status !== 'SOLD' ? 'Tout est réservé pour le moment' : 'Épuisé'; }
                else if (opts.state === 'LOW') { pill.className += ' low'; pill.textContent = 'Dernières pièces'; }
                else { pill.textContent = 'Disponible'; }
                var sub = el('div', 'lcv-stk-sub'); sub.appendChild(pill);
                if (opts.max) { sub.appendChild(d.createTextNode('  Limité à ' + opts.max + ' par commande')); }
                left.appendChild(sub);
                var total = el('div', 'lcv-stk-total');
                if (!sold && lim >= 1) {
                    var q = Math.min(Math.max(1, opts.initial || S.fromUrl() || S.getQty(opts.uuid)), lim);
                    var step = el('div', 'lcv-stk-step'); row.appendChild(step);
                    var minus = el('button', null, '−'), plus = el('button', null, '+'), inp = el('input');
                    minus.type = 'button'; plus.type = 'button'; minus.setAttribute('aria-label', 'Moins'); plus.setAttribute('aria-label', 'Plus');
                    inp.type = 'number'; inp.min = 1; inp.max = lim; inp.value = q; inp.setAttribute('aria-label', 'Quantité');
                    step.appendChild(minus); step.appendChild(inp); step.appendChild(plus);
                    var apply = function (v) {
                        v = parseInt(v, 10); if (isNaN(v)) v = 1; v = Math.max(1, Math.min(lim, v));
                        inp.value = v; minus.disabled = v <= 1; plus.disabled = v >= lim;
                        S.setQty(opts.uuid, v);
                        total.textContent = '';
                        if (opts.unitPrice) { total.appendChild(d.createTextNode(v + ' x ' + fmt(opts.unitPrice) + ' = ')); total.appendChild(el('b', null, fmt(v * opts.unitPrice))); }
                        if (opts.onChange) opts.onChange(v);
                    };
                    minus.onclick = function () { apply(parseInt(inp.value, 10) - 1); };
                    plus.onclick = function () { apply(parseInt(inp.value, 10) + 1); };
                    inp.onchange = function () { apply(inp.value); };
                    box.appendChild(total); apply(q);
                }
            } else if (opts.stockUrl) { S.mountOwner(box, opts); }
            return box;
        },
        token: function () { try { var a = JSON.parse(w.localStorage.getItem('lecoinventes_auth_v2') || '{}'); return (a.auth && a.auth.token) || a.token || ''; } catch (e) { return ''; } },
        call: function (url, body) {
            var h = { 'Content-Type': 'application/json' }, t = S.token(); if (t) h.Authorization = 'Bearer ' + t;
            return w.fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) }).then(function (r) { return r.json(); });
        },
        /** Panneau du vendeur : les chiffres exacts ne sont lus qu'avec son jeton, ils ne sont jamais montrés aux acheteurs. */
        mountOwner: function (box, opts) {
            var own = el('div', 'lcv-stk-own'); box.appendChild(own);
            own.appendChild(el('div', 'lcv-stk-title', 'Gérer le stock (visible par vous seul)'));
            var summary = el('div', 'lcv-stk-sub', 'Chargement du stock...'); own.appendChild(summary);
            var msg = el('div', 'lcv-stk-msg'); var inputs = {};
            var show = function (x) {
                if (!x || x.quantity_available == null) { summary.textContent = 'Stock indisponible. Reconnectez-vous.'; return; }
                summary.textContent = x.quantity_available + ' au total, ' + x.quantity_reserved + ' réservé' + (x.quantity_reserved > 1 ? 's' : '') + ' par des commandes en cours, ' + x.quantity_remaining + ' disponible' + (x.quantity_remaining > 1 ? 's' : '') + '.';
                if (inputs.quantity_available) inputs.quantity_available.value = x.quantity_available;
                if (inputs.max_per_order) inputs.max_per_order.value = x.max_per_order == null ? '' : x.max_per_order;
            };
            var field = function (label, ph, btn, action, name) {
                var wrap = el('div'); wrap.appendChild(el('label', null, label));
                var f = el('div', 'f'), i = el('input'), b = el('button', null, btn);
                i.type = 'number'; i.min = name === 'max_per_order' ? 1 : 0; i.placeholder = ph; b.type = 'button'; inputs[name] = i;
                b.onclick = function () {
                    var body = { action: action, listing_uuid: opts.uuid }; body[name] = i.value;
                    b.disabled = true; msg.className = 'lcv-stk-msg'; msg.textContent = 'Enregistrement...';
                    S.call(opts.stockUrl, body).then(function (j) {
                        b.disabled = false; msg.className = 'lcv-stk-msg ' + (j.success ? 'ok' : 'err'); msg.textContent = j.message || (j.success ? 'Enregistré.' : 'Échec.');
                        if (j.success) { show(j.data); if (opts.onRestocked) opts.onRestocked(j.data); }
                    }).catch(function () { b.disabled = false; msg.className = 'lcv-stk-msg err'; msg.textContent = 'Connexion impossible.'; });
                };
                f.appendChild(i); f.appendChild(b); wrap.appendChild(f); return wrap;
            };
            own.appendChild(field('Exemplaires en vente au total (les commandes en cours sont comprises)', 'Ex. 20', 'Mettre à jour', 'restock', 'quantity_available'));
            own.appendChild(field('Maximum par commande (laisser vide : pas de limite)', 'Ex. 3', 'Enregistrer', 'set_limits', 'max_per_order'));
            own.appendChild(msg);
            S.call(opts.stockUrl, { action: 'get', listing_uuid: opts.uuid }).then(function (j) { show(j && j.success ? j.data : null); }).catch(function () { show(null); });
        }
    };
    w.LCVStock = S;
})(window, document);
