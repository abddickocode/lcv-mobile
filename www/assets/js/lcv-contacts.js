/* lcv-contacts.js - coordonnées de la plateforme et de JAGO définies dans l'administration (Configuration > Contacts et JAGO).
 * Remplace les anciennes adresses et numéros écrits dans les pages, et affiche les boutons WhatsApp quand un numéro est configuré.
 * Repli : si l'API ne répond pas, les valeurs écrites dans la page restent affichées. */
(function () {
  'use strict';
  if (window.LcvContacts) return;
  var API = 'https://api.lecoinventes.com/platform_contacts.php', KEY = 'lcv_contacts_v1', TTL = 10 * 60 * 1000;
  var OLD_MAIL = { 'support@lecoinventes.com': 'support_email', 'dpo@lecoinventes.com': 'dpo_email', 'commercial@lecoinventes.com': 'commercial_email', 'partenariats@lecoinventes.com': 'partnerships_email' };
  var OLD_TEL_HREF = /^tel:\+?22371007159$/, OLD_TEL_TXT = '71 00 71 59';
  var data = null;

  function cached() { try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && o.c ? o : null; } catch (e) { return null; } }
  function save(c) { try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), c: c })); } catch (e) {} }

  function replaceText(root, pairs) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, todo = [];
    while ((n = w.nextNode())) {
      var p = n.parentNode && n.parentNode.nodeName;
      if (p === 'SCRIPT' || p === 'STYLE' || p === 'TEXTAREA' || p === 'NOSCRIPT') continue;
      for (var i = 0; i < pairs.length; i++) if (n.nodeValue.indexOf(pairs[i][0]) !== -1) { todo.push(n); break; }
    }
    todo.forEach(function (t) { var v = t.nodeValue; pairs.forEach(function (pr) { v = v.split(pr[0]).join(pr[1]); }); t.nodeValue = v; });
  }

  function apply(c) {
    if (!c || !document.body) return;
    data = c;
    var pairs = [];
    Object.keys(OLD_MAIL).forEach(function (old) { var nv = c[OLD_MAIL[old]]; if (nv && nv !== old) pairs.push([old, nv]); });
    if (c.jago_phone_display && c.jago_phone_display !== OLD_TEL_TXT) pairs.push([OLD_TEL_TXT, c.jago_phone_display]);
    var links = document.querySelectorAll('a[href^="mailto:"], a[href^="tel:"]');
    Array.prototype.forEach.call(links, function (a) {
      var h = a.getAttribute('href') || '';
      if (h.indexOf('mailto:') === 0) {
        var addr = h.slice(7).split('?')[0].toLowerCase(), key = OLD_MAIL[addr];
        if (key && c[key]) a.setAttribute('href', 'mailto:' + c[key] + (h.indexOf('?') > -1 ? h.slice(h.indexOf('?')) : ''));
      } else if (OLD_TEL_HREF.test(h) && c.jago_phone_e164) {
        a.setAttribute('href', 'tel:' + c.jago_phone_e164);
      }
    });
    if (pairs.length) replaceText(document.body, pairs);
    // éléments explicites : data-lcv-whatsapp="platform|jago", data-lcv-phone="platform|jago", data-lcv-email="platform|jago"
    Array.prototype.forEach.call(document.querySelectorAll('[data-lcv-whatsapp]'), function (el) {
      var jago = el.getAttribute('data-lcv-whatsapp') === 'jago', url = jago ? c.jago_whatsapp_url : c.whatsapp_url, disp = jago ? c.jago_whatsapp_display : c.whatsapp_display;
      var a = el.tagName === 'A' ? el : el.querySelector('a');
      if (url) { if (a) { a.setAttribute('href', url); a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); } var s = el.querySelector('[data-lcv-fill]'); if (s) s.textContent = disp; el.hidden = false; el.style.display = ''; }
      else { el.hidden = true; el.style.display = 'none'; }
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-lcv-phone]'), function (el) {
      var jago = el.getAttribute('data-lcv-phone') === 'jago', e164 = jago ? c.jago_phone_e164 : c.phone_e164, disp = jago ? c.jago_phone_display : c.phone_display;
      var a = el.tagName === 'A' ? el : el.querySelector('a');
      if (e164) { if (a) a.setAttribute('href', 'tel:' + e164); var s = el.querySelector('[data-lcv-fill]'); if (s) s.textContent = disp; el.hidden = false; el.style.display = ''; }
      else { el.hidden = true; el.style.display = 'none'; }
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-lcv-email]'), function (el) {
      var jago = el.getAttribute('data-lcv-email') === 'jago', mail = jago ? c.jago_email : c.support_email;
      var a = el.tagName === 'A' ? el : el.querySelector('a');
      if (mail) { if (a) a.setAttribute('href', 'mailto:' + mail); var s = el.querySelector('[data-lcv-fill]'); if (s) s.textContent = mail; el.hidden = false; el.style.display = ''; }
      else { el.hidden = true; el.style.display = 'none'; }
    });
    try { document.dispatchEvent(new CustomEvent('lcv:contacts', { detail: c })); } catch (e) {}
  }

  function fetchFresh() {
    return fetch(API, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.success && j.contacts) { save(j.contacts); apply(j.contacts); return j.contacts; } return null;
    }).catch(function () { return null; });
  }
  function start() {
    var c = cached();
    if (c) apply(c.c);
    fetchFresh();
  }
  window.LcvContacts = { get: function () { return data || (cached() || {}).c || null; }, refresh: fetchFresh };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
