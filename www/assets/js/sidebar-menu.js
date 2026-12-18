/*=====================
    Menu lateral (sidebar) commun a toutes les pages mobile
    - charge Bootstrap si la page ne l'a pas (necessaire pour ouvrir le menu)
    - affiche le profil (photo, nom) et le bouton connexion/deconnexion
    - la photo est lue depuis l'API (profile.php) puis mise en cache : la session locale
      ne la contient pas toujours (connexion faite sur un autre appareil, photo changee ailleurs)
==========================*/
(function () {
    'use strict';
    var AUTH_KEY = 'lecoinventes_auth_v2';
    var CACHE_KEY = 'lcv_sidebar_profile';
    var CACHE_TTL = 10 * 60 * 1000;
    var API_URL = 'https://api.lecoinventes.com/profile.php';
    var IMAGE_BASE = 'https://api.lecoinventes.com/images/';

    function esc(value) {
        var div = document.createElement('div');
        div.textContent = value == null ? '' : String(value);
        return div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function readAuth() {
        try {
            var data = JSON.parse(localStorage.getItem(AUTH_KEY));
            if (data && data.auth && data.auth.token) return data;
        } catch (e) { /* session absente ou illisible */ }
        return null;
    }

    function readCache(uuid) {
        try {
            var cached = JSON.parse(localStorage.getItem(CACHE_KEY));
            if (cached && cached.uuid === uuid && cached.user) return cached;
        } catch (e) { /* ignore */ }
        return null;
    }

    function writeCache(uuid, user) {
        try { localStorage.setItem(CACHE_KEY, JSON.stringify({ uuid: uuid, at: Date.now(), user: user })); } catch (e) { /* ignore */ }
    }

    function pictureUrl(value) {
        if (!value) return '';
        var url = String(value);
        if (/^(https?:|data:|\/\/|\/)/i.test(url)) return url;
        return IMAGE_BASE + url;
    }

    function initials(user) {
        var a = user.first_name ? user.first_name.trim().charAt(0).toUpperCase() : '';
        var b = user.last_name ? user.last_name.trim().charAt(0).toUpperCase() : '';
        var text = a + b;
        if (text) return text;
        return ((user.username || user.email || '').trim().charAt(0) || 'U').toUpperCase();
    }

    function displayName(user) {
        var full = ((user.first_name || '') + ' ' + (user.last_name || '')).trim();
        return full || user.email || user.phone_number || 'Utilisateur';
    }

    function injectStyle() {
        if (document.getElementById('sidebar-profile-style')) return;
        var style = document.createElement('style');
        style.id = 'sidebar-profile-style';
        style.textContent =
            '#profileSection .avatar-fallback{background:rgb(0,49,83);color:#fff;letter-spacing:.3px}' +
            '#profileSection .profile-avatar{border:1px solid rgba(0,0,0,.08)}' +
            '#profileSection .profile-avatar img{width:100%;height:100%;object-fit:cover;display:block}';
        document.head.appendChild(style);
    }

    var lastProfileHtml = '';

    function memberHtml(user) {
        var name = displayName(user);
        var letters = esc(initials(user));
        var url = pictureUrl(user.profile_picture_url);
        var avatar = url
            ? '<img class="img-fluid profile-pic" src="' + esc(url) + '" alt="" data-letters="' + letters + '" ' +
              'onerror="this.parentNode.innerHTML=\'<div class=&quot;avatar-fallback&quot;>\'+this.getAttribute(\'data-letters\')+\'</div>\'">'
            : '<div class="avatar-fallback">' + letters + '</div>';
        return '<a href="account.html" class="profile-part">' +
            '<div class="profile-avatar">' + avatar + '</div>' +
            '<div><h3>' + esc(name) + '</h3><span>Voir le profil</span></div></a>';
    }

    function paintProfile(html) {
        var profile = document.getElementById('profileSection');
        if (!profile) return;
        lastProfileHtml = html;
        profile.innerHTML = html;
    }

    function paintBottom(loggedIn) {
        var bottom = document.getElementById('bottomSection');
        if (!bottom) return;
        bottom.innerHTML = loggedIn
            ? '<a href="logout.html" class="pages"><i class="iconsax sidebar-icon" data-icon="logout-2"></i><h3>Déconnexion</h3></a>'
            : '<a href="login.html" class="pages"><i class="iconsax sidebar-icon" data-icon="login-2"></i><h3>Connexion</h3></a>';
    }

    function renderGuest() {
        paintProfile(
            '<a href="login.html" class="profile-part">' +
            '<div class="profile-avatar"><div class="avatar-fallback">' +
            '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/></svg>' +
            '</div></div><div><h3>Invité</h3><span>Connectez-vous</span></div></a>');
        paintBottom(false);
    }

    function renderMember(auth) {
        var base = auth.user || {};
        var uuid = base.uuid || '';
        var cached = readCache(uuid);
        paintProfile(memberHtml(Object.assign({}, base, cached ? cached.user : {})));
        paintBottom(true);

        if (cached && Date.now() - cached.at < CACHE_TTL) return;
        if (typeof fetch !== 'function') return;

        fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + auth.auth.token },
            body: JSON.stringify({ action: 'get_profile' })
        })
            .then(function (response) { return response.ok ? response.json() : null; })
            .then(function (data) {
                if (!data || !data.success || !data.data || typeof data.data !== 'object' || Array.isArray(data.data)) return;
                var fresh = {};
                ['first_name', 'last_name', 'username', 'email', 'phone_number', 'profile_picture_url'].forEach(function (key) {
                    if (key in data.data) fresh[key] = data.data[key];
                });
                writeCache(uuid, fresh);
                paintProfile(memberHtml(Object.assign({}, base, fresh)));
            })
            .catch(function () { /* l'affichage local reste en place */ });
    }

    function render() {
        if (!document.getElementById('profileSection')) return;
        injectStyle();
        var auth = readAuth();
        if (auth) renderMember(auth); else renderGuest();
    }

    function ensureBootstrap() {
        if (window.bootstrap && window.bootstrap.Offcanvas) return;
        var script = document.createElement('script');
        script.src = 'assets/js/bootstrap.bundle.min.js';
        document.head.appendChild(script);
    }

    // Guide interactif (visite guidee) : module commun, charge une seule fois par page
    function ensureGuide() {
        if (window.LCVGuide || document.querySelector('script[src*="guide.js"]')) return;
        var script = document.createElement('script');
        script.src = 'assets/js/guide.js';
        script.async = true;
        document.head.appendChild(script);
    }

    function start() {
        ensureBootstrap();
        ensureGuide();
        render();
        // si un script de la page vide ou remplace la zone, on remet notre rendu en place
        setTimeout(function () {
            var profile = document.getElementById('profileSection');
            if (profile && lastProfileHtml && profile.innerHTML !== lastProfileHtml) profile.innerHTML = lastProfileHtml;
        }, 1500);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();

/* Dock : abonnement et SIRA ouverts en feuille basse (voir lcv-dock.js) */
(function () {
    if (window.LcvDock || document.getElementById("lcv-dock-js")) return;
    var s = document.createElement("script");
    s.id = "lcv-dock-js";
    s.src = "assets/js/lcv-dock.js";
    (document.body || document.documentElement).appendChild(s);
})();
