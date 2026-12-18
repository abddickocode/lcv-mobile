/*====================
 FLOATING ACTION BUTTONS MANAGER - iOS GLASS EFFECT V4
 Effet glass blanc + alignement horizontal
=======================*/

document.addEventListener('DOMContentLoaded', function() {
    // Charger Font Awesome
    function loadFontAwesome() {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';
        link.integrity = 'sha512-iecdLmaskl7CVkqkXNQ/ZH/XLlvWZOJyj7Yy7tcenmpD1ypASozpmT/E0iPtmFIB46ZmdtAc9eNBvH0H/ZpiBw==';
        link.crossOrigin = 'anonymous';
        link.referrerPolicy = 'no-referrer';
        document.head.appendChild(link);
    }

    // Configuration des boutons par page
    const pageConfigs = {
        'home.html': [
            { text: 'Transactions', icon: 'fa-solid fa-exchange-alt', link: 'deals.html' },
            { text: 'Annonce', icon: 'fa-solid fa-plus-circle', link: 'listing.html' },
            { text: 'Paiements', icon: 'fa-solid fa-credit-card', link: 'payment.html' }
        ],
        'profile.html': [
            { text: 'Abonnement', icon: 'fa-solid fa-crown', link: 'subscription.html' },
            { text: 'Annonce', icon: 'fa-solid fa-plus-circle', link: 'listing.html' },
            { text: 'Transactions', icon: 'fa-solid fa-exchange-alt', link: 'deals.html' }
        ],
        'deals.html': [
            { text: 'Accueil', icon: 'fa-solid fa-home', link: 'home.html' },
            { text: 'Annonce', icon: 'fa-solid fa-plus-circle', link: 'listing.html' },
            { text: 'Profil', icon: 'fa-solid fa-user-circle', link: 'profile.html' }
        ],
        'listing.html': [
            { text: 'Mes annonces', icon: 'fa-solid fa-box-open', link: 'my-listings.html' },
            { text: 'Accueil', icon: 'fa-solid fa-home', link: 'home.html' },
            { text: 'Transactions', icon: 'fa-solid fa-exchange-alt', link: 'deals.html' }
        ],
        'payment.html': [
            { text: 'Accueil', icon: 'fa-solid fa-home', link: 'home.html' },
            { text: 'Annonce', icon: 'fa-solid fa-plus-circle', link: 'listing.html' },
            { text: 'Profil', icon: 'fa-solid fa-user-circle', link: 'profile.html' }
        ],
        'subscription.html': [
            { text: 'Profil', icon: 'fa-solid fa-user-circle', link: 'profile.html' },
            { text: 'Annonce', icon: 'fa-solid fa-plus-circle', link: 'listing.html' },
            { text: 'Accueil', icon: 'fa-solid fa-home', link: 'home.html' }
        ]
    };

    // Applications Android et iOS : pas d'achat numerique (regles des stores), on retire ces boutons.
    if ((function () { try { var p = window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform(); return p === 'ios' || p === 'android'; } catch (e) { return false; } })()) {
        Object.keys(pageConfigs).forEach(function (k) {
            pageConfigs[k] = pageConfigs[k].filter(function (b) { return !/^(subscription|boosts|topup)\.html/.test(b.link); });
        });
    }

    // Récupérer le nom de la page actuelle
    function getCurrentPage() {
        const path = window.location.pathname;
        const page = path.substring(path.lastIndexOf('/') + 1);
        return page || 'home.html';
    }

    // Calculer la position optimale en fonction des autres éléments
    function calculateOptimalPosition() {
        const tapToTop = document.querySelector('.tap-to-top-box');
        const bottomMenu = document.querySelector('.bottom-menu');
        
        let baseBottom = 85; // Position par défaut
        
        if (tapToTop && bottomMenu) {
            const tapRect = tapToTop.getBoundingClientRect();
            const menuRect = bottomMenu.getBoundingClientRect();
            const windowHeight = window.innerHeight;
            
            // Calculer les positions réelles
            const tapTop = windowHeight - tapRect.top;
            const menuTop = windowHeight - menuRect.top;
            
            // Positionner entre les deux avec des marges
            const margin = 15; // Marge entre les éléments
            
            if (menuTop > 0) {
                // S'il y a un bottom-menu, positionner au-dessus avec marge
                baseBottom = menuTop + margin;
            }
            
            if (tapTop > 0 && tapTop < baseBottom - margin) {
                // Si tap-to-top est trop proche, ajuster
                baseBottom = Math.max(baseBottom, tapTop + margin * 2);
            }
            
            // Minimum et maximum pour éviter les positions extrêmes
            baseBottom = Math.max(baseBottom, 85);
            baseBottom = Math.min(baseBottom, 120);
            
        } else if (tapToTop) {
            // Seulement tap-to-top présent
            const tapRect = tapToTop.getBoundingClientRect();
            const windowHeight = window.innerHeight;
            const tapTop = windowHeight - tapRect.top;
            baseBottom = Math.max(tapTop + 20, 85);
            
        } else if (bottomMenu) {
            // Seulement bottom-menu présent
            const menuRect = bottomMenu.getBoundingClientRect();
            const windowHeight = window.innerHeight;
            const menuTop = windowHeight - menuRect.top;
            baseBottom = menuTop + 15;
        }
        
        return baseBottom;
    }

    // Injecter les styles CSS avec positionnement dynamique
    function injectStyles() {
        const style = document.createElement('style');
        style.textContent = `
            /* ===== EFFET GLASS BLANC iOS AVEC POSITIONNEMENT HORIZONTAL ===== */
            :root {
                --glass-white: rgba(255, 255, 255, 0.95);
                --glass-white-light: rgba(255, 255, 255, 0.98);
                --glass-white-medium: rgba(255, 255, 255, 0.92);
                --glass-border-white: rgba(255, 255, 255, 0.8);
                --glass-border-heavy: rgba(255, 255, 255, 0.9);
                --glass-shadow: rgba(0, 0, 0, 0.05);
                --glass-highlight: rgba(255, 255, 255, 0.6);
                --glass-blur: blur(20px);
                --theme-color-rgb: var(--theme-color);
                
                /* Variables de positionnement dynamique */
                --floating-toggle-bottom: 85px;
                --floating-container-bottom: 150px;
            }
            
            @supports (backdrop-filter: blur(20px)) {
                :root {
                    --glass-white: rgba(255, 255, 255, 0.85);
                    --glass-border-white: rgba(255, 255, 255, 0.7);
                }
            }

            /* Container principal - Positionné DYNAMIQUEMENT */
            #floating-glass-container {
                position: fixed;
                left: 50%;
                bottom: var(--floating-container-bottom, 150px);
                transform: translateX(-50%);
                z-index: 10002; /* Au-dessus de tap-to-top */
                display: flex;
                flex-direction: row; /* Changé de column à row pour horizontal */
                align-items: center;
                justify-content: center;
                gap: 15px; /* Espacement horizontal entre les boutons */
                transition: all 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55);
                opacity: 0;
                visibility: hidden;
                pointer-events: none;
                will-change: transform, opacity;
                padding: 20px;
                border-radius: 25px;
                background: rgba(255, 255, 255, 0.7);
                backdrop-filter: blur(10px);
                -webkit-backdrop-filter: blur(10px);
                border: 1px solid rgba(255, 255, 255, 0.8);
                box-shadow: 0 15px 35px rgba(0, 0, 0, 0.08);
            }

            #floating-glass-container.show {
                opacity: 1;
                visibility: visible;
                pointer-events: auto;
                transform: translateX(-50%) translateY(0);
            }

            #floating-glass-container.hide {
                opacity: 0;
                visibility: hidden;
                transform: translateX(-50%) translateY(20px);
            }

            /* Boutons glass blanc iOS - Format compact pour alignement horizontal */
            .glass-btn {
                padding: 15px 20px;
                font-size: 15px;
                font-weight: 500;
                min-width: 160px; /* Largeur fixe pour uniformité */
                display: flex;
                flex-direction: column; /* Texte sous l'icône */
                align-items: center;
                justify-content: center;
                color: rgba(var(--theme-color), 1);
                background: var(--glass-white);
                border: 1px solid var(--glass-border-white);
                border-radius: 18px;
                box-shadow: 
                    0 8px 25px var(--glass-shadow),
                    inset 0 1px 0 var(--glass-highlight),
                    0 0 0 0.5px rgba(255, 255, 255, 0.15);
                backdrop-filter: var(--glass-blur);
                -webkit-backdrop-filter: var(--glass-blur);
                transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
                cursor: pointer;
                text-decoration: none;
                position: relative;
                overflow: hidden;
                transform: translateY(15px);
                opacity: 0;
                height: 120px; /* Hauteur fixe pour alignement */
            }

            /* Effet de brillance subtil */
            .glass-btn::before {
                content: '';
                position: absolute;
                top: 0;
                left: -100%;
                width: 100%;
                height: 100%;
                background: linear-gradient(
                    90deg,
                    transparent,
                    rgba(255, 255, 255, 0.4),
                    transparent
                );
                transition: left 0.7s;
                z-index: 1;
            }

            .glass-btn:hover::before {
                left: 100%;
            }

            .glass-btn:hover {
                background: var(--glass-white-light);
                border-color: var(--glass-border-heavy);
                transform: translateY(-3px);
                box-shadow: 
                    0 12px 35px rgba(0, 0, 0, 0.1),
                    inset 0 1px 0 rgba(255, 255, 255, 0.7),
                    0 0 0 0.5px rgba(255, 255, 255, 0.2);
            }

            .glass-btn:active {
                transform: translateY(-1px);
                background: var(--glass-white-medium);
                transition: transform 0.15s;
            }

            .glass-btn i {
                font-size: 28px; /* Plus grand pour visibilité */
                margin-bottom: 10px; /* Espace entre icône et texte */
                color: rgba(var(--theme-color), 0.9);
                filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.1));
                transition: all 0.3s ease;
                z-index: 2;
                position: relative;
            }

            .glass-btn:hover i {
                transform: scale(1.1);
                color: rgba(var(--theme-color), 1);
            }

            .glass-btn .btn-text {
                font-size: 14px;
                font-weight: 600;
                color: rgba(var(--theme-color), 0.95);
                text-shadow: 0 1px 2px rgba(255, 255, 255, 0.8);
                letter-spacing: 0.2px;
                z-index: 2;
                position: relative;
                text-align: center;
                line-height: 1.3;
            }

            /* Bouton active */
            .glass-btn.active {
                background: rgba(var(--theme-color), 0.1);
                border-color: rgba(var(--theme-color), 0.3);
            }

            /* Bouton principal (toggle) - Style iOS Pill Blanc - Positionné DYNAMIQUEMENT */
            .glass-toggle-btn {
                position: fixed;
                left: 50%;
                bottom: var(--floating-toggle-bottom, 85px);
                transform: translateX(-50%);
                z-index: 10003; /* Au-dessus du container */
                width: 180px;
                height: 52px;
                border-radius: 26px;
                background: linear-gradient(135deg, 
                    rgba(255, 255, 255, 0.95),
                    rgba(255, 255, 255, 0.9)
                );
                border: 1px solid rgba(255, 255, 255, 0.9);
                box-shadow: 
                    0 10px 35px rgba(0, 0, 0, 0.1),
                    inset 0 1px 0 rgba(255, 255, 255, 0.7),
                    0 0 0 0.5px rgba(255, 255, 255, 0.25);
                backdrop-filter: blur(25px);
                -webkit-backdrop-filter: blur(25px);
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                transition: all 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
                overflow: hidden;
                will-change: transform, bottom;
            }

            /* Effet de brillance sur le toggle */
            .glass-toggle-btn::before {
                content: '';
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: linear-gradient(
                    135deg,
                    rgba(255, 255, 255, 0.4) 0%,
                    rgba(255, 255, 255, 0.2) 50%,
                    rgba(255, 255, 255, 0.4) 100%
                );
                opacity: 0;
                transition: opacity 0.4s;
                z-index: 1;
            }

            .glass-toggle-btn:hover::before {
                opacity: 1;
            }

            .glass-toggle-btn:hover {
                transform: translateX(-50%) scale(1.05);
                background: linear-gradient(135deg, 
                    rgba(255, 255, 255, 1),
                    rgba(255, 255, 255, 0.95)
                );
                border-color: rgba(255, 255, 255, 1);
                box-shadow: 
                    0 15px 45px rgba(0, 0, 0, 0.15),
                    inset 0 1px 0 rgba(255, 255, 255, 0.8),
                    0 0 0 0.5px rgba(255, 255, 255, 0.3);
            }

            .glass-toggle-btn:active {
                transform: translateX(-50%) scale(0.98);
                transition: transform 0.2s;
                background: linear-gradient(135deg, 
                    rgba(255, 255, 255, 0.9),
                    rgba(255, 255, 255, 0.85)
                );
            }

            .glass-toggle-btn i {
                font-size: 22px;
                color: rgba(var(--theme-color), 1);
                transition: all 0.5s cubic-bezier(0.68, -0.55, 0.265, 1.55);
                filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.15));
                position: relative;
                z-index: 2;
            }

            .glass-toggle-btn.active i {
                transform: rotate(135deg);
                color: rgba(var(--theme-color), 1);
            }

            /* Texte dans le bouton toggle */
            .glass-toggle-btn .toggle-text {
                position: absolute;
                opacity: 0;
                font-size: 15px;
                font-weight: 600;
                color: rgba(var(--theme-color), 1);
                transition: all 0.3s ease;
                right: 25px;
                text-shadow: 0 1px 2px rgba(255, 255, 255, 0.8);
            }

            .glass-toggle-btn.active .toggle-text {
                opacity: 1;
                right: 50px;
            }

            /* Overlay iOS léger */
            .glass-overlay {
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(255, 255, 255, 0.3);
                backdrop-filter: blur(5px);
                -webkit-backdrop-filter: blur(5px);
                z-index: 10001; /* Entre container et toggle */
                opacity: 0;
                visibility: hidden;
                transition: all 0.4s ease;
            }

            .glass-overlay.show {
                opacity: 1;
                visibility: visible;
            }

            /* Z-index fixes pour autres éléments */
            .tap-to-top-box {
                z-index: 10000 !important; /* En dessous du floating menu */
            }

            .bottom-menu {
                z-index: 9999 !important; /* En dessous de tap-to-top */
            }

            /* Distances fixes minimales */
            .glass-toggle-btn {
                margin-bottom: 20px !important;
            }

            #floating-glass-container {
                margin-bottom: 65px !important;
            }

            /* Animations */
            @keyframes glassBtnSlideIn {
                from {
                    opacity: 0;
                    transform: translateY(25px) scale(0.95);
                }
                to {
                    opacity: 1;
                    transform: translateY(0) scale(1);
                }
            }

            @keyframes glassBtnSlideOut {
                from {
                    opacity: 1;
                    transform: translateY(0) scale(1);
                }
                to {
                    opacity: 0;
                    transform: translateY(25px) scale(0.95);
                }
            }

            @keyframes togglePulse {
                0% {
                    box-shadow: 
                        0 10px 35px rgba(0, 0, 0, 0.1),
                        inset 0 1px 0 rgba(255, 255, 255, 0.7),
                        0 0 0 0.5px rgba(255, 255, 255, 0.25);
                }
                50% {
                    box-shadow: 
                        0 10px 35px rgba(0, 0, 0, 0.1),
                        inset 0 1px 0 rgba(255, 255, 255, 0.7),
                        0 0 0 0.5px rgba(255, 255, 255, 0.25),
                        0 0 0 4px rgba(var(--theme-color), 0.08);
                }
                100% {
                    box-shadow: 
                        0 10px 35px rgba(0, 0, 0, 0.1),
                        inset 0 1px 0 rgba(255, 255, 255, 0.7),
                        0 0 0 0.5px rgba(255, 255, 255, 0.25);
                }
            }

            /* Pulse animation */
            .glass-toggle-btn.pulse {
                animation: togglePulse 2s infinite;
            }

            /* Responsive avec distances fixes et ajustement horizontal */
            @media (max-width: 992px) {
                #floating-glass-container {
                    gap: 12px;
                    padding: 15px;
                    border-radius: 22px;
                }
                
                .glass-btn {
                    min-width: 140px;
                    height: 110px;
                    padding: 12px 15px;
                    border-radius: 16px;
                }
                
                .glass-btn i {
                    font-size: 24px;
                    margin-bottom: 8px;
                }
                
                .glass-btn .btn-text {
                    font-size: 13px;
                }
                
                .glass-toggle-btn {
                    width: 160px;
                    height: 48px;
                    border-radius: 24px;
                }
                
                .glass-toggle-btn i {
                    font-size: 20px;
                }
                
                /* Distances fixes pour tablette */
                :root {
                    --floating-toggle-bottom: 90px;
                    --floating-container-bottom: 155px;
                }
            }

            @media (max-width: 768px) {
                #floating-glass-container {
                    gap: 10px;
                    padding: 12px;
                    border-radius: 20px;
                }
                
                .glass-btn {
                    min-width: 120px;
                    height: 100px;
                    padding: 10px 12px;
                    border-radius: 14px;
                }
                
                .glass-btn i {
                    font-size: 22px;
                    margin-bottom: 6px;
                }
                
                .glass-btn .btn-text {
                    font-size: 12px;
                }
                
                .glass-toggle-btn {
                    width: 140px;
                    height: 46px;
                    border-radius: 23px;
                }
                
                .glass-toggle-btn i {
                    font-size: 19px;
                }
                
                /* Distances fixes pour mobile */
                :root {
                    --floating-toggle-bottom: 95px;
                    --floating-container-bottom: 160px;
                }
            }

            @media (max-width: 576px) {
                #floating-glass-container {
                    gap: 8px;
                    padding: 10px;
                    border-radius: 18px;
                }
                
                .glass-btn {
                    min-width: 105px;
                    height: 95px;
                    padding: 8px 10px;
                    border-radius: 12px;
                }
                
                .glass-btn i {
                    font-size: 20px;
                    margin-bottom: 5px;
                }
                
                .glass-btn .btn-text {
                    font-size: 11px;
                }
                
                .glass-toggle-btn {
                    width: 130px;
                    height: 44px;
                    border-radius: 22px;
                }
                
                .glass-toggle-btn i {
                    font-size: 18px;
                }
                
                /* Distances fixes pour petit mobile */
                :root {
                    --floating-toggle-bottom: 100px;
                    --floating-container-bottom: 165px;
                }
            }

            @media (max-width: 480px) {
                #floating-glass-container {
                    gap: 6px;
                    padding: 8px;
                    border-radius: 15px;
                }
                
                .glass-btn {
                    min-width: 90px;
                    height: 85px;
                    padding: 6px 8px;
                    border-radius: 10px;
                }
                
                .glass-btn i {
                    font-size: 18px;
                    margin-bottom: 4px;
                }
                
                .glass-btn .btn-text {
                    font-size: 10px;
                    line-height: 1.2;
                }
                
                .glass-toggle-btn {
                    width: 120px;
                    height: 42px;
                    border-radius: 21px;
                }
                
                .glass-toggle-btn i {
                    font-size: 17px;
                }
            }

            /* Positionnement absolu pour éviter les chevauchements */
            .tap-to-top-box {
                position: fixed !important;
                bottom: 20px !important;
                z-index: 10000 !important;
            }

            .bottom-menu {
                position: fixed !important;
                bottom: 0 !important;
                z-index: 9999 !important;
            }

            /* Garantir l'espacement */
            body {
                padding-bottom: 180px !important;
            }
        `;
        document.head.appendChild(style);
    }

    // Mettre à jour les positions CSS variables
    function updatePositions() {
        const toggleBottom = calculateOptimalPosition();
        const containerBottom = toggleBottom + 65; // 65px au-dessus du toggle
        
        document.documentElement.style.setProperty('--floating-toggle-bottom', `${toggleBottom}px`);
        document.documentElement.style.setProperty('--floating-container-bottom', `${containerBottom}px`);
        
        // Mettre à jour les éléments existants
        const toggle = document.querySelector('.glass-toggle-btn');
        const container = document.getElementById('floating-glass-container');
        
        if (toggle) {
            toggle.style.bottom = `${toggleBottom}px`;
        }
        if (container) {
            container.style.bottom = `${containerBottom}px`;
        }
    }

    // Vérifier si la page est active
    function isActivePage(link) {
        const currentPage = getCurrentPage();
        const targetPage = link.substring(link.lastIndexOf('/') + 1) || link;
        return targetPage === currentPage;
    }

    // Créer un bouton glass
    function createGlassButton(config, index) {
        const button = document.createElement('a');
        button.href = config.link;
        button.className = 'glass-btn';
        if (isActivePage(config.link)) {
            button.classList.add('active');
        }
        button.setAttribute('aria-label', config.text);
        button.style.animationDelay = `${index * 0.1}s`;
        
        button.innerHTML = `
            <i class="${config.icon}"></i>
            <span class="btn-text">${config.text}</span>
        `;
        
        button.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            // Animation de clic
            this.style.transform = 'translateY(-1px) scale(0.98)';
            this.style.background = 'rgba(255, 255, 255, 0.9)';
            
            setTimeout(() => {
                this.style.transform = '';
                this.style.background = '';
            }, 150);
            
            // Fermer et naviguer
            setTimeout(() => {
                toggleGlassMenu(false);
                window.location.href = config.link;
            }, 200);
        });
        
        return button;
    }

    // Créer le bouton toggle
    function createGlassToggle() {
        const toggle = document.createElement('div');
        toggle.className = 'glass-toggle-btn pulse';
        toggle.innerHTML = `
            <i class="fa-solid fa-plus"></i>
            <span class="toggle-text"></span>
        `;
        toggle.setAttribute('aria-label', 'Ouvrir le menu');
        
        toggle.addEventListener('click', function(e) {
            e.stopPropagation();
            const container = document.getElementById('floating-glass-container');
            const isShowing = container.classList.contains('show');
            toggleGlassMenu(!isShowing);
            
            // Arrêter l'animation pulse quand ouvert
            if (isShowing) {
                this.classList.add('pulse');
            } else {
                this.classList.remove('pulse');
            }
        });
        
        return toggle;
    }

    // Créer l'overlay
    function createGlassOverlay() {
        const overlay = document.createElement('div');
        overlay.className = 'glass-overlay';
        
        overlay.addEventListener('click', function() {
            toggleGlassMenu(false);
        });
        
        return overlay;
    }

    // Basculer le menu glass
    function toggleGlassMenu(show) {
        const container = document.getElementById('floating-glass-container');
        const toggle = document.querySelector('.glass-toggle-btn');
        const overlay = document.querySelector('.glass-overlay');
        const buttons = document.querySelectorAll('.glass-btn');
        
        if (show) {
            container.classList.remove('hide');
            container.classList.add('show');
            toggle.classList.add('active');
            overlay.classList.add('show');
            
            // Animation des boutons en cascade
            buttons.forEach((btn, index) => {
                btn.style.animation = `glassBtnSlideIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards`;
                btn.style.animationDelay = `${index * 0.07}s`; // Délai plus court pour horizontal
            });
        } else {
            container.classList.remove('show');
            container.classList.add('hide');
            toggle.classList.remove('active');
            overlay.classList.remove('show');
            
            // Animation de sortie
            buttons.forEach((btn, index) => {
                btn.style.animation = `glassBtnSlideOut 0.4s ease forwards`;
                btn.style.animationDelay = `${index * 0.05}s`; // Délai plus court pour horizontal
            });
        }
    }

    // Initialiser la navigation glass
    function initGlassNavigation() {
        const currentPage = getCurrentPage();
        const config = pageConfigs[currentPage] || pageConfigs['home.html'];
        
        // Nettoyer les anciens éléments
        const oldElements = document.querySelectorAll(
            '#floating-glass-container, .glass-toggle-btn, .glass-overlay'
        );
        oldElements.forEach(el => el.remove());
        
        // Charger Font Awesome
        loadFontAwesome();
        
        // Injecter les styles
        injectStyles();
        
        // Calculer et mettre à jour les positions
        updatePositions();
        
        // Créer le container
        const container = document.createElement('div');
        container.id = 'floating-glass-container';
        container.className = 'hide';
        
        // Ajouter les boutons dans l'ordre horizontal
        config.forEach((btnConfig, index) => {
            const button = createGlassButton(btnConfig, index);
            container.appendChild(button);
        });
        
        document.body.appendChild(container);
        
        // Créer et ajouter le toggle
        const toggleBtn = createGlassToggle();
        document.body.appendChild(toggleBtn);
        
        // Créer et ajouter l'overlay
        const overlay = createGlassOverlay();
        document.body.appendChild(overlay);
        
        // Initialisation
        setTimeout(() => {
            container.style.display = 'flex';
            // Réappliquer les positions après création
            updatePositions();
        }, 100);
        
        // Ajouter l'animation pulse au bouton après un délai
        setTimeout(() => {
            toggleBtn.classList.remove('pulse');
            setTimeout(() => {
                toggleBtn.classList.add('pulse');
            }, 1000);
        }, 2000);
    }

    // Initialiser au chargement
    setTimeout(initGlassNavigation, 500);
    
    // Mettre à jour les positions lors du redimensionnement
    window.addEventListener('resize', function() {
        setTimeout(updatePositions, 100);
    });
    
    // Mettre à jour les positions lors du scroll
    let scrollTimer;
    window.addEventListener('scroll', function() {
        // Fermer le menu si ouvert
        const container = document.getElementById('floating-glass-container');
        if (container && container.classList.contains('show')) {
            clearTimeout(scrollTimer);
            scrollTimer = setTimeout(() => {
                toggleGlassMenu(false);
            }, 150);
        }
        
        // Mettre à jour les positions après scroll
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(updatePositions, 50);
    });
    
    // Gérer les changements d'URL (SPA)
    if (typeof history !== 'undefined') {
        const originalPushState = history.pushState;
        history.pushState = function() {
            originalPushState.apply(this, arguments);
            setTimeout(initGlassNavigation, 100);
        };
        
        window.addEventListener('popstate', function() {
            setTimeout(initGlassNavigation, 100);
        });
    }
    
    // Fermer avec la touche Échap
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            toggleGlassMenu(false);
        }
    });
    
    // Réanimer le pulse périodiquement
    setInterval(() => {
        const toggle = document.querySelector('.glass-toggle-btn');
        if (toggle && !toggle.classList.contains('active')) {
            toggle.classList.remove('pulse');
            setTimeout(() => {
                toggle.classList.add('pulse');
            }, 100);
        }
    }, 10000);
    
    // Observer les changements dans le DOM pour détecter l'apparition/disparition des éléments
    const observer = new MutationObserver(function(mutations) {
        mutations.forEach(function(mutation) {
            if (mutation.addedNodes.length || mutation.removedNodes.length) {
                setTimeout(updatePositions, 100);
            }
        });
    });
    
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
});