// ============================================================================
// GESTION DE LA CONNEXION INTERNET - VERSION DISCRÈTE
// ============================================================================

// Création des éléments HTML
function createInternetElements() {
    // Créer le toast de notification
    const notificationToast = document.createElement('div');
    notificationToast.id = 'net-notification-toast';
    notificationToast.className = 'net-notification-toast net-hidden';
    notificationToast.innerHTML = `
        <div class="net-toast-icon">
            <i class="fas fa-wifi"></i>
        </div>
        <div class="net-toast-content">
            <h4 class="net-toast-title">Connexion rétablie</h4>
            <p class="net-toast-message">Vous êtes de nouveau connecté à Internet</p>
        </div>
        <button class="net-toast-close" aria-label="Fermer">
            <i class="fas fa-times"></i>
        </button>
        <div class="net-toast-progress"></div>
    `;
    
    // Créer l'indicateur de statut compact
    const statusIndicator = document.createElement('div');
    statusIndicator.id = 'net-status-indicator';
    statusIndicator.className = 'net-status-indicator net-online net-hidden';
    statusIndicator.innerHTML = `
        <i class="fas fa-wifi"></i>
        <span class="net-status-text">Connecté</span>
        <div class="net-status-dot"></div>
    `;
    
    // Créer le badge mode hors ligne
    const offlineBadge = document.createElement('div');
    offlineBadge.id = 'net-offline-badge';
    offlineBadge.className = 'net-offline-badge net-hidden';
    offlineBadge.innerHTML = `
        <div class="net-offline-content">
            <i class="fas fa-wifi-slash"></i>
            <div class="net-offline-text">
                <strong>Mode hors ligne</strong>
                <span>Fonctions désactivées</span>
            </div>
            <button class="net-offline-retry" title="Réessayer">
                <i class="fas fa-redo"></i>
            </button>
        </div>
    `;
    
    // Ajouter tous les éléments au body
    document.body.appendChild(notificationToast);
    document.body.appendChild(offlineBadge);
    
    // Ajouter les styles
    addInternetStyles();
}

// Ajouter les styles CSS
function addInternetStyles() {
    const style = document.createElement('style');
    style.id = 'net-styles';
    style.textContent = `
        /* ===== TOAST DE NOTIFICATION ===== */
        .net-notification-toast {
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 10001;
            background: white;
            border-radius: 12px;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
            display: flex;
            align-items: center;
            padding: 16px;
            min-width: 320px;
            max-width: 400px;
            border-left: 4px solid #10b981;
            transform: translateX(120%);
            transition: transform 0.3s cubic-bezier(0.68, -0.55, 0.265, 1.55);
            overflow: hidden;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        
        .net-notification-toast.show {
            transform: translateX(0);
        }
        
        .net-notification-toast.net-hidden {
            display: none;
        }
        
        .net-notification-toast.offline {
            border-left-color: #ef4444;
            animation: net-shake 0.5s ease;
        }
        
        .net-notification-toast.online {
            border-left-color: #10b981;
        }
        
        .net-notification-toast.slow {
            border-left-color: #f59e0b;
        }
        
        .net-toast-icon {
            width: 40px;
            height: 40px;
            border-radius: 10px;
            background: linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(5, 150, 105, 0.1));
            display: flex;
            align-items: center;
            justify-content: center;
            margin-right: 16px;
            flex-shrink: 0;
        }
        
        .net-toast-icon i {
            font-size: 1.25rem;
            color: #10b981;
        }
        
        .net-notification-toast.offline .net-toast-icon {
            background: linear-gradient(135deg, rgba(239, 68, 68, 0.1), rgba(220, 38, 38, 0.1));
        }
        
        .net-notification-toast.offline .net-toast-icon i {
            color: #ef4444;
        }
        
        .net-notification-toast.slow .net-toast-icon {
            background: linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(217, 119, 6, 0.1));
        }
        
        .net-notification-toast.slow .net-toast-icon i {
            color: #f59e0b;
        }
        
        .net-toast-content {
            flex: 1;
            min-width: 0;
        }
        
        .net-toast-title {
            font-size: 0.9375rem;
            font-weight: 600;
            color: #1f2937;
            margin: 0 0 4px 0;
            line-height: 1.4;
        }
        
        .net-toast-message {
            font-size: 0.8125rem;
            color: #6b7280;
            margin: 0;
            line-height: 1.4;
        }
        
        .net-toast-close {
            background: transparent;
            border: none;
            color: #9ca3af;
            cursor: pointer;
            padding: 8px;
            margin-left: 12px;
            border-radius: 6px;
            transition: all 0.2s ease;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            width: 32px;
            height: 32px;
        }
        
        .net-toast-close:hover {
            color: #4b5563;
            background: #f3f4f6;
        }
        
        .net-toast-progress {
            position: absolute;
            bottom: 0;
            left: 0;
            height: 3px;
            background: linear-gradient(to right, #10b981, #059669);
            width: 100%;
            transform-origin: left;
            animation: net-progress 5s linear forwards;
        }
        
        .net-notification-toast.offline .net-toast-progress {
            background: linear-gradient(to right, #ef4444, #dc2626);
        }
        
        /* ===== INDICATEUR DE STATUT COMPACT ===== */
        .net-status-indicator {
            position: fixed;
            top: 5px;
            left: 60px;
            z-index: 10000;
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 12px;
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            border-radius: 12px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
            border: 1px solid #e5e7eb;
            transform: translateY(-100px);
            transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-size: 0.8125rem;
        }
        
        .net-status-indicator.show {
            transform: translateY(0);
        }
        
        .net-status-indicator.net-hidden {
            display: none;
        }
        
        .net-status-indicator.net-online {
            border-color: rgba(16, 185, 129, 0.3);
        }
        
        .net-status-indicator.net-offline {
            border-color: rgba(239, 68, 68, 0.3);
            animation: net-pulse 2s infinite;
        }
        
        .net-status-indicator.net-slow {
            border-color: rgba(245, 158, 11, 0.3);
        }
        
        .net-status-indicator i {
            font-size: 0.875rem;
            width: 16px;
            text-align: center;
        }
        
        .net-status-indicator.net-online i {
            color: #10b981;
        }
        
        .net-status-indicator.net-offline i {
            color: #ef4444;
        }
        
        .net-status-indicator.net-slow i {
            color: #f59e0b;
        }
        
        .net-status-text {
            color: #374151;
            font-weight: 500;
            white-space: nowrap;
        }
        
        .net-status-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            animation: net-pulse-dot 2s infinite;
        }
        
        .net-status-indicator.net-online .net-status-dot {
            background: #10b981;
        }
        
        .net-status-indicator.net-offline .net-status-dot {
            background: #ef4444;
        }
        
        .net-status-indicator.net-slow .net-status-dot {
            background: #f59e0b;
        }
        
        /* ===== BADGE MODE HORS LIGNE DISCORT ===== */
        .net-offline-badge {
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 9999;
            transform: translateY(100px);
            transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        
        .net-offline-badge.show {
            transform: translateY(0);
        }
        
        .net-offline-badge.net-hidden {
            display: none;
        }
        
        .net-offline-content {
            background: #1f2937;
            border-radius: 12px;
            padding: 12px 16px;
            display: flex;
            align-items: center;
            gap: 12px;
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
            border: 1px solid #374151;
            min-width: 280px;
        }
        
        .net-offline-content i {
            color: #ef4444;
            font-size: 1.125rem;
            flex-shrink: 0;
        }
        
        .net-offline-text {
            flex: 1;
            color: white;
            line-height: 1.4;
        }
        
        .net-offline-text strong {
            display: block;
            font-size: 0.875rem;
            font-weight: 600;
        }
        
        .net-offline-text span {
            display: block;
            font-size: 0.75rem;
            color: #9ca3af;
        }
        
        .net-offline-retry {
            background: rgba(239, 68, 68, 0.2);
            border: none;
            color: #fca5a5;
            width: 32px;
            height: 32px;
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.2s ease;
            flex-shrink: 0;
        }
        
        .net-offline-retry:hover {
            background: rgba(239, 68, 68, 0.3);
            color: #f87171;
            transform: rotate(180deg);
        }
        
        /* ===== DÉSACTIVATION PHP DISCORTE ===== */
        .net-php-disabled {
            position: relative;
            opacity: 0.7;
            cursor: not-allowed !important;
            pointer-events: none !important;
        }
        
        .net-php-disabled::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(107, 114, 128, 0.1);
            border-radius: inherit;
            z-index: 1;
        }
        
        /* Indicateur sur les boutons */
        .net-php-disabled-button::after {
            content: '\\f05e';
            font-family: 'Font Awesome 6 Free';
            font-weight: 900;
            position: absolute;
            top: 2px;
            right: 2px;
            color: #ef4444;
            font-size: 0.75rem;
            background: white;
            width: 16px;
            height: 16px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 1px solid #ef4444;
            z-index: 2;
        }
        
        /* Indicateur sur les formulaires */
        .net-php-disabled-form {
            border-color: #e5e7eb !important;
        }
        
        .net-php-disabled-form::before {
            content: 'Mode hors ligne';
            position: absolute;
            top: -24px;
            left: 0;
            background: #ef4444;
            color: white;
            font-size: 0.625rem;
            padding: 2px 8px;
            border-radius: 4px;
            z-index: 10;
            white-space: nowrap;
        }
        
        /* ===== ANIMATIONS ===== */
        @keyframes net-progress {
            from { transform: scaleX(1); }
            to { transform: scaleX(0); }
        }
        
        @keyframes net-shake {
            0%, 100% { transform: translateX(0); }
            25% { transform: translateX(-5px); }
            75% { transform: translateX(5px); }
        }
        
        @keyframes net-pulse {
            0%, 100% { 
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
            }
            50% { 
                box-shadow: 0 4px 20px rgba(239, 68, 68, 0.15);
            }
        }
        
        @keyframes net-pulse-dot {
            0%, 100% { 
                opacity: 1;
                transform: scale(1);
            }
            50% { 
                opacity: 0.5;
                transform: scale(0.8);
            }
        }
        
        @keyframes net-slide-up {
            from {
                opacity: 0;
                transform: translateY(20px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
        
        /* ===== RESPONSIVE ===== */
        @media (max-width: 768px) {
            .net-notification-toast {
                top: 10px;
                right: 10px;
                left: 10px;
                max-width: none;
                min-width: 0;
            }
            
            .net-status-indicator {
                top: 10px;
                left: 10px;
                font-size: 0.75rem;
                padding: 6px 10px;
            }
            
            .net-offline-badge {
                bottom: 10px;
                right: 10px;
                left: 10px;
            }
            
            .net-offline-content {
                min-width: 0;
            }
        }
        
        @media (max-width: 480px) {
            .net-status-text {
                display: none;
            }
            
            .net-offline-text span {
                display: none;
            }
        }
        
        /* Réduction des animations pour accessibilité */
        @media (prefers-reduced-motion: reduce) {
            .net-notification-toast,
            .net-status-indicator,
            .net-offline-badge {
                transition: none;
            }
            
            .net-toast-progress,
            .net-status-dot {
                animation: none;
            }
        }
    `;
    
    document.head.appendChild(style);
}

// ============================================================================
// GESTIONNAIRE DE CONNEXION INTERNET
// ============================================================================

const InternetManager = {
    // Configuration
    CONFIG: {
        CHECK_INTERVAL: 15000, // Vérifier toutes les 15 secondes
        RETRY_INTERVAL: 10000,  // Réessayer toutes les 10 secondes
        MAX_RETRIES: 3,        // Maximum 3 tentatives
        CONNECTION_TIMEOUT: 5000, // Timeout de 5 secondes
        TOAST_DURATION: 5000,  // Toast visible pendant 5 secondes
        API_ENDPOINTS: [
            'https://www.google.com/favicon.ico?cache=' + Date.now(),
            'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
        ],
        OFFLINE_THRESHOLD: 2,
        SLOW_CONNECTION_THRESHOLD: 2000 // 2 secondes
    },
    
    // État
    state: {
        isOnline: true,
        isSlow: false,
        retryCount: 0,
        checkInterval: null,
        failedChecks: 0,
        lastCheckTime: null,
        connectionSpeed: null,
        phpDisabled: false,
        eventListeners: [],
        phpElements: [],
        toastTimeout: null,
        statusTimeout: null
    },
    
    // Initialisation
    init() {
        try {
            // Créer les éléments HTML
            createInternetElements();
            
            // Détecter les éléments sensibles PHP
            this.detectPhpElements();
            
            // Configurer les écouteurs d'événements
            this.bindEvents();
            
            // Démarrer la surveillance
            this.startMonitoring();
            
            // Vérification initiale
            this.checkConnection().then(isOnline => {
                if (!isOnline) {
                    this.handleOffline();
                }
            });
            
            void ('[InternetManager] Initialisé avec succès');
            
            // Notifier les autres scripts
            this.dispatchEvent('ready', { timestamp: Date.now() });
            
        } catch (error) {
            void ('[InternetManager] Erreur d\'initialisation:', error);
        }
    },
    
    // Détecter les éléments PHP
    detectPhpElements() {
        // Forms avec action PHP
        const forms = Array.from(document.querySelectorAll('form')).filter(form => {
            const action = form.getAttribute('action') || '';
            return action.includes('.php') || 
                   action.includes('/api/') || 
                   action.includes('lecoinventes.com') ||
                   action.includes('submit.php');
        });
        
        // Links avec href PHP/API
        const links = Array.from(document.querySelectorAll('a[href*=".php"], a[href*="/api/"]'));
        
        // Buttons avec data-action PHP ou onclick
        const buttons = Array.from(document.querySelectorAll('button, input[type="submit"]')).filter(btn => {
            const action = btn.getAttribute('data-action') || btn.getAttribute('onclick') || '';
            return action.includes('.php') || action.includes('/api/');
        });
        
        // Combiner tous les éléments
        this.state.phpElements = [...forms, ...links, ...buttons];
        
        void (`[InternetManager] ${this.state.phpElements.length} éléments PHP détectés`);
    },
    
    // Configurer les écouteurs d'événements
    bindEvents() {
        // Événements natifs
        window.addEventListener('online', () => this.handleOnline());
        window.addEventListener('offline', () => this.handleOffline());
        
        // Bouton de fermeture du toast
        const toastClose = document.querySelector('.net-toast-close');
        if (toastClose) {
            toastClose.addEventListener('click', () => this.hideToast());
        }
        
        // Bouton de réessai
        const retryBtn = document.querySelector('.net-offline-retry');
        if (retryBtn) {
            retryBtn.addEventListener('click', () => this.retryConnection());
        }
        
        // Clic sur l'indicateur de statut
        const statusIndicator = document.getElementById('net-status-indicator');
        if (statusIndicator) {
            statusIndicator.addEventListener('click', () => this.showStatusDetails());
        }
    },
    
    // Démarrer la surveillance
    startMonitoring() {
        this.state.checkInterval = setInterval(() => {
            this.checkConnection();
        }, this.CONFIG.CHECK_INTERVAL);
    },
    
    // Vérifier la connexion
    async checkConnection() {
        try {
            // Vérifier l'état natif
            if (!navigator.onLine) {
                this.state.failedChecks++;
                if (this.state.failedChecks >= this.CONFIG.OFFLINE_THRESHOLD && this.state.isOnline) {
                    this.state.isOnline = false;
                    this.handleOffline();
                }
                return false;
            }
            
            // Tester les endpoints
            const startTime = Date.now();
            const promises = this.CONFIG.API_ENDPOINTS.map(endpoint => 
                this.testEndpoint(endpoint)
            );
            
            const results = await Promise.allSettled(promises);
            const successfulChecks = results.filter(r => r.status === 'fulfilled' && r.value).length;
            
            // Calculer la vitesse
            const speeds = results
                .filter(r => r.status === 'fulfilled' && r.value && r.value.speed)
                .map(r => r.value.speed);
            
            this.state.connectionSpeed = speeds.length > 0 
                ? Math.round(speeds.reduce((a, b) => a + b) / speeds.length) 
                : Date.now() - startTime;
            
            // Mettre à jour le compteur d'échecs
            if (successfulChecks > 0) {
                this.state.failedChecks = Math.max(0, this.state.failedChecks - 1);
            } else {
                this.state.failedChecks++;
            }
            
            // Déterminer l'état
            const wasOnline = this.state.isOnline;
            this.state.isOnline = successfulChecks > 0 && this.state.failedChecks < this.CONFIG.OFFLINE_THRESHOLD;
            this.state.isSlow = this.state.connectionSpeed > this.CONFIG.SLOW_CONNECTION_THRESHOLD;
            
            // Mettre à jour l'interface si changement
            if (wasOnline !== this.state.isOnline) {
                if (this.state.isOnline) {
                    this.handleOnline();
                } else {
                    this.handleOffline();
                }
            } else if (wasOnline && this.state.isOnline && this.state.isSlow) {
                // Connexion lente
                this.showSlowConnectionToast();
            }
            
            // Mettre à jour le statut
            this.updateStatusIndicator();
            
            this.state.lastCheckTime = Date.now();
            return this.state.isOnline;
            
        } catch (error) {
            void ('[InternetManager] Erreur lors de la vérification:', error);
            this.state.failedChecks++;
            return false;
        }
    },
    
    // Tester un endpoint
    async testEndpoint(url) {
        return new Promise((resolve) => {
            const startTime = Date.now();
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), this.CONFIG.CONNECTION_TIMEOUT);
            
            fetch(url, { 
                method: 'HEAD',
                mode: 'no-cors',
                signal: controller.signal,
                cache: 'no-store'
            })
            .then(() => {
                clearTimeout(timeout);
                const speed = Date.now() - startTime;
                resolve({ success: true, speed });
            })
            .catch(() => {
                clearTimeout(timeout);
                resolve({ success: false, speed: null });
            });
        });
    },
    
    // Gérer le passage en ligne
    handleOnline() {
        void ('[InternetManager] Connexion rétablie');
        
        this.state.isOnline = true;
        this.state.failedChecks = 0;
        this.state.retryCount = 0;
        this.state.phpDisabled = false;
        
        // Réactiver les fonctionnalités PHP
        this.enablePhpFeatures();
        
        // Mettre à jour l'interface
        this.updateStatusIndicator();
        this.showToast('Connexion rétablie', 'Vous êtes de nouveau connecté à Internet', 'online');
        this.hideOfflineBadge();
        
        // Notifier
        this.dispatchEvent('connectionRestored', {
            speed: this.state.connectionSpeed,
            timestamp: Date.now()
        });
    },
    
    // Gérer le passage hors ligne
    handleOffline() {
        void ('[InternetManager] Connexion perdue');
        
        this.state.isOnline = false;
        this.state.phpDisabled = true;
        
        // Désactiver les fonctionnalités PHP
        this.disablePhpFeatures();
        
        // Mettre à jour l'interface
        this.updateStatusIndicator();
        this.showToast('Connexion perdue', 'Fonctions désactivées temporairement', 'offline');
        this.showOfflineBadge();
        
        // Démarrer les tentatives de reconnexion
        this.startReconnectionAttempts();
        
        // Notifier
        this.dispatchEvent('connectionLost', {
            retryCount: this.state.retryCount,
            timestamp: Date.now()
        });
    },
    
    // Désactiver les fonctionnalités PHP (discrètement)
    disablePhpFeatures() {
        void ('[InternetManager] Désactivation discrète des fonctionnalités');
        
        // Forms
        this.state.phpElements.forEach(element => {
            if (element.tagName === 'FORM') {
                element.classList.add('net-php-disabled', 'net-php-disabled-form');
                
                // Ajouter un petit indicateur
                const indicator = document.createElement('span');
                indicator.className = 'net-form-indicator';
                indicator.textContent = 'Hors ligne';
                indicator.style.cssText = `
                    position: absolute;
                    top: -20px;
                    right: 0;
                    font-size: 0.7rem;
                    background: #ef4444;
                    color: white;
                    padding: 2px 6px;
                    border-radius: 4px;
                    z-index: 100;
                `;
                element.style.position = 'relative';
                element.appendChild(indicator);
            } else if (element.tagName === 'BUTTON' || element.type === 'submit') {
                element.classList.add('net-php-disabled', 'net-php-disabled-button');
                element.disabled = true;
                element.style.position = 'relative';
            } else if (element.tagName === 'A') {
                element.classList.add('net-php-disabled');
                const originalHref = element.getAttribute('href');
                element.setAttribute('data-original-href', originalHref);
                element.setAttribute('href', 'javascript:void(0)');
                element.title = 'Lien temporairement indisponible (hors ligne)';
            }
        });
        
        this.dispatchEvent('phpDisabled', { timestamp: Date.now() });
    },
    
    // Réactiver les fonctionnalités PHP
    enablePhpFeatures() {
        void ('[InternetManager] Réactivation des fonctionnalités');
        
        // Retirer les classes de désactivation
        document.querySelectorAll('.net-php-disabled').forEach(element => {
            element.classList.remove('net-php-disabled', 'net-php-disabled-form', 'net-php-disabled-button');
            
            if (element.tagName === 'BUTTON' || element.type === 'submit') {
                element.disabled = false;
            } else if (element.tagName === 'A') {
                const originalHref = element.getAttribute('data-original-href');
                if (originalHref) {
                    element.setAttribute('href', originalHref);
                    element.removeAttribute('data-original-href');
                    element.removeAttribute('title');
                }
            }
        });
        
        // Supprimer les indicateurs
        document.querySelectorAll('.net-form-indicator').forEach(indicator => {
            indicator.remove();
        });
        
        this.dispatchEvent('phpEnabled', { timestamp: Date.now() });
    },
    
    // Tentatives de reconnexion discrètes
    startReconnectionAttempts() {
        this.state.retryCount = 0;
        this.attemptReconnection();
    },
    
    async attemptReconnection() {
        if (this.state.retryCount >= this.CONFIG.MAX_RETRIES) {
            void ('[InternetManager] Arrêt des tentatives de reconnexion');
            this.updateOfflineBadgeText('Connexion perdue');
            return;
        }
        
        this.state.retryCount++;
        
        this.updateOfflineBadgeText(`Tentative ${this.state.retryCount}/${this.CONFIG.MAX_RETRIES}`);
        
        try {
            const isOnline = await this.checkConnection();
            
            if (isOnline) {
                return; // Géré par handleOnline()
            }
            
            // Continuer les tentatives après un délai
            setTimeout(() => {
                this.attemptReconnection();
            }, this.CONFIG.RETRY_INTERVAL);
            
        } catch (error) {
            void ('[InternetManager] Erreur lors de la tentative:', error);
            
            setTimeout(() => {
                this.attemptReconnection();
            }, this.CONFIG.RETRY_INTERVAL);
        }
    },
    
    // Afficher un toast
    showToast(title, message, type = 'info') {
        const toast = document.getElementById('net-notification-toast');
        if (!toast) return;
        
        // Mettre à jour le contenu
        const titleEl = toast.querySelector('.net-toast-title');
        const messageEl = toast.querySelector('.net-toast-message');
        const icon = toast.querySelector('.net-toast-icon i');
        
        if (titleEl) titleEl.textContent = title;
        if (messageEl) messageEl.textContent = message;
        
        // Mettre à jour le type
        toast.className = `net-notification-toast ${type} show`;
        
        // Mettre à jour l'icône
        if (icon) {
            icon.className = {
                'online': 'fas fa-wifi',
                'offline': 'fas fa-wifi-slash',
                'slow': 'fas fa-tachometer-alt',
                'info': 'fas fa-info-circle'
            }[type] || 'fas fa-info-circle';
        }
        
        // Réinitialiser l'animation de la barre de progression
        const progress = toast.querySelector('.net-toast-progress');
        if (progress) {
            progress.style.animation = 'none';
            setTimeout(() => {
                progress.style.animation = `net-progress ${this.CONFIG.TOAST_DURATION}ms linear forwards`;
            }, 10);
        }
        
        // Masquer automatiquement après la durée configurée
        clearTimeout(this.state.toastTimeout);
        this.state.toastTimeout = setTimeout(() => {
            this.hideToast();
        }, this.CONFIG.TOAST_DURATION);
    },
    
    // Masquer le toast
    hideToast() {
        const toast = document.getElementById('net-notification-toast');
        if (toast) {
            toast.classList.remove('show');
            setTimeout(() => {
                toast.className = 'net-notification-toast net-hidden';
            }, 300);
        }
    },
    
    // Mettre à jour l'indicateur de statut
    updateStatusIndicator() {
        const indicator = document.getElementById('net-status-indicator');
        if (!indicator) return;
        
        const icon = indicator.querySelector('i');
        const text = indicator.querySelector('.net-status-text');
        const dot = indicator.querySelector('.net-status-dot');
        
        // Déterminer la classe
        indicator.className = 'net-status-indicator';
        
        if (!this.state.isOnline) {
            indicator.classList.add('net-offline');
            if (icon) icon.className = 'fas fa-wifi-slash';
            if (text) text.textContent = 'Hors ligne';
        } else if (this.state.isSlow) {
            indicator.classList.add('net-slow');
            if (icon) icon.className = 'fas fa-tachometer-alt';
            if (text) text.textContent = `Lent (${this.state.connectionSpeed}ms)`;
        } else {
            indicator.classList.add('net-online');
            if (icon) icon.className = 'fas fa-wifi';
            if (text) text.textContent = `Connecté (${this.state.connectionSpeed}ms)`;
        }
        
        // Afficher temporairement
        indicator.classList.add('show');
        
        // Masquer après 10 secondes si en ligne et pas lent
        clearTimeout(this.state.statusTimeout);
        if (this.state.isOnline && !this.state.isSlow) {
            this.state.statusTimeout = setTimeout(() => {
                indicator.classList.remove('show');
            }, 10000);
        }
    },
    
    // Afficher le badge hors ligne
    showOfflineBadge() {
        const badge = document.getElementById('net-offline-badge');
        if (badge) {
            badge.classList.remove('net-hidden');
            badge.classList.add('show');
        }
    },
    
    // Masquer le badge hors ligne
    hideOfflineBadge() {
        const badge = document.getElementById('net-offline-badge');
        if (badge) {
            badge.classList.remove('show');
            setTimeout(() => {
                badge.classList.add('net-hidden');
            }, 300);
        }
    },
    
    // Mettre à jour le texte du badge
    updateOfflineBadgeText(message) {
        const badge = document.getElementById('net-offline-badge');
        if (!badge) return;
        
        const textSpan = badge.querySelector('.net-offline-text span');
        if (textSpan) {
            textSpan.textContent = message;
        }
    },
    
    // Afficher une notification de connexion lente
    showSlowConnectionToast() {
        this.showToast(
            'Connexion lente',
            `Le réseau semble lent (${this.state.connectionSpeed}ms). Certaines fonctionnalités peuvent être ralenties.`,
            'slow'
        );
    },
    
    // Afficher les détails du statut (au clic sur l'indicateur)
    showStatusDetails() {
        const details = {
            'État': this.state.isOnline ? 'Connecté' : 'Hors ligne',
            'Vitesse': this.state.connectionSpeed ? `${this.state.connectionSpeed}ms` : 'Non disponible',
            'Fonctionnalités': this.state.phpDisabled ? 'Désactivé' : 'Actif',
            'Dernière vérification': this.state.lastCheckTime ? 
                new Date(this.state.lastCheckTime).toLocaleTimeString() : 'Jamais',
            'Tentatives de reconnexion': `${this.state.retryCount}/${this.CONFIG.MAX_RETRIES}`
        };
        
        alert(`Statut de connexion :\n\n${Object.entries(details)
            .map(([key, value]) => `${key}: ${value}`)
            .join('\n')}`);
    },
    
    // Réessayer la connexion
    retryConnection() {
        this.state.retryCount = 0;
        this.showToast('Reconnexion', 'Tentative de reconnexion en cours...', 'info');
        this.attemptReconnection();
    },
    
    // Gestion des événements personnalisés
    on(event, callback) {
        this.state.eventListeners.push({ event, callback });
    },
    
    off(event, callback) {
        this.state.eventListeners = this.state.eventListeners.filter(
            listener => !(listener.event === event && listener.callback === callback)
        );
    },
    
    dispatchEvent(event, data) {
        // Appeler les écouteurs
        this.state.eventListeners
            .filter(listener => listener.event === event)
            .forEach(listener => {
                try {
                    listener.callback(data);
                } catch (error) {
                    void (`[InternetManager] Erreur dans l'écouteur ${event}:`, error);
                }
            });
        
        // Dispatcher un événement DOM
        const customEvent = new CustomEvent(`net:${event}`, { detail: data });
        window.dispatchEvent(customEvent);
    },
    
    // API publique
    getStatus() {
        return {
            isOnline: this.state.isOnline,
            isSlow: this.state.isSlow,
            speed: this.state.connectionSpeed,
            phpDisabled: this.state.phpDisabled,
            retryCount: this.state.retryCount,
            lastCheck: this.state.lastCheckTime
        };
    },
    
    isConnected() {
        return this.state.isOnline;
    },
    
    isPhpEnabled() {
        return !this.state.phpDisabled;
    },
    
    forceCheck() {
        return this.checkConnection();
    },
    
    // Nettoyage
    destroy() {
        if (this.state.checkInterval) {
            clearInterval(this.state.checkInterval);
        }
        
        clearTimeout(this.state.toastTimeout);
        clearTimeout(this.state.statusTimeout);
        
        // Supprimer les éléments
        ['net-notification-toast', 'net-status-indicator', 'net-offline-badge', 'net-styles']
            .forEach(id => {
                const element = document.getElementById(id);
                if (element) element.remove();
            });
        
        // Supprimer les écouteurs
        window.removeEventListener('online', () => this.handleOnline());
        window.removeEventListener('offline', () => this.handleOffline());
        this.state.eventListeners = [];
        
        void ('[InternetManager] Détruit');
    }
};

// ============================================================================
// INITIALISATION AUTOMATIQUE
// ============================================================================

// Attendre que le DOM soit chargé
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => InternetManager.init());
} else {
    InternetManager.init();
}

// ============================================================================
// API GLOBALE
// ============================================================================

// Exposer globalement
window.NetManager = InternetManager;

// Fonction helper pour vérifier la connexion
window.checkInternet = () => InternetManager.forceCheck();

// Intercepter les clics sur les liens PHP hors ligne
document.addEventListener('click', (e) => {
    const link = e.target.closest('a.net-php-disabled');
    if (link && !InternetManager.isConnected()) {
        e.preventDefault();
        e.stopPropagation();
        InternetManager.showToast(
            'Action indisponible',
            'Cette fonctionnalité nécessite une connexion Internet',
            'offline'
        );
    }
}, true);

// Intercepter les soumissions de formulaire hors ligne
document.addEventListener('submit', (e) => {
    const form = e.target;
    if (form.classList.contains('net-php-disabled') && !InternetManager.isConnected()) {
        e.preventDefault();
        e.stopPropagation();
        InternetManager.showToast(
            'Formulaire désactivé',
            'La soumission est temporairement indisponible hors ligne',
            'offline'
        );
    }
}, true);

// ============================================================================
// INTÉGRATION AVEC VOTRE APPLICATION
// ============================================================================

void (`
╔═══════════════════════════════════════════════════════════╗
║   GESTIONNAIRE DE CONNEXION - VERSION DISCRÈTE            ║
║                                                           ║
║  -  Notifications toast discrètes                         ║
║  -  Indicateur compact en coin supérieur gauche           ║
║  -  Badge discret en coin inférieur droit                 ║
║  -  Désactivation PHP intelligente                        ║
║  -  API simple : NetManager.getStatus()                   ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
`);

// Exemple d'utilisation :
/*
// Vérifier l'état actuel
if (NetManager.isConnected()) {
    // Faire des appels API
}

// Écouter les changements
NetManager.on('connectionLost', () => {
    void ('Mode hors ligne activé');
    // Afficher une interface adaptée
});

// Vérifier manuellement
NetManager.forceCheck().then(isOnline => {
    void ('Connexion:', isOnline ? 'OK' : 'KO');
});
*/