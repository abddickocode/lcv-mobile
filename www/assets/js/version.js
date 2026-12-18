const API_URL = 'https://api.lecoinventes.com/version.php';
const APP_VERSION = '1.0.0';
const APP_PLATFORM = 'web';
const UPDATE_URL = 'https://lecoinventes.com/update.php';
const LOGO_URL = 'assets/images/logo-t.png';

class VersionChecker {
    constructor() {
        this.currentVersion = APP_VERSION;
        this.platform = APP_PLATFORM;
        this.deviceId = this.getDeviceId();
    }

    getDeviceId() {
        let id = localStorage.getItem('device_id');
        if (!id) {
            id = 'dev_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('device_id', id);
        }
        return id;
    }

    async checkVersionMatch() {
        try {
            const response = await fetch(`${API_URL}?action=check_version_match`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    js_version: this.currentVersion,
                    platform: this.platform
                })
            });

            const data = await response.json();
            
            if (data.success && !data.versions_match) {
                this.showMismatchModal(data);
                return false;
            }
            
            return true;
        } catch (error) {
            return true;
        }
    }

    async checkUpdate() {
        try {
            const response = await fetch(`${API_URL}?action=check_version`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    version: this.currentVersion,
                    platform: this.platform,
                    device_id: this.deviceId
                })
            });

            const data = await response.json();
            
            if (data.success && data.update_available) {
                if (data.force_update || !data.min_version_ok) {
                    this.showForceUpdateModal(data);
                } else {
                    this.showUpdateAvailableModal(data);
                }
            }
        } catch (error) {}
    }

    addStyles() {
        if (document.getElementById('versionCheckerStyles')) return;
        var style = document.createElement('style');
        style.id = 'versionCheckerStyles';
        style.textContent = `
            .vc-overlay {
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(var(--theme-color, 21, 63, 61), 0.4);
                z-index: 99999;
                display: flex;
                align-items: center;
                justify-content: center;
                font-family: Poppins, sans-serif;
                padding: 20px;
                animation: vcFadeIn 0.25s ease;
                backdrop-filter: blur(2px);
                -webkit-backdrop-filter: blur(2px);
            }
            .vc-modal {
                background: white;
                border-radius: 12px;
                padding: 28px 24px 24px;
                max-width: 380px;
                width: 100%;
                box-shadow: 0 20px 60px rgba(var(--theme-color, 21, 63, 61), 0.15);
                animation: vcSlideUp 0.3s ease;
                text-align: center;
            }
            .vc-modal-logo {
                width: 48px;
                height: 48px;
                margin: 0 auto 16px;
                border-radius: 10px;
            }
            .vc-modal-title {
                color: rgb(var(--title-color, 32, 35, 38));
                margin: 0 0 6px 0;
                font-size: 17px;
                font-weight: 600;
            }
            .vc-modal-desc {
                color: rgb(var(--content-color, 153, 153, 153));
                margin: 0 0 20px 0;
                font-size: 13px;
                line-height: 1.5;
            }
            .vc-btn-update {
                display: block;
                background: linear-gradient(73.08deg, rgb(var(--theme-color, 21, 63, 61)) 15.14%, rgb(var(--secondary-color, 124, 185, 232)) 92.25%);
                color: white;
                padding: 11px 20px;
                border-radius: 8px;
                font-size: 14px;
                font-weight: 500;
                text-decoration: none;
                text-align: center;
                transition: opacity 0.2s;
                margin-bottom: 10px;
            }
            .vc-btn-update:hover {
                opacity: 0.9;
            }
            .vc-btn-refresh {
                display: block;
                width: 100%;
                background: white;
                color: rgb(var(--secondary-color, 43, 127, 124));
                border: 1px solid rgba(var(--secondary-color, 43, 127, 124), 0.3);
                padding: 9px 20px;
                border-radius: 8px;
                font-size: 13px;
                cursor: pointer;
                margin-bottom: 8px;
                font-family: Poppins, sans-serif;
                transition: background 0.2s;
            }
            .vc-btn-refresh:hover {
                background: rgba(var(--secondary-color, 43, 127, 124), 0.05);
            }
            .vc-btn-close {
                display: block;
                width: 100%;
                background: none;
                color: rgb(var(--content-color, 148, 163, 184));
                border: none;
                padding: 6px;
                border-radius: 8px;
                font-size: 12px;
                cursor: pointer;
                font-family: Poppins, sans-serif;
                transition: color 0.2s;
            }
            .vc-btn-close:hover {
                color: rgb(var(--title-color, 100, 116, 139));
            }
            .vc-badge {
                display: inline-block;
                background: rgba(var(--secondary-color, 43, 127, 124), 0.08);
                color: rgb(var(--secondary-color, 43, 127, 124));
                padding: 4px 12px;
                border-radius: 20px;
                font-size: 12px;
                font-weight: 500;
                margin-bottom: 14px;
            }
            .vc-toast {
                position: fixed;
                bottom: 20px;
                right: 20px;
                background: white;
                border-radius: 10px;
                padding: 16px 20px;
                box-shadow: 0 8px 32px rgba(var(--theme-color, 21, 63, 61), 0.08);
                z-index: 99998;
                max-width: 320px;
                width: calc(100% - 40px);
                font-family: Poppins, sans-serif;
                border: 1px solid rgba(var(--secondary-color, 43, 127, 124), 0.1);
                animation: vcSlideInRight 0.3s ease;
            }
            .vc-toast-logo {
                width: 32px;
                height: 32px;
                border-radius: 7px;
                float: left;
                margin-right: 12px;
            }
            .vc-toast-title {
                font-weight: 600;
                color: rgb(var(--title-color, 21, 63, 61));
                font-size: 13px;
                margin: 0 0 2px 0;
            }
            .vc-toast-version {
                font-size: 12px;
                color: rgb(var(--content-color, 100, 116, 139));
                margin: 0 0 10px 0;
            }
            .vc-toast-btn {
                background: linear-gradient(73.08deg, rgb(var(--theme-color, 21, 63, 61)) 15.14%, rgb(var(--secondary-color, 124, 185, 232)) 92.25%);
                color: white;
                padding: 7px 16px;
                border-radius: 6px;
                font-size: 12px;
                font-weight: 500;
                text-decoration: none;
                display: inline-block;
                transition: opacity 0.2s;
            }
            .vc-toast-btn:hover {
                opacity: 0.9;
            }
            .vc-toast-close {
                background: none;
                color: rgb(var(--content-color, 148, 163, 184));
                border: none;
                padding: 7px 12px;
                border-radius: 6px;
                font-size: 12px;
                cursor: pointer;
                font-family: Poppins, sans-serif;
                margin-left: 6px;
                transition: color 0.2s;
            }
            .vc-toast-close:hover {
                color: rgb(var(--title-color, 100, 116, 139));
            }
            @keyframes vcFadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
            }
            @keyframes vcSlideUp {
                from { opacity: 0; transform: translateY(10px); }
                to { opacity: 1; transform: translateY(0); }
            }
            @keyframes vcSlideInRight {
                from { opacity: 0; transform: translateX(20px); }
                to { opacity: 1; transform: translateX(0); }
            }
        `;
        document.head.appendChild(style);
    }

    showMismatchModal(data) {
        if (document.getElementById('versionMismatchModal')) return;

        this.addStyles();

        var overlay = document.createElement('div');
        overlay.id = 'versionMismatchModal';
        overlay.className = 'vc-overlay';
        overlay.innerHTML = `
            <div class="vc-modal">
                <img src="${LOGO_URL}" alt="Logo" class="vc-modal-logo" onerror="this.style.display='none'">
                <h3 class="vc-modal-title">Mise à jour disponible</h3>
                <div class="vc-badge">Nouvelle version</div>
                <p class="vc-modal-desc">
                    Une nouvelle version de l'application est disponible. Mettez à jour pour profiter des dernières améliorations.
                </p>
                <a href="${UPDATE_URL}" class="vc-btn-update">Mettre à jour</a>
                <button class="vc-btn-refresh" onclick="location.reload(true)">Actualiser la page</button>
                <button class="vc-btn-close" onclick="document.getElementById('versionMismatchModal').remove();document.body.style.overflow='';">Fermer</button>
            </div>
        `;
        
        document.body.appendChild(overlay);
        document.body.style.overflow = 'hidden';
    }

    showForceUpdateModal(data) {
        if (document.getElementById('forceUpdateModal')) return;

        this.addStyles();

        var overlay = document.createElement('div');
        overlay.id = 'forceUpdateModal';
        overlay.className = 'vc-overlay';
        overlay.innerHTML = `
            <div class="vc-modal">
                <img src="${LOGO_URL}" alt="Logo" class="vc-modal-logo" onerror="this.style.display='none'">
                <h3 class="vc-modal-title">Mise à jour obligatoire</h3>
                <div class="vc-badge">Version ${data.latest_version}</div>
                <p class="vc-modal-desc">
                    Cette mise à jour est nécessaire pour continuer à utiliser l'application. Veuillez mettre à jour dès maintenant.
                </p>
                ${data.release_notes ? `<p style="font-size:12px;color:rgb(var(--content-color, 148, 163, 184));margin:0 0 16px 0;text-align:left;line-height:1.5;">${data.release_notes}</p>` : ''}
                <a href="${UPDATE_URL}" class="vc-btn-update">Mettre à jour maintenant</a>
            </div>
        `;
        
        document.body.appendChild(overlay);
        document.body.style.overflow = 'hidden';
    }

    showUpdateAvailableModal(data) {
        if (document.getElementById('updateAvailableModal')) return;

        this.addStyles();

        var modal = document.createElement('div');
        modal.id = 'updateAvailableModal';
        modal.className = 'vc-toast';
        modal.innerHTML = `
            <img src="${LOGO_URL}" alt="Logo" class="vc-toast-logo" onerror="this.style.display='none'">
            <p class="vc-toast-title">Nouvelle version disponible</p>
            <p class="vc-toast-version">Version ${data.latest_version}</p>
            <div style="clear:both;"></div>
            <a href="${UPDATE_URL}" class="vc-toast-btn">Mettre à jour</a>
            <button class="vc-toast-close" onclick="document.getElementById('updateAvailableModal').remove();">Fermer</button>
        `;
        
        document.body.appendChild(modal);
        
        setTimeout(function() {
            var el = document.getElementById('updateAvailableModal');
            if (el) el.remove();
        }, 30000);
    }

    start() {
        var self = this;
        
        this.checkVersionMatch().then(function(match) {
            if (match) {
                self.checkUpdate();
            }
        });

        setInterval(function() {
            self.checkVersionMatch().then(function(match) {
                if (match) self.checkUpdate();
            });
        }, 30 * 60 * 1000);

        document.addEventListener('visibilitychange', function() {
            if (!document.hidden) {
                self.checkVersionMatch().then(function(match) {
                    if (match) self.checkUpdate();
                });
            }
        });
    }
}

var versionChecker = new VersionChecker();
window.versionChecker = versionChecker;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() { versionChecker.start(); });
} else {
    versionChecker.start();
}