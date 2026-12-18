// ====================
// Notification Center
// ====================

// Configuration
const NOTIFICATION_CONFIG = {
    API_URL: 'https://api.lecoinventes.com/notification.php',
    AUTH_STORAGE_KEY: 'lecoinventes_auth_v2',
    POLL_INTERVAL: 30000,
    NOTIFICATION_PAGE: 'notification.html',
    MAX_NOTIFICATIONS: 1,
    AUTO_HIDE_DELAY: {
        LOW: 5000,
        MEDIUM: 7000,
        HIGH: 10000
    },
    // Stockage des notifications déjà affichées
    DISPLAYED_NOTIFICATIONS_KEY: 'notifications_displayed_v1'
};

// Mapping des types de notifications vers les icônes SVG
const NOTIFICATION_ICONS = {
    'NEW_MESSAGE': 'message',
    'TRANSACTION_UPDATE': 'up',
    'PAYMENT_FAILURE': 'error',
    'OFF_PLATFORM_PAYMENT': 'up',
    'LISTING_STATUS_UPDATE': 'up',
    'ACCOUNT_SECURITY': 'warning',
    'REFERRAL': 'up',
    'CERTIFICATION': 'success',
    'DISPUTE': 'warning',
    'SUPPORT': 'message',
    'MODERATION': 'warning',
    'FRAUD_ALERT': 'error',
    'NEW_PRODUCT': 'up',
    'PROMOTION': 'up',
    'SEARCH_ALERT': 'clock',
    'PRICE_ALERT': 'clock',
    'PROMOTION_EXPIRY': 'clock',
    'CUSTOM': 'message',
    'OTHER': 'message'
};

// Couleurs avec effet liquid glass
const PRIORITY_CONFIG = {
    LOW: {
        primary: 'rgba(40, 167, 69, 0.9)',
        accent: 'rgba(40, 167, 69, 0.3)',
        glow: 'rgba(40, 167, 69, 0.15)',
        delay: NOTIFICATION_CONFIG.AUTO_HIDE_DELAY.LOW
    },
    MEDIUM: {
        primary: 'rgba(255, 193, 7, 0.9)',
        accent: 'rgba(255, 193, 7, 0.3)',
        glow: 'rgba(255, 193, 7, 0.15)',
        delay: NOTIFICATION_CONFIG.AUTO_HIDE_DELAY.MEDIUM
    },
    HIGH: {
        primary: 'rgba(220, 53, 69, 0.9)',
        accent: 'rgba(220, 53, 69, 0.3)',
        glow: 'rgba(220, 53, 69, 0.15)',
        delay: NOTIFICATION_CONFIG.AUTO_HIDE_DELAY.HIGH
    }
};

// Classe de gestion des notifications
class NotificationCenter {
    constructor() {
        this.items = [];
        this.itemsToKill = [];
        this.unreadCount = 0;
        this.isPolling = false;
        this.pollingInterval = null;
        this.currentUser = null;
        this.killTimeout = null;
        this.currentNotification = null;
        this.notificationQueue = [];
        this.displayedNotifications = new Set(); // Pour éviter les doublons
        this.init();
    }

    init() {
        this.loadUserData();
        this.loadDisplayedNotifications();
        this.setupSVGSprites();
        this.setupPolling();
        this.setupEventListeners();
        this.setupStyles();
    }

    loadDisplayedNotifications() {
        try {
            const displayed = JSON.parse(localStorage.getItem(NOTIFICATION_CONFIG.DISPLAYED_NOTIFICATIONS_KEY) || '[]');
            this.displayedNotifications = new Set(displayed);
        } catch (error) {
            void ('Erreur chargement notifications affichées:', error);
            this.displayedNotifications = new Set();
        }
    }

    saveDisplayedNotifications() {
        try {
            localStorage.setItem(NOTIFICATION_CONFIG.DISPLAYED_NOTIFICATIONS_KEY, 
                JSON.stringify(Array.from(this.displayedNotifications)));
        } catch (error) {
            void ('Erreur sauvegarde notifications affichées:', error);
        }
    }

    setupSVGSprites() {
        if (document.getElementById('notification-sprites')) return;

        const svgContainer = document.createElement('div');
        svgContainer.style.display = 'none';
        svgContainer.innerHTML = `
<svg xmlns="http://www.w3.org/2000/svg" id="notification-sprites">
    <symbol id="clock" viewBox="0 0 32 32">
        <circle r="15" cx="16" cy="16" fill="none" stroke="currentColor" stroke-width="2"/>
        <polyline points="16,7 16,16 23,16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </symbol>
    <symbol id="error" viewBox="0 0 32 32">
        <circle r="15" cx="16" cy="16" fill="none" stroke="currentColor" stroke-width="2"/>
        <line x1="10" y1="10" x2="22" y2="22" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        <line x1="22" y1="10" x2="10" y2="22" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    </symbol>
    <symbol id="message" viewBox="0 0 32 32">
        <polygon points="1,6 31,6 31,26 1,26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <polyline points="1,6 16,18 31,6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </symbol>
    <symbol id="success" viewBox="0 0 32 32">
        <circle r="15" cx="16" cy="16" fill="none" stroke="currentColor" stroke-width="2"/>
        <polyline points="9,18 13,22 23,12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </symbol>
    <symbol id="up" viewBox="0 0 32 32">
        <circle r="15" cx="16" cy="16" fill="none" stroke="currentColor" stroke-width="2"/>
        <polyline points="11,15 16,10 21,15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <line x1="16" y1="10" x2="16" y2="22" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    </symbol>
    <symbol id="warning" viewBox="0 0 32 32">
        <polygon points="16,1 31,31 1,31" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        <line x1="16" y1="12" x2="16" y2="20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        <line x1="16" y1="25" x2="16" y2="25" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
    </symbol>
</svg>`;
        document.body.appendChild(svgContainer);
    }

    loadUserData() {
        try {
            const authData = JSON.parse(localStorage.getItem(NOTIFICATION_CONFIG.AUTH_STORAGE_KEY) || '{}');
            this.currentUser = authData.user || null;
        } catch (error) {
            void ('Erreur chargement utilisateur:', error);
        }
    }

    setupStyles() {
        const style = document.createElement('style');
        style.textContent = `
            
            :root {
                --hue: 223;
                --bg: hsl(var(--hue),10%,90%);
                --fg: hsl(var(--hue),10%,10%);
                --transDur: 0.15s;
            
            }
            
            /* Effet liquid glass */
            .notification {
                position: fixed;
                top: 1.5em;
                right: 1.5em;
                width: 18.75em;
                max-width: calc(100% - 3em);
                transition: transform 0.15s ease-out;
                -webkit-user-select: none;
                -moz-user-select: none;
                user-select: none;
                z-index: 10000;
            }
            
            .notification__box {
                animation: flyIn 0.3s ease-out;
                background: rgba(255, 255, 255, 0.25);
                backdrop-filter: blur(10px) saturate(180%);
                -webkit-backdrop-filter: blur(10px) saturate(180%);
                border-radius: 0.75em;
                box-shadow: 
                    0 8px 32px rgba(0, 0, 0, 0.1),
                    inset 0 1px 0 rgba(255, 255, 255, 0.6),
                    inset 0 -1px 0 rgba(0, 0, 0, 0.1);
                height: 4em;
                position: relative;
                overflow: hidden;
                border: 1px solid rgba(255, 255, 255, 0.2);
                display: flex;
            }
            
            /* Bordure colorée avec effet glass */
            .notification__box::before {
                content: '';
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                height: 3px;
                background: linear-gradient(90deg, 
                    var(--notification-primary) 0%,
                    var(--notification-accent) 50%,
                    var(--notification-primary) 100%);
                border-radius: 0.75em 0.75em 0 0;
                z-index: 1;
            }
            
            /* Effet de lueur interne */
            .notification__box::after {
                content: '';
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: var(--notification-glow);
                opacity: 0.3;
                pointer-events: none;
                border-radius: inherit;
                z-index: 0;
            }
            
            .notification--out .notification__box {
                animation: flyOut 0.3s ease-out forwards;
            }
            
            .notification__content {
                padding: 0.375em 0.75em;
                width: 100%;
                height: 100%;
                flex: 1;
                min-width: 0;
                display: flex;
                align-items: center;
                position: relative;
                z-index: 2;
            }
            
            .notification__icon {
                flex-shrink: 0;
                margin-right: 0.5em;
                width: 1.5em;
                height: 1.5em;
                display: flex;
                align-items: center;
                justify-content: center;
                background: rgba(255, 255, 255, 0.3);
                border-radius: 50%;
                padding: 0.25em;
                backdrop-filter: blur(5px);
                -webkit-backdrop-filter: blur(5px);
                border: 1px solid rgba(255, 255, 255, 0.4);
            }
            
            .notification__icon-svg {
                width: 100%;
                height: 100%;
                filter: drop-shadow(0 1px 2px rgba(0,0,0,0.1));
            }
            
            .notification__text {
                line-height: 1.333;
                flex: 1;
                min-width: 0;
                overflow: hidden;
            }
            
            .notification__text-title {
                font-size: 0.75em;
                font-weight: bold;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                max-width: 100%;
                color: rgba(0, 0, 0, 0.9);
                text-shadow: 0 1px 0 rgba(255, 255, 255, 0.5);
                letter-spacing: 0.02em;
            }
            
            .notification__text-subtitle {
                font-size: 0.6em;
                opacity: 0.85;
                display: -webkit-box;
                -webkit-line-clamp: 2;
                -webkit-box-orient: vertical;
                overflow: hidden;
                text-overflow: ellipsis;
                line-height: 1.4;
                max-height: 2.8em;
                color: rgba(0, 0, 0, 0.7);
                text-shadow: 0 1px 0 rgba(255, 255, 255, 0.3);
            }
            
            /* CONTAINER DES 3 BOUTONS */
            .notification__btns {
                background: rgba(255, 255, 255, 0.2);
                backdrop-filter: blur(5px);
                -webkit-backdrop-filter: blur(5px);
                border-left: 1px solid rgba(255, 255, 255, 0.3);
                box-shadow: 
                    inset 1px 0 0 rgba(255, 255, 255, 0.4),
                    inset -1px 0 0 rgba(0, 0, 0, 0.05);
                flex-direction: column;
                flex-shrink: 0;
                width: 5.5em;
                height: 100%;
                position: relative;
                z-index: 2;
                border-radius: 0 0.75em 0.75em 0;
                overflow: hidden;
                display: flex;
            }
            
            /* LES 3 BOUTONS */
            .notification__btn {
                background: transparent;
                border: none;
                font-size: 0.6em;
                line-height: 1;
                font-weight: 600;
                height: calc(100% / 3);
                padding: 0 0.375rem;
                transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                -webkit-appearance: none;
                appearance: none;
                -webkit-tap-highlight-color: transparent;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                text-align: center;
                white-space: nowrap;
                color: rgba(0, 0, 0, 0.8);
                text-shadow: 0 1px 0 rgba(255, 255, 255, 0.3);
                position: relative;
                overflow: hidden;
                flex: 1;
                min-height: 0;
            }
            
            /* Effet liquid sur les boutons */
            .notification__btn::before {
                content: '';
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: linear-gradient(135deg, 
                    rgba(255, 255, 255, 0.3) 0%,
                    rgba(255, 255, 255, 0.1) 100%);
                opacity: 0;
                transition: opacity 0.3s ease;
                z-index: -1;
            }
            
            .notification__btn:hover::before {
                opacity: 1;
            }
            
            .notification__btn:active::before {
                background: linear-gradient(135deg, 
                    rgba(255, 255, 255, 0.5) 0%,
                    rgba(255, 255, 255, 0.2) 100%);
            }
            
            /* Séparateurs entre les 3 boutons */
            .notification__btn:not(:first-child) {
                border-top: 1px solid rgba(255, 255, 255, 0.3);
                box-shadow: 
                    inset 0 1px 0 rgba(255, 255, 255, 0.4),
                    inset 0 -1px 0 rgba(0, 0, 0, 0.05);
            }
            
            .notification__btn-text {
                display: inline-block;
                pointer-events: none;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                max-width: 100%;
                letter-spacing: 0.02em;
                font-size: 0.9em;
            }
            
            /* Arrondis spécifiques pour les 3 boutons */
            .notification__btn:first-child {
                border-radius: 0 0.75em 0 0;
            }
            
            .notification__btn:last-child {
                border-radius: 0 0 0.75em 0;
            }
            
            .notification__btn:focus {
                outline: none;
                background: rgba(255, 255, 255, 0.4);
            }
            
            /* Mode sombre */
            @media (prefers-color-scheme: dark) {
                .notification__box {
                    background: rgba(30, 30, 40, 0.25);
                    border: 1px solid rgba(255, 255, 255, 0.1);
                    box-shadow: 
                        0 8px 32px rgba(0, 0, 0, 0.3),
                        inset 0 1px 0 rgba(255, 255, 255, 0.1),
                        inset 0 -1px 0 rgba(0, 0, 0, 0.3);
                }
                
                .notification__icon {
                    background: rgba(255, 255, 255, 0.1);
                    border: 1px solid rgba(255, 255, 255, 0.2);
                }
                
                .notification__text-title {
                    color: rgba(255, 255, 255, 0.95);
                    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
                }
                
                .notification__text-subtitle {
                    color: rgba(255, 255, 255, 0.8);
                    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
                }
                
                .notification__btns {
                    background: rgba(30, 30, 40, 0.3);
                    border-left: 1px solid rgba(255, 255, 255, 0.1);
                    box-shadow: 
                        inset 1px 0 0 rgba(255, 255, 255, 0.1),
                        inset -1px 0 0 rgba(0, 0, 0, 0.3);
                }
                
                .notification__btn {
                    color: rgba(255, 255, 255, 0.9);
                    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
                }
                
                .notification__btn::before {
                    background: linear-gradient(135deg, 
                        rgba(255, 255, 255, 0.1) 0%,
                        rgba(255, 255, 255, 0.05) 100%);
                }
                
                .notification__btn:not(:first-child) {
                    border-top: 1px solid rgba(255, 255, 255, 0.1);
                }
                
                .notification__btn:focus {
                    background: rgba(255, 255, 255, 0.15);
                }
            }
            
            /* Animations */
            @keyframes flyIn {
                from {
                    transform: translateX(calc(100% + 1.5em));
                }
                to {
                    transform: translateX(0);
                }
            }
            
            @keyframes flyOut {
                from {
                    transform: translateX(0);
                }
                to {
                    transform: translateX(calc(100% + 1.5em));
                }
            }
            
            /* Responsive */
            @media (max-width: 480px) {
                .notification {
                    width: 16em;
                    right: 1em;
                }
                
                .notification__box {
                    backdrop-filter: blur(8px) saturate(180%);
                    -webkit-backdrop-filter: blur(8px) saturate(180%);
                }
                
                .notification__content {
                    padding: 0.375em 0.5em;
                }
                
                .notification__icon {
                    width: 1.25em;
                    height: 1.25em;
                    margin-right: 0.375em;
                }
                
                .notification__btns {
                    width: 4.5em;
                    backdrop-filter: blur(8px);
                    -webkit-backdrop-filter: blur(8px);
                }
                
                .notification__btn {
                    padding: 0 0.25rem;
                    font-size: 0.55em;
                }
                
                .notification__btn-text {
                    font-size: 0.85em;
                }
            }
        `;
        document.head.appendChild(style);
    }

    setupPolling() {
        if (this.isPolling) return;
        
        this.isPolling = true;
        
        this.loadNotifications();
        
        this.pollingInterval = setInterval(() => {
            this.loadNotifications();
        }, NOTIFICATION_CONFIG.POLL_INTERVAL);
    }

    stopPolling() {
        if (this.pollingInterval) {
            clearInterval(this.pollingInterval);
            this.pollingInterval = null;
        }
        this.isPolling = false;
    }

    setupEventListeners() {
        window.addEventListener('userLoggedIn', () => {
            this.loadUserData();
            this.loadNotifications();
        });

        window.addEventListener('userLoggedOut', () => {
            this.stopPolling();
            this.clearAllNotifications();
        });

        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && this.currentUser) {
                this.loadNotifications();
            }
        });
    }

    async loadNotifications() {
        if (!this.currentUser?.uuid) return;

        try {
            const response = await fetch(
                `${NOTIFICATION_CONFIG.API_URL}?action=get&user_uuid=${encodeURIComponent(this.currentUser.uuid)}&unread_only=1&limit=20`,
                {
                    method: 'GET',
                    headers: { 'Content-Type': 'application/json' }
                }
            );

            const data = await response.json();
            
            if (data.success) {
                this.processNotifications(data.notifications || []);
            }
        } catch (error) {
            void ('Erreur chargement notifications:', error);
        }
    }

    processNotifications(newNotifications) {
        // Filtrer pour ne garder que les notifications non affichées
        const uniqueNotifications = newNotifications.filter(n => {
            const noteId = n.uuid;
            // Ne pas afficher si déjà affichée ou si déjà marquée comme lue dans notre système
            return !this.displayedNotifications.has(noteId) && !n.is_read;
        });
        
        uniqueNotifications.forEach(notification => {
            this.notificationQueue.push(notification);
        });

        if (!this.currentNotification && this.notificationQueue.length > 0) {
            this.showNextNotification();
        }

        this.updateUnreadCount();
    }

    showNextNotification() {
        if (this.notificationQueue.length === 0 || this.currentNotification) return;

        const notification = this.notificationQueue.shift();
        this.showNotification(notification);
    }

    showNotification(notification) {
        if (this.currentNotification) {
            this.notificationQueue.unshift(notification);
            return;
        }

        // Ajouter à la liste des notifications affichées
        this.displayedNotifications.add(notification.uuid);
        this.saveDisplayedNotifications();

        const note = new Notification({
            id: `note-${notification.uuid}`,
            icon: this.getNotificationIcon(notification.type, notification.priority),
            title: this.getNotificationTitle(notification.type),
            subtitle: notification.content,
            actions: this.getNotificationActions(notification),
            priority: notification.priority,
            notificationData: notification
        });
        
        this.currentNotification = note;
        this.items.push(note);
        
        const delay = PRIORITY_CONFIG[notification.priority]?.delay || NOTIFICATION_CONFIG.AUTO_HIDE_DELAY.MEDIUM;
        
        // Auto-hide après le délai
        this.autoHideTimeout = setTimeout(() => {
            if (this.currentNotification?.id === note.id) {
                this.handleNotificationAction(note.id, 'Fermer', notification);
            }
        }, delay);
    }

    getNotificationIcon(type, priority) {
        const icon = NOTIFICATION_ICONS[type] || 'message';
        
        if (priority === 'HIGH') {
            return 'error';
        } else if (priority === 'MEDIUM') {
            return 'warning';
        } else if (priority === 'LOW') {
            return 'success';
        }
        
        return icon;
    }

    getNotificationTitle(type) {
        const titleMap = {
            'NEW_MESSAGE': 'Nouveau message',
            'TRANSACTION_UPDATE': 'Transaction',
            'PAYMENT_FAILURE': 'Paiement échoué',
            'OFF_PLATFORM_PAYMENT': 'Paiement hors plateforme',
            'LISTING_STATUS_UPDATE': 'Annonce',
            'ACCOUNT_SECURITY': 'Sécurité',
            'REFERRAL': 'Parrainage',
            'CERTIFICATION': 'Certification',
            'DISPUTE': 'Litige',
            'SUPPORT': 'Support',
            'MODERATION': 'Modération',
            'FRAUD_ALERT': 'Alerte fraude',
            'NEW_PRODUCT': 'Nouveau produit',
            'PROMOTION': 'Promotion',
            'SEARCH_ALERT': 'Recherche',
            'PRICE_ALERT': 'Alerte prix',
            'PROMOTION_EXPIRY': 'Promotion expirée',
            'CUSTOM': 'Notification'
        };
        
        return titleMap[type] || 'Notification';
    }

    getNotificationActions(notification) {
        const actions = [];
        
        if (notification.action_url) {
            actions.push('Ouvrir');
        } else {
            actions.push('Détails');
        }
        
        actions.push('Tout voir');
        actions.push('Fermer');
        
        return actions;
    }

    async handleNotificationAction(id, action, notificationData) {
        // ANNULER l'auto-hide si l'utilisateur clique
        if (this.autoHideTimeout) {
            clearTimeout(this.autoHideTimeout);
            this.autoHideTimeout = null;
        }

        // TOUJOURS marquer comme lu quand on clique sur n'importe quel bouton
        // Y COMPRIS sur "Fermer"
        const success = await this.markAsRead(notificationData.uuid);
        if (!success) {
            void ('Erreur lors du marquage comme lu');
            // On continue quand même avec l'action
        }

        switch(action) {
            case 'Ouvrir':
                if (notificationData.action_url) {
                    window.location.href = notificationData.action_url;
                }
                break;
                
            case 'Détails':
                window.location.href = `${NOTIFICATION_CONFIG.NOTIFICATION_PAGE}?notification=${notificationData.uuid}`;
                break;
                
            case 'Tout voir':
                window.location.href = NOTIFICATION_CONFIG.NOTIFICATION_PAGE;
                break;
                
            case 'Fermer':
                this.hideNotification(id);
                break;
        }
    }

    hideNotification(id) {
        const note = this.items.find(item => item.id === id);
        if (note) {
            note.el.classList.add('notification--out');
            this.itemsToKill.push(note);

            clearTimeout(this.killTimeout);

            this.killTimeout = setTimeout(() => {
                this.itemsToKill.forEach(itemToKill => {
                    if (itemToKill.el.parentNode) {
                        itemToKill.el.parentNode.removeChild(itemToKill.el);
                    }
                });

                this.items = this.items.filter(item => item.id !== id);
                this.itemsToKill = [];
                
                if (this.currentNotification?.id === id) {
                    this.currentNotification = null;
                }
                
                // Attendre un peu avant d'afficher la notification suivante
                setTimeout(() => {
                    this.showNextNotification();
                }, 500);

            }, 300);
        }
    }

    async markAsRead(notificationUuid) {
        if (!this.currentUser?.uuid) {
            void ('Utilisateur non connecté');
            return false;
        }

        try {
            const response = await fetch(NOTIFICATION_CONFIG.API_URL, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    action: 'mark_read',
                    user_uuid: this.currentUser.uuid,
                    notification_uuid: notificationUuid
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            
            if (data.success) {
                // Mettre à jour la notification locale
                const note = this.items.find(item => item.id === `note-${notificationUuid}`);
                if (note && note.notificationData) {
                    note.notificationData.is_read = 1;
                }
                
                // Mettre à jour le compteur
                this.updateUnreadCount();
                
                void ('Notification marquée comme lue:', notificationUuid);
                return true;
            } else {
                void ('Erreur API:', data.message);
                return false;
            }
        } catch (error) {
            void ('Erreur marquer comme lu:', error);
            return false;
        }
    }

    updateUnreadCount() {
        this.unreadCount = this.items.filter(item => !item.notificationData?.is_read).length;
        
        window.dispatchEvent(new CustomEvent('notificationCountUpdated', {
            detail: { count: this.unreadCount }
        }));
    }

    clearAllNotifications() {
        document.querySelectorAll('.notification').forEach(el => {
            el.classList.add('notification--out');
            setTimeout(() => {
                if (el.parentNode) {
                    el.parentNode.removeChild(el);
                }
            }, 300);
        });
        
        this.items = [];
        this.itemsToKill = [];
        this.notificationQueue = [];
        this.currentNotification = null;
        this.unreadCount = 0;
        this.displayedNotifications.clear();
        this.saveDisplayedNotifications();
    }
}

class Notification {
    constructor(args) {
        this.args = args;
        this.el = null;
        this.id = args.id;
        this.notificationData = args.notificationData;
        this.killTime = 300;
        this.init(args);
    }
    
    init(args) {
        const {id, icon, title, subtitle, actions, priority} = args;
        const block = "notification";
        const parent = document.body;
        const xmlnsSVG = "http://www.w3.org/2000/svg";
        const xmlnsUse = "http://www.w3.org/1999/xlink";

        // Créer l'élément de notification
        const note = document.createElement("div");
        note.id = id;
        note.className = block;
        parent.appendChild(note);

        // Créer la boîte de notification
        const box = document.createElement("div");
        box.className = `${block}__box`;
        
        // Appliquer les couleurs CSS variables
        const priorityConfig = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.MEDIUM;
        box.style.setProperty('--notification-primary', priorityConfig.primary);
        box.style.setProperty('--notification-accent', priorityConfig.accent);
        box.style.setProperty('--notification-glow', priorityConfig.glow);
        
        note.appendChild(box);

        // Créer le contenu
        const content = document.createElement("div");
        content.className = `${block}__content`;
        box.appendChild(content);

        // Créer l'icône
        const iconDiv = document.createElement("div");
        iconDiv.className = `${block}__icon`;
        content.appendChild(iconDiv);

        // Créer le SVG
        const iconSVG = document.createElementNS(xmlnsSVG, "svg");
        iconSVG.setAttribute("class", `${block}__icon-svg`);
        iconSVG.setAttribute("viewBox", "0 0 32 32");
        
        // Appliquer la couleur basée sur la priorité
        iconSVG.style.color = priorityConfig.primary;
        
        iconDiv.appendChild(iconSVG);

        // Créer l'élément use pour le sprite
        const iconUse = document.createElementNS(xmlnsSVG, "use");
        iconUse.setAttributeNS(xmlnsUse, "href", `#${icon}`);
        iconSVG.appendChild(iconUse);

        // Créer le texte
        const text = document.createElement("div");
        text.className = `${block}__text`;
        content.appendChild(text);

        // Créer le titre
        const titleDiv = document.createElement("div");
        titleDiv.className = `${block}__text-title`;
        titleDiv.textContent = title;
        text.appendChild(titleDiv);

        // Créer le sous-titre si présent
        if (subtitle) {
            const subtitleDiv = document.createElement("div");
            subtitleDiv.className = `${block}__text-subtitle`;
            subtitleDiv.textContent = subtitle;
            text.appendChild(subtitleDiv);
        }

        // Créer les boutons - TOUJOURS 3 BOUTONS
        const btns = document.createElement("div");
        btns.className = `${block}__btns`;
        box.appendChild(btns);

        // Créer les 3 boutons d'action
        actions.forEach((action, index) => {
            const btn = document.createElement("button");
            btn.className = `${block}__btn`;
            btn.type = "button";
            btn.setAttribute("data-dismiss", id);
            btn.setAttribute("data-action", action.toLowerCase().replace(' ', '_'));
            
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                e.preventDefault();
                
                try {
                    await window.notificationCenter.handleNotificationAction(id, action, this.notificationData);
                } catch (error) {
                    void ('Erreur lors du traitement de l\'action:', error);
                }
            });

            const btnText = document.createElement("span");
            btnText.className = `${block}__btn-text`;
            btnText.textContent = action;

            btn.appendChild(btnText);
            btns.appendChild(btn);
        });

        this.el = note;
        this.id = note.id;
    }
}

// Initialisation
function lcvInitNotifications() {
    if (!window.notificationCenter) window.notificationCenter = new NotificationCenter();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lcvInitNotifications); else lcvInitNotifications();

// Déclencheur de connexion utilisateur
function triggerUserLogin(userData) {
    if (userData && userData.user) {
        localStorage.setItem(NOTIFICATION_CONFIG.AUTH_STORAGE_KEY, JSON.stringify(userData));
        window.dispatchEvent(new CustomEvent('userLoggedIn'));
    }
}

// Déclencheur de déconnexion utilisateur
function triggerUserLogout() {
    localStorage.removeItem(NOTIFICATION_CONFIG.AUTH_STORAGE_KEY);
    localStorage.removeItem(NOTIFICATION_CONFIG.DISPLAYED_NOTIFICATIONS_KEY);
    window.dispatchEvent(new CustomEvent('userLoggedOut'));
}

// Fonction utilitaire pour tester
function testNotificationSystem() {
    if (window.notificationCenter) {
        void ('Système de notifications chargé:', window.notificationCenter);
        void ('Utilisateur courant:', window.notificationCenter.currentUser);
    }
}

// Notifications push (navigateur / application) : chargement du module dédié pour les utilisateurs connectés
(function () {
    if (window.LcvPush || document.getElementById('lcv-push-js')) return;
    var s = document.createElement('script');
    s.id = 'lcv-push-js'; s.src = 'assets/js/push.js'; s.async = true;
    document.head.appendChild(s);
})();
