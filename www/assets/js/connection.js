// Gestion du bandeau de connexion permanent (sans vérification internet)
class PermanentLoginPrompt {
    constructor() {
        this.prompt = null;
        this.stylesAdded = false;
        this.CONFIG = {
            AUTH_STORAGE_KEY: 'lecoinventes_auth_v2'
        };
        
        window.loginPromptManager = this;
        this.init();
    }

    init() {
        this.createLocalIcons();

        if (!this.isUserLoggedIn()) {
            this.createPrompt();
        } else {
            this.removePromptIfExists();
        }

        this.injectStyles();
        this.setupEventListeners();
        this.adjustBodyMargin();
    }

    createLocalIcons() {
        const iconStyles = `
            .local-icon {
                display: inline-flex;
                align-items: center;
                justify-content: center;
            }
            
            .local-icon svg {
                width: 14px;
                height: 14px;
                fill: currentColor;
            }
        `;
        
        const styleElement = document.createElement('style');
        styleElement.textContent = iconStyles;
        document.head.appendChild(styleElement);
    }

    getIconHTML(iconName) {
        const icons = {
            'exclamation': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>`,
            'sign-in': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M10.09 15.59L11.5 17l5-5-5-5-1.41 1.41L12.67 11H3v2h9.67l-2.58 2.59zM19 3H5c-1.11 0-2 .9-2 2v4h2V5h14v14H5v-4H3v4c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"/></svg>`,
            'times': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>`
        };
        
        return `<span class="local-icon">${icons[iconName] || ''}</span>`;
    }

    checkAuthentication() {
        try {
            const authData = JSON.parse(localStorage.getItem(this.CONFIG.AUTH_STORAGE_KEY));
            return !!(authData && authData.auth && authData.auth.token);
        } catch (error) {
            return false;
        }
    }

    isUserLoggedIn() {
        const isLoggedIn = this.checkAuthentication();
        if (isLoggedIn) {
            document.body.classList.add('user-logged-in');
        } else {
            document.body.classList.remove('user-logged-in');
        }
        return isLoggedIn;
    }

    createPrompt() {
        this.removePromptIfExists();
        
        const promptHTML = `
            <div class="login-prompt-header coupon-banner" id="loginPrompt">
                <div class="coupon-banner-content">
                    <div class="coupon-banner-badge">
                        Le Coin Ventes
                    </div>
                    <div class="coupon-banner-info">
                        <div class="banner-icon">
                            ${this.getIconHTML('exclamation')}
                        </div>
                        <div class="banner-text">
                            <h6>Connectez-vous à votre compte</h6>
                            <p>Personnalisez votre expérience</p>
                        </div>
                    </div>
                    <div class="coupon-banner-actions">
                        <a href="login.html" class="btn login-btn">
                            ${this.getIconHTML('sign-in')}
                        </a>
                        <button class="btn close-btn" onclick="closeLoginPrompt()">
                            ${this.getIconHTML('times')}
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        const header = document.querySelector('header');
        if (header) {
            header.insertAdjacentHTML('afterend', promptHTML);
        } else {
            document.body.insertAdjacentHTML('afterbegin', promptHTML);
        }
        
        this.prompt = document.getElementById('loginPrompt');
        this.adjustBodyMargin();
    }

    injectStyles() {
        if (this.stylesAdded) return;
        
        const styles = `
            /* Bandeaux compact */
            .coupon-banner {
                position: fixed;
                left: 0;
                right: 0;
                z-index: 1000;
                background: white;
                border-bottom: 1px solid #e9ecef;
                box-shadow: 0 2px 8px rgba(0,0,0,0.08);
                height: 50px;
                display: flex;
                align-items: center;
            }
            
            .login-prompt-header.coupon-banner {
                top: 0;
                background: #e3f2fd;
                border-bottom-color: #bbdefb;
            }
            
            .coupon-banner-content {
                display: flex;
                align-items: center;
                padding: 0 15px;
                gap: 12px;
                width: 100%;
            }
            
            .coupon-banner-badge {
                background: #2196F3;
                color: white;
                padding: 4px 8px;
                border-radius: 4px;
                font-size: 11px;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                flex-shrink: 0;
            }
            
            .coupon-banner-info {
                display: flex;
                align-items: center;
                gap: 10px;
                flex: 1;
                min-width: 0;
            }
            
            .banner-icon {
                flex-shrink: 0;
                color: #2196F3;
            }
            
            .banner-text {
                flex: 1;
                min-width: 0;
            }
            
            .banner-text h6 {
                color: #1565c0;
                font-weight: 600;
                margin: 0 0 2px 0;
                font-size: 13px;
                line-height: 1.2;
            }
            
            .banner-text p {
                color: #6c757d;
                font-size: 11px;
                margin: 0;
                line-height: 1.2;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            
            .coupon-banner-actions {
                display: flex;
                gap: 8px;
                flex-shrink: 0;
            }
            
            .btn {
                padding: 6px 12px;
                border-radius: 6px;
                border: 1px solid;
                font-size: 12px;
                font-weight: 600;
                display: flex;
                align-items: center;
                justify-content: center;
                text-decoration: none;
                transition: all 0.2s;
                cursor: pointer;
            }
            
            .login-btn {
                background: #2196F3;
                border-color: #2196F3;
                color: white;
                min-width: 32px;
                min-height: 32px;
            }
            
            .login-btn:hover {
                background: #0b7dda;
            }
            
            .close-btn {
                background: transparent;
                border-color: #adb5bd;
                color: #6c757d;
                min-width: 32px;
                min-height: 32px;
            }
            
            .close-btn:hover {
                background: #f8f9fa;
            }
            
            /* Animation */
            @keyframes slideDown {
                from {
                    transform: translateY(-100%);
                    opacity: 0;
                }
                to {
                    transform: translateY(0);
                    opacity: 1;
                }
            }
            
            .coupon-banner {
                animation: slideDown 0.3s ease;
            }
            
            /* Ajustements body */
            body {
                transition: margin-top 0.2s;
            }
            
            body.has-login-prompt {
                margin-top: 50px;
            }
            
            /* Responsive */
            @media (max-width: 768px) {
                .coupon-banner {
                    height: 45px;
                }
                
                .coupon-banner-content {
                    padding: 0 12px;
                    gap: 8px;
                }
                
                .coupon-banner-badge {
                    padding: 3px 6px;
                    font-size: 10px;
                }
                
                .banner-text h6 {
                    font-size: 12px;
                }
                
                .banner-text p {
                    font-size: 10px;
                }
                
                .btn {
                    padding: 5px 10px;
                    font-size: 11px;
                    min-width: 28px;
                    min-height: 28px;
                }
                
                body.has-login-prompt {
                    margin-top: 45px;
                }
            }
            
            @media (max-width: 576px) {
                .coupon-banner {
                    height: 40px;
                }
                
                .coupon-banner-content {
                    padding: 0 10px;
                    gap: 6px;
                }
                
                .banner-text h6 {
                    font-size: 11px;
                }
                
                .banner-text p {
                    display: none;
                }
                
                .coupon-banner-badge {
                    display: none;
                }
                
                .btn {
                    padding: 4px 8px;
                    min-width: 26px;
                    min-height: 26px;
                }
                
                .local-icon svg {
                    width: 12px;
                    height: 12px;
                }
                
                body.has-login-prompt {
                    margin-top: 40px;
                }
            }
            
            @media (max-width: 360px) {
                .coupon-banner {
                    height: 36px;
                }
                
                .coupon-banner-content {
                    padding: 0 8px;
                }
                
                .banner-text h6 {
                    font-size: 10px;
                }
                
                .btn {
                    padding: 3px 6px;
                    min-width: 24px;
                    min-height: 24px;
                }
                
                .local-icon svg {
                    width: 10px;
                    height: 10px;
                }
                
                body.has-login-prompt {
                    margin-top: 36px;
                }
            }
        `;
        
        const styleElement = document.createElement('style');
        styleElement.textContent = styles;
        document.head.appendChild(styleElement);
        
        this.stylesAdded = true;
    }

    setupEventListeners() {
        document.addEventListener('userLoggedIn', () => {
            this.hidePermanent();
            document.body.classList.add('user-logged-in');
            this.adjustBodyMargin();
        });

        document.addEventListener('userLoggedOut', () => {
            document.body.classList.remove('user-logged-in');
            this.adjustBodyMargin();
            if (!this.isUserLoggedIn()) {
                this.createPrompt();
                this.adjustBodyMargin();
            }
        });
    }

    adjustBodyMargin() {
        document.body.classList.remove('has-login-prompt');
        
        const hasLoginPrompt = !!this.prompt;
        const isLoggedIn = document.body.classList.contains('user-logged-in');
        
        if (hasLoginPrompt && !isLoggedIn) {
            document.body.classList.add('has-login-prompt');
        }
    }

    hidePermanent() {
        if (this.prompt) {
            this.prompt.remove();
            this.prompt = null;
            this.adjustBodyMargin();
        }
    }

    closePrompt() {
        if (this.prompt) {
            this.prompt.remove();
            this.prompt = null;
            this.adjustBodyMargin();
        }
    }

    removePromptIfExists() {
        const existingPrompt = document.getElementById('loginPrompt');
        if (existingPrompt) {
            existingPrompt.remove();
        }
        this.prompt = null;
    }
}

// Fonction pour fermer le bandeau
function closeLoginPrompt() {
    if (window.loginPromptManager) {
        window.loginPromptManager.closePrompt();
    }
}

// Fonction pour vérifier l'état de connexion de l'utilisateur
function checkUserLoginStatus() {
    const CONFIG = {
        AUTH_STORAGE_KEY: 'lecoinventes_auth_v2'
    };
    
    try {
        const authData = JSON.parse(localStorage.getItem(CONFIG.AUTH_STORAGE_KEY));
        return !!(authData && authData.auth && authData.auth.token);
    } catch (error) {
        return false;
    }
}

// Initialisation quand la page est chargée
document.addEventListener('DOMContentLoaded', () => {
    const isLoggedIn = checkUserLoginStatus();
    if (isLoggedIn) {
        document.body.classList.add('user-logged-in');
    }
    
    new PermanentLoginPrompt();
});

// Exporter pour utilisation dans d'autres fichiers
window.PermanentLoginPrompt = PermanentLoginPrompt;
window.checkUserLoginStatus = checkUserLoginStatus;
window.closeLoginPrompt = closeLoginPrompt;