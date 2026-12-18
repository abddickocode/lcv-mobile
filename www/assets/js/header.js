/*====================
 Subscription Display Button - Version Menu Déroulant Optimisée
=======================*/

// Configuration
const SUBSCRIPTION_CONFIG = {
    API_URL: 'https://api.lecoinventes.com/get_subscription.php',
    AUTH_STORAGE_KEY: 'lecoinventes_auth_v2',
    UPDATE_INTERVAL: 300000, // 5 minutes
    SUBSCRIPTION_PAGE: 'subscription.html',
    COLLAPSED_WIDTH: '60px',
    EXPANDED_WIDTH: '320px'
};

// Classe de gestion d'abonnement
class SubscriptionManager {
    constructor() {
        this.subscriptionData = null;
        this.userData = null;
        this.isLoading = false;
        this.isExpanded = false;
        this.init();
    }

    init() {
        this.createButton();
        this.loadSubscription();
        
        // Recharger périodiquement
        setInterval(() => this.loadSubscription(), SUBSCRIPTION_CONFIG.UPDATE_INTERVAL);
        
        // Fermer le menu en cliquant ailleurs
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.subscription-display-btn') && this.isExpanded) {
                this.collapseMenu();
            }
        });
        
        // Fermer avec ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isExpanded) {
                this.collapseMenu();
            }
        });
        
        // Redimensionnement de la fenêtre
        window.addEventListener('resize', this.handleResize.bind(this));
    }

    createButton() {
        // Supprimer l'ancien bouton s'il existe
        const oldBtn = document.querySelector('.subscription-display-btn');
        if (oldBtn) oldBtn.remove();

        // Créer le conteneur principal
        const container = document.createElement('div');
        container.className = 'subscription-display-btn';
        container.style.width = SUBSCRIPTION_CONFIG.COLLAPSED_WIDTH;
        
        // Contenu initial (état réduit)
        container.innerHTML = `
            <div class="subscription-toggle" onclick="subscriptionManager.toggleMenu(event)">
                <div class="toggle-icon">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
  <path d="M11.5 21h-5.5a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v6" />
  <path d="M16 3v4" />
  <path d="M8 3v4" />
  <path d="M4 11h16" />
  <path d="M15 19l2 2l4 -4" />
</svg>

                </div>
                <div class="toggle-text">Votre abonnement</div>
            </div>
            <div class="subscription-menu">
                <div class="menu-content">
                    <div class="menu-loading">
                        <div class="loading-spinner"></div>
                        <span>Chargement...</span>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(container);
        
        // Positionner correctement selon la taille de l'écran
        this.positionButton();
        
        // Animation d'apparition
        setTimeout(() => {
            container.style.opacity = '0';
            container.style.display = 'block';
            setTimeout(() => {
                container.style.transition = 'opacity 0.5s ease';
                container.style.opacity = '1';
            }, 100);
        }, 100);
    }

    positionButton() {
        const container = document.querySelector('.subscription-display-btn');
        if (!container) return;
        
        // Vérifier si bottom-menu existe
        const bottomMenu = document.querySelector('bottom-menu');
        const floatingContainer = document.querySelector('floating-glass-container');
        
        let bottomMenuHeight = 0;
        let floatingContainerHeight = 0;
        
        // Calculer les hauteurs des éléments à éviter
        if (bottomMenu) {
            bottomMenuHeight = bottomMenu.offsetHeight || 60; // Hauteur par défaut
        }
        
        if (floatingContainer) {
            floatingContainerHeight = floatingContainer.offsetHeight || 50; // Hauteur par défaut
        }
        
        const totalAvoidanceHeight = bottomMenuHeight + floatingContainerHeight;
        
        if (window.innerWidth <= 768) {
            // Mobile : positionner pour éviter les éléments en bas
            const screenHeight = window.innerHeight;
            const safeAreaHeight = screenHeight - totalAvoidanceHeight - 20; // 20px de marge
            
            // Calculer la position optimale (25% du haut de la zone sûre)
            const topPosition = safeAreaHeight * 0.25;
            container.style.top = `${Math.max(10, topPosition)}px`; // Minimum 10px du haut
            container.style.right = '10px';
            container.style.bottom = 'auto';
            container.style.left = 'auto';
            container.style.transform = 'translateY(0)';
        } else {
            // Desktop : centre à droite, mais ajuster si nécessaire
            const screenHeight = window.innerHeight;
            const containerHeight = 60; // Hauteur estimée du bouton
            
            // Vérifier si le bouton chevauche les éléments en bas
            const centerPosition = screenHeight / 2;
            const bottomPosition = centerPosition + (containerHeight / 2);
            
            if (bottomPosition > (screenHeight - totalAvoidanceHeight)) {
                // Ajuster vers le haut pour éviter le chevauchement
                const adjustedPosition = screenHeight - totalAvoidanceHeight - containerHeight - 20;
                container.style.top = `${adjustedPosition}px`;
                container.style.transform = 'translateY(0)';
            } else {
                // Position normale au centre
                container.style.top = '50%';
                container.style.transform = 'translateY(-50%)';
            }
            
            container.style.right = '20px';
            container.style.bottom = 'auto';
            container.style.left = 'auto';
        }
    }

    handleResize() {
        this.positionButton();
        if (this.isExpanded && window.innerWidth <= 768) {
            // Sur mobile, ajuster la hauteur du menu
            this.adjustMenuHeight();
        }
    }

    adjustMenuHeight() {
        const menu = document.querySelector('.subscription-menu');
        if (!menu) return;
        
        // Vérifier les éléments à éviter
        const bottomMenu = document.querySelector('bottom-menu');
        const floatingContainer = document.querySelector('floating-glass-container');
        
        let bottomMenuHeight = 0;
        let floatingContainerHeight = 0;
        
        if (bottomMenu) {
            bottomMenuHeight = bottomMenu.offsetHeight || 60;
        }
        
        if (floatingContainer) {
            floatingContainerHeight = floatingContainer.offsetHeight || 50;
        }
        
        const totalAvoidanceHeight = bottomMenuHeight + floatingContainerHeight;
        
        // Calculer la hauteur maximale disponible
        const screenHeight = window.innerHeight;
        const buttonHeight = 60; // Hauteur du bouton
        const currentPosition = parseInt(document.querySelector('.subscription-display-btn').style.top) || 0;
        const availableHeight = screenHeight - currentPosition - buttonHeight - totalAvoidanceHeight - 20; // 20px de marge
        
        // Limiter à 60% de l'écran maximum
        const maxHeight = Math.min(availableHeight, screenHeight * 0.6);
        
        menu.style.maxHeight = `${maxHeight}px`;
        menu.style.overflowY = 'auto';
    }

    toggleMenu(event) {
        event.stopPropagation();
        this.isExpanded = !this.isExpanded;
        
        const container = document.querySelector('.subscription-display-btn');
        const menu = container.querySelector('.subscription-menu');
        
        if (this.isExpanded) {
            container.style.width = SUBSCRIPTION_CONFIG.EXPANDED_WIDTH;
            menu.style.display = 'block';
            
            // Ajuster la hauteur sur mobile
            if (window.innerWidth <= 768) {
                this.adjustMenuHeight();
            }
            
            setTimeout(() => {
                menu.style.opacity = '1';
                menu.style.transform = 'translateY(0)';
            }, 10);
            
            // Empêcher le scroll du body
            document.body.classList.add('subscription-menu-open');
        } else {
            this.collapseMenu();
        }
    }

    collapseMenu() {
        this.isExpanded = false;
        const container = document.querySelector('.subscription-display-btn');
        const menu = container.querySelector('.subscription-menu');
        
        menu.style.opacity = '0';
        menu.style.transform = 'translateY(-10px)';
        
        setTimeout(() => {
            container.style.width = SUBSCRIPTION_CONFIG.COLLAPSED_WIDTH;
            menu.style.display = 'none';
            document.body.classList.remove('subscription-menu-open');
        }, 300);
    }

    async loadSubscription() {
        try {
            this.isLoading = true;
            
            // Récupérer l'utilisateur depuis localStorage
            const authData = JSON.parse(localStorage.getItem(SUBSCRIPTION_CONFIG.AUTH_STORAGE_KEY) || '{}');
            const userUuid = authData.user?.uuid;
            
            if (!userUuid) {
                this.renderNoSubscription('Veuillez vous connecter');
                return;
            }

            // Appeler l'API
            const response = await fetch(`${SUBSCRIPTION_CONFIG.API_URL}?user_uuid=${encodeURIComponent(userUuid)}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            
            if (data.success) {
                if (data.has_subscription) {
                    this.subscriptionData = data.subscription;
                    this.userData = data.user;
                    this.renderSubscriptionMenu();
                } else {
                    this.userData = data.user;
                    this.renderNoSubscriptionMenu(data.message);
                }
            } else {
                this.renderNoSubscriptionMenu(data.message || 'Erreur de chargement');
            }
        } catch (error) {
            void ('Erreur chargement abonnement:', error);
            this.renderNoSubscriptionMenu('Erreur de connexion');
        } finally {
            this.isLoading = false;
        }
    }

    renderSubscriptionMenu() {
        const menuContent = document.querySelector('.subscription-menu .menu-content');
        if (!menuContent) return;

        const subscription = this.subscriptionData;
        const statusClass = this.getStatusClass(subscription.status);
        const progressPercent = Math.min(100, (subscription.listings_used / subscription.ad_limit) * 100);

        menuContent.innerHTML = `
            <div class="menu-header">
                <h4>Votre abonnement</h4>
                <button class="btn-close-menu" onclick="subscriptionManager.collapseMenu()">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>
            
            <div class="subscription-summary">
                <div class="plan-info">
                    <div class="plan-name ${statusClass}">${subscription.plan_name}</div>
                    <div class="plan-status ${statusClass}">${this.getStatusText(subscription.status)}</div>
                </div>
                
                <div class="user-info">
                    <span class="user-name">${this.userData?.name || 'Utilisateur'}</span>
                </div>
                
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-icon">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                                <line x1="3" y1="9" x2="21" y2="9"></line>
                                <line x1="9" y1="21" x2="9" y2="9"></line>
                            </svg>
                        </div>
                        <div class="stat-content">
                            <div class="stat-value">${subscription.ads_remaining}</div>
                            <div class="stat-label">Restantes</div>
                            <div class="stat-detail">${subscription.listings_used}/${subscription.ad_limit}</div>
                        </div>
                    </div>
                    
                    <div class="stat-card">
                        <div class="stat-icon">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                                <line x1="16" y1="2" x2="16" y2="6"></line>
                                <line x1="8" y1="2" x2="8" y2="6"></line>
                                <line x1="3" y1="10" x2="21" y2="10"></line>
                            </svg>
                        </div>
                        <div class="stat-content">
                            <div class="stat-value">${subscription.days_remaining}</div>
                            <div class="stat-label">Jours</div>
                            <div class="stat-detail">${subscription.end_date}</div>
                        </div>
                    </div>
                </div>
                
                <div class="progress-container">
                    <div class="progress-header">
                        <span>Utilisation</span>
                        <span class="progress-percent">${progressPercent.toFixed(0)}%</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${progressPercent}%"></div>
                    </div>
                </div>
                
                <div class="plan-features">
                    <div class="feature">
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                            <circle cx="8.5" cy="8.5" r="1.5"></circle>
                            <polyline points="21 15 16 10 5 21"></polyline>
                        </svg>
                        <span>${subscription.max_images} images</span>
                    </div>
                    <div class="feature">
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                            <polyline points="17 6 23 6 23 12"></polyline>
                        </svg>
                        <span>Boost x${subscription.priority_boost}</span>
                    </div>
                    ${subscription.analytics_access ? `
                    <div class="feature">
                        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="18" y1="20" x2="18" y2="10"></line>
                            <line x1="12" y1="20" x2="12" y2="4"></line>
                            <line x1="6" y1="20" x2="6" y2="14"></line>
                        </svg>
                        <span>Analytics</span>
                    </div>
                    ` : ''}
                </div>
            </div>
            
            <div class="menu-actions">
                <button class="btn-action btn-view-details" onclick="subscriptionManager.showSubscriptionModal()">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="12" y1="16" x2="12" y2="12"></line>
                        <line x1="12" y1="8" x2="12.01" y2="8"></line>
                    </svg>
                    Voir détails
                </button>
                <button class="btn-action btn-primary" onclick="subscriptionManager.goToSubscriptionPage()">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M23 4v6h-6"></path>
                        <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
                    </svg>
                    Renouveler
                </button>
            </div>
        `;
    }

    renderNoSubscriptionMenu(message) {
        const menuContent = document.querySelector('.subscription-menu .menu-content');
        if (!menuContent) return;

        menuContent.innerHTML = `
            <div class="menu-header">
                <h4>Votre abonnement</h4>
                <button class="btn-close-menu" onclick="subscriptionManager.collapseMenu()">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>
            
            <div class="no-subscription-content">
                <div class="icon-large">
                    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                        <path d="M2 17l10 5 10-5"></path>
                        <path d="M2 12l10 5 10-5"></path>
                    </svg>
                </div>
                
                <h5>Aucun abonnement actif</h5>
                <p class="message">${message}</p>
                
                ${this.userData ? `
                <div class="user-info">
                    <span class="user-name">${this.userData.name}</span>
                </div>
                ` : ''}
                
                <div class="benefits">
                    <h6>Avantages de l'abonnement:</h6>
                    <ul>
                        <li>
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="9 11 12 14 22 4"></polyline>
                                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
                            </svg>
                            Plus d'annonces
                        </li>
                        <li>
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="9 11 12 14 22 4"></polyline>
                                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
                            </svg>
                            Meilleure visibilité
                        </li>
                        <li>
                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="9 11 12 14 22 4"></polyline>
                                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
                            </svg>
                            Analytics avancés
                        </li>
                    </ul>
                </div>
            </div>
            
            <div class="menu-actions">
                <button class="btn-action btn-primary full" onclick="subscriptionManager.goToSubscriptionPage()">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="12" y1="5" x2="12" y2="19"></line>
                        <line x1="5" y1="12" x2="19" y2="12"></line>
                    </svg>
                    S'abonner maintenant
                </button>
            </div>
        `;
    }

    getStatusClass(status) {
        switch(status) {
            case 'ACTIVE': return 'active';
            case 'EXPIRED': return 'expired';
            case 'CANCELLED': return 'cancelled';
            default: return 'inactive';
        }
    }

    getStatusText(status) {
        const texts = {
            'ACTIVE': 'Actif',
            'EXPIRED': 'Expiré',
            'CANCELLED': 'Annulé'
        };
        return texts[status] || status;
    }

    showSubscriptionModal() {
        this.collapseMenu();
        
        // Supprimer les anciennes modales
        const oldModal = document.querySelector('.subscription-modal');
        if (oldModal) oldModal.remove();

        // Créer la modale détaillée
        const modal = document.createElement('div');
        modal.className = 'subscription-modal';
        
        if (!this.subscriptionData) {
            modal.innerHTML = this.getNoSubscriptionModalHTML();
        } else {
            modal.innerHTML = this.getSubscriptionModalHTML();
        }

        // Fermer au clic extérieur
        modal.onclick = (e) => {
            if (e.target === modal) {
                this.closeModal();
            }
        };

        // Ajouter au body
        document.body.appendChild(modal);
        document.body.classList.add('subscription-modal-open');
    }

    getSubscriptionModalHTML() {
        const sub = this.subscriptionData;
        const progressPercent = Math.min(100, (sub.listings_used / sub.ad_limit) * 100);
        const statusClass = this.getStatusClass(sub.status);
        
        return `
            <div class="modal-content" onclick="event.stopPropagation()">
                <div class="modal-header">
                    <h3>
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                            <path d="M2 17l10 5 10-5"></path>
                            <path d="M2 12l10 5 10-5"></path>
                        </svg>
                        Détails de l'abonnement
                    </h3>
                    <button class="btn-close" onclick="subscriptionManager.closeModal()">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>
                
                <div class="modal-body">
                    <div class="modal-plan-card ${statusClass}">
                        <div class="modal-plan-header">
                            <h4>${sub.plan_name}</h4>
                            <span class="modal-plan-price">${sub.cost.toLocaleString()} FCFA</span>
                        </div>
                        <p class="modal-plan-desc">${sub.plan_description}</p>
                        <div class="modal-plan-meta">
                            <span class="duration">${sub.duration}</span>
                            <span class="status-badge ${statusClass}">${this.getStatusText(sub.status)}</span>
                        </div>
                    </div>
                    
                    <div class="modal-stats">
                        <div class="modal-stat">
                            <div class="modal-stat-label">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                                    <line x1="3" y1="9" x2="21" y2="9"></line>
                                    <line x1="9" y1="21" x2="9" y2="9"></line>
                                </svg>
                                Annonces
                            </div>
                            <div class="modal-stat-value">
                                <div class="usage">
                                    <span class="current">${sub.listings_used}</span>
                                    <span class="separator">/</span>
                                    <span class="total">${sub.ad_limit}</span>
                                </div>
                                <div class="remaining">${sub.ads_remaining} restantes</div>
                            </div>
                        </div>
                        
                        <div class="modal-stat">
                            <div class="modal-stat-label">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                                    <line x1="16" y1="2" x2="16" y2="6"></line>
                                    <line x1="8" y1="2" x2="8" y2="6"></line>
                                    <line x1="3" y1="10" x2="21" y2="10"></line>
                                </svg>
                                Période
                            </div>
                            <div class="modal-stat-value">
                                <div class="dates">
                                    <div class="start-date">${sub.start_date}</div>
                                    <div class="end-date">→ ${sub.end_date}</div>
                                </div>
                                <div class="days-left">${sub.days_remaining} jours restants</div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="modal-progress">
                        <div class="modal-progress-header">
                            <span>Utilisation des annonces</span>
                            <span>${progressPercent.toFixed(0)}%</span>
                        </div>
                        <div class="modal-progress-bar">
                            <div class="modal-progress-fill" style="width: ${progressPercent}%"></div>
                        </div>
                    </div>
                    
                    <div class="modal-features">
                        <h5>
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <circle cx="12" cy="12" r="10"></circle>
                                <line x1="12" y1="16" x2="12" y2="12"></line>
                                <line x1="12" y1="8" x2="12.01" y2="8"></line>
                            </svg>
                            Fonctionnalités incluses
                        </h5>
                        <div class="features-list">
                            <div class="feature-item">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                                    <circle cx="8.5" cy="8.5" r="1.5"></circle>
                                    <polyline points="21 15 16 10 5 21"></polyline>
                                </svg>
                                <span>${sub.max_images} images par annonce</span>
                            </div>
                            <div class="feature-item">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                                    <polyline points="17 6 23 6 23 12"></polyline>
                                </svg>
                                <span>Boost de priorité x${sub.priority_boost}</span>
                            </div>
                            ${sub.analytics_access ? `
                            <div class="feature-item">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <line x1="18" y1="20" x2="18" y2="10"></line>
                                    <line x1="12" y1="20" x2="12" y2="4"></line>
                                    <line x1="6" y1="20" x2="6" y2="14"></line>
                                </svg>
                                <span>Accès aux analytics avancés</span>
                            </div>
                            ` : ''}
                            <div class="feature-item">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                    <circle cx="12" cy="12" r="3"></circle>
                                </svg>
                                <span>Visibilité: ${sub.visibility_level}</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="subscriptionManager.closeModal()">
                        Fermer
                    </button>
                    <button class="btn btn-primary" onclick="subscriptionManager.goToSubscriptionPage()">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M23 4v6h-6"></path>
                            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
                        </svg>
                        Renouveler l'abonnement
                    </button>
                </div>
            </div>
        `;
    }

    getNoSubscriptionModalHTML() {
        return `
            <div class="modal-content" onclick="event.stopPropagation()">
                <div class="modal-header">
                    <h3>Abonnement</h3>
                    <button class="btn-close" onclick="subscriptionManager.closeModal()">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>
                
                <div class="modal-body">
                    <div class="no-subscription-modal">
                        <div class="modal-icon">
                            <svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M12 2L2 7l10 5 10-5-10-5z"></path>
                                <path d="M2 17l10 5 10-5"></path>
                                <path d="M2 12l10 5 10-5"></path>
                            </svg>
                        </div>
                        <h4>Aucun abonnement actif</h4>
                        
                        <div class="modal-benefits">
                            <h5>Bénéficiez de nos offres:</h5>
                            <ul>
                                <li>Publier plus d'annonces</li>
                                <li>Meilleure visibilité</li>
                                <li>Analytics avancés</li>
                                <li>Support prioritaire</li>
                            </ul>
                        </div>
                    </div>
                </div>
                
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="subscriptionManager.closeModal()">
                        Plus tard
                    </button>
                    <button class="btn btn-primary" onclick="subscriptionManager.goToSubscriptionPage()">
                        Voir les offres
                    </button>
                </div>
            </div>
        `;
    }

    closeModal() {
        const modal = document.querySelector('.subscription-modal');
        if (modal) {
            modal.remove();
            document.body.classList.remove('subscription-modal-open');
        }
    }

    goToSubscriptionPage() {
        window.location.href = SUBSCRIPTION_CONFIG.SUBSCRIPTION_PAGE;
    }
}

// Ajouter les styles au document
const subscriptionStyles = `
    /* Bouton d'affichage d'abonnement - Version Menu Déroulant Optimisée */
    .subscription-display-btn {
        position: fixed;
        background: white;
        border: 1px solid rgba(var(--border-color, #e0e0e0), 1);
        border-radius: 12px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
        z-index: 9998; /* Un niveau en dessous pour éviter les chevauchements */
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        overflow: hidden;
        pointer-events: auto;
        isolation: isolate;
        will-change: width, transform;
    }
    
    /* Desktop : centre à droite */
    @media (min-width: 769px) {
        .subscription-display-btn {
            right: 20px;
            top: 50%;
            transform: translateY(-50%);
        }
    }
    
    /* Mobile : position ajustée pour éviter les éléments en bas */
    @media (max-width: 768px) {
        .subscription-display-btn {
            right: 10px;
            bottom: auto;
            left: auto;
            transform: translateY(0);
        }
    }
    
    /* Empêcher les interactions avec bottom-menu et floating-glass-container */
    bottom-menu,
    floating-glass-container {
        z-index: 9999 !important; /* S'assurer qu'ils sont au-dessus */
    }
    
    .subscription-display-btn * {
        pointer-events: auto;
    }
    
    /* Élément déclencheur */
    .subscription-toggle {
        display: flex;
        align-items: center;
        padding: 12px 15px;
        cursor: pointer;
        background: white;
        user-select: none;
        transition: all 0.3s ease;
        height: 60px;
        box-sizing: border-box;
        min-width: 60px;
        z-index: 9998;
    }
    
    .subscription-toggle:hover {
        background: #f8f9fa;
    }
    
    .toggle-icon {
        color: rgba(var(--theme-color, #007bff), 1);
        background: rgba(var(--theme-color, #007bff), 0.1);
        width: 36px;
        height: 36px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
    }
    
    .toggle-icon svg {
        width: 20px;
        height: 20px;
    }
    
    .toggle-text {
        font-size: 14px;
        font-weight: 600;
        color: #333;
        margin-left: 12px;
        white-space: nowrap;
        opacity: 0;
        transform: translateX(-10px);
        transition: opacity 0.3s ease, transform 0.3s ease;
    }
    
    .subscription-display-btn[style*="width: 320px"] .toggle-text {
        opacity: 1;
        transform: translateX(0);
    }
    
    /* Menu déroulant */
    .subscription-menu {
        display: none;
        opacity: 0;
        transform: translateY(-10px);
        transition: opacity 0.3s ease, transform 0.3s ease;
        border-top: 1px solid rgba(var(--border-color, #e0e0e0), 1);
        background: white;
        pointer-events: auto;
        overflow-y: auto;
        z-index: 9998;
        max-height: 60vh;
    }
    
    .menu-content {
        padding: 20px;
    }
    
    /* En-tête du menu */
    .menu-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
        padding-bottom: 15px;
        border-bottom: 1px solid #eee;
    }
    
    .menu-header h4 {
        margin: 0;
        font-size: 16px;
        font-weight: 700;
        color: #333;
    }
    
    .btn-close-menu {
        background: none;
        border: none;
        padding: 4px;
        cursor: pointer;
        color: #999;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 4px;
        transition: all 0.3s ease;
    }
    
    .btn-close-menu:hover {
        background: #f8f9fa;
        color: #333;
    }
    
    .btn-close-menu svg {
        width: 16px;
        height: 16px;
    }
    
    /* Plan info */
    .plan-info {
        margin-bottom: 20px;
    }
    
    .plan-name {
        font-size: 18px;
        font-weight: 700;
        color: #333;
        margin-bottom: 4px;
    }
    
    .plan-name.active {
        color: #28a745;
    }
    
    .plan-name.expired {
        color: #dc3545;
    }
    
    .plan-status {
        font-size: 12px;
        padding: 4px 10px;
        border-radius: 12px;
        font-weight: 600;
        text-transform: uppercase;
        display: inline-block;
    }
    
    .plan-status.active {
        background: rgba(40, 167, 69, 0.1);
        color: #28a745;
    }
    
    .plan-status.expired {
        background: rgba(220, 53, 69, 0.1);
        color: #dc3545;
    }
    
    .plan-status.cancelled {
        background: rgba(108, 117, 125, 0.1);
        color: #6c757d;
    }
    
    /* User info */
    .user-info {
        padding: 10px 12px;
        background: #f8f9fa;
        border-radius: 8px;
        margin-bottom: 20px;
    }
    
    .user-name {
        font-size: 14px;
        font-weight: 600;
        color: #333;
        display: block;
    }
    
    /* Stats grid */
    .stats-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
        margin-bottom: 20px;
    }
    
    .stat-card {
        background: white;
        border: 1px solid #eee;
        border-radius: 10px;
        padding: 12px;
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .stat-icon {
        color: rgba(var(--theme-color, #007bff), 1);
        background: rgba(var(--theme-color, #007bff), 0.1);
        width: 36px;
        height: 36px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
    }
    
    .stat-icon svg {
        width: 16px;
        height: 16px;
    }
    
    .stat-content {
        flex: 1;
    }
    
    .stat-value {
        font-size: 20px;
        font-weight: 800;
        color: #333;
        line-height: 1;
    }
    
    .stat-label {
        font-size: 12px;
        color: #666;
        margin-top: 4px;
        font-weight: 600;
    }
    
    .stat-detail {
        font-size: 11px;
        color: #888;
        margin-top: 2px;
    }
    
    /* Progress bar */
    .progress-container {
        margin-bottom: 20px;
    }
    
    .progress-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8px;
        font-size: 13px;
        color: #333;
        font-weight: 600;
    }
    
    .progress-percent {
        color: rgba(var(--theme-color, #007bff), 1);
        font-weight: 700;
    }
    
    .progress-bar {
        height: 6px;
        background: #e9ecef;
        border-radius: 3px;
        overflow: hidden;
    }
    
    .progress-fill {
        height: 100%;
        background: linear-gradient(90deg, rgba(var(--theme-color, #007bff), 1), rgba(var(--theme-color, #007bff), 0.7));
        border-radius: 3px;
        transition: width 0.5s ease;
    }
    
    /* Plan features */
    .plan-features {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-bottom: 20px;
        padding-top: 15px;
        border-top: 1px solid #eee;
    }
    
    .feature {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        color: #666;
        padding: 6px 10px;
        background: #f8f9fa;
        border-radius: 6px;
    }
    
    .feature svg {
        width: 12px;
        height: 12px;
        color: rgba(var(--theme-color, #007bff), 1);
    }
    
    /* Menu actions */
    .menu-actions {
        display: flex;
        gap: 10px;
        margin-bottom: 10px;
    }
    
    .btn-action {
        flex: 1;
        padding: 10px 12px;
        border-radius: 8px;
        border: none;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.3s ease;
        font-size: 13px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
    }
    
    .btn-view-details {
        background: white;
        border: 1px solid #ddd;
        color: #333;
    }
    
    .btn-view-details:hover {
        border-color: rgba(var(--theme-color, #007bff), 1);
        color: rgba(var(--theme-color, #007bff), 1);
        transform: translateY(-1px);
    }
    
    .btn-primary {
        background: linear-gradient(135deg, rgba(var(--theme-color, #007bff), 1) 0%, rgba(var(--theme-color, #007bff), 0.8) 100%);
        color: white;
        font-weight: 700;
        box-shadow: 0 2px 8px rgba(var(--theme-color, #007bff), 0.2);
    }
    
    .btn-primary:hover {
        background: linear-gradient(135deg, rgba(var(--theme-color, #007bff), 0.9) 0%, rgba(var(--theme-color, #007bff), 0.7) 100%);
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(var(--theme-color, #007bff), 0.3);
    }
    
    .btn-action.full {
        flex: none;
        width: 100%;
    }
    
    .btn-action svg {
        width: 14px;
        height: 14px;
    }
    
    /* No subscription content */
    .no-subscription-content {
        text-align: center;
        padding: 10px 0 20px;
    }
    
    .icon-large {
        color: rgba(var(--theme-color, #007bff), 1);
        margin-bottom: 15px;
        display: flex;
        justify-content: center;
    }
    
    .icon-large svg {
        width: 40px;
        height: 40px;
    }
    
    .no-subscription-content h5 {
        margin: 0 0 10px 0;
        font-size: 16px;
        color: #333;
        font-weight: 700;
    }
    
    .no-subscription-content .message {
        font-size: 13px;
        color: #666;
        margin-bottom: 15px;
        line-height: 1.4;
    }
    
    .benefits {
        background: #f8f9fa;
        border-radius: 8px;
        padding: 15px;
        margin: 20px 0;
    }
    
    .benefits h6 {
        margin: 0 0 10px 0;
        font-size: 14px;
        color: #333;
        font-weight: 600;
    }
    
    .benefits ul {
        list-style: none;
        padding: 0;
        margin: 0;
        text-align: left;
    }
    
    .benefits li {
        font-size: 13px;
        color: #555;
        padding: 6px 0;
        display: flex;
        align-items: center;
        gap: 8px;
    }
    
    .benefits li svg {
        color: #28a745;
        width: 12px;
        height: 12px;
        flex-shrink: 0;
    }
    
    /* Chargement */
    .menu-loading {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 40px 20px;
    }
    
    .loading-spinner {
        width: 30px;
        height: 30px;
        border: 3px solid #f3f3f3;
        border-top: 3px solid rgba(var(--theme-color, #007bff), 1);
        border-radius: 50%;
        animation: spin 1s linear infinite;
        margin-bottom: 15px;
    }
    
    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
    
    .menu-loading span {
        font-size: 14px;
        color: #666;
    }
    
    /* Modal détaillée */
    .subscription-modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 10000; /* Au-dessus de tout */
        animation: fadeIn 0.3s ease;
        padding: 20px;
        box-sizing: border-box;
        backdrop-filter: blur(2px);
        pointer-events: auto;
    }
    
    .modal-content {
        background: white;
        border-radius: 16px;
        width: 100%;
        max-width: 500px;
        max-height: 90vh;
        overflow-y: auto;
        animation: slideUp 0.3s ease;
        display: flex;
        flex-direction: column;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    }
    
    @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
    }
    
    @keyframes slideUp {
        from { transform: translateY(50px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
    }
    
    .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 20px;
        border-bottom: 1px solid #eee;
        flex-shrink: 0;
    }
    
    .modal-header h3 {
        margin: 0;
        font-size: 18px;
        font-weight: 700;
        display: flex;
        align-items: center;
        gap: 10px;
        color: #333;
    }
    
    .modal-header h3 svg {
        color: rgba(var(--theme-color, #007bff), 1);
    }
    
    .btn-close {
        background: none;
        border: none;
        cursor: pointer;
        color: #999;
        padding: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        transition: all 0.3s ease;
    }
    
    .btn-close:hover {
        background: #f8f9fa;
        color: #333;
    }
    
    .btn-close svg {
        width: 20px;
        height: 20px;
    }
    
    .modal-body {
        padding: 20px;
        flex: 1;
        overflow-y: auto;
    }
    
    .modal-plan-card {
        background: linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%);
        border-radius: 12px;
        padding: 20px;
        margin-bottom: 24px;
        border-left: 5px solid rgba(var(--theme-color, #007bff), 1);
    }
    
    .modal-plan-card.active {
        border-left-color: #28a745;
    }
    
    .modal-plan-card.expired {
        border-left-color: #dc3545;
    }
    
    .modal-plan-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 10px;
    }
    
    .modal-plan-header h4 {
        margin: 0;
        font-size: 20px;
        font-weight: 800;
        color: #333;
        flex: 1;
    }
    
    .modal-plan-price {
        font-size: 24px;
        font-weight: 800;
        color: rgba(var(--theme-color, #007bff), 1);
        white-space: nowrap;
        margin-left: 15px;
    }
    
    .modal-plan-desc {
        font-size: 14px;
        color: #666;
        margin: 0 0 15px 0;
        line-height: 1.5;
    }
    
    .modal-plan-meta {
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    
    .duration {
        font-size: 14px;
        color: #666;
        font-weight: 500;
    }
    
    .status-badge {
        font-size: 12px;
        padding: 5px 12px;
        border-radius: 12px;
        font-weight: 700;
        text-transform: uppercase;
    }
    
    .status-badge.active {
        background: rgba(40, 167, 69, 0.1);
        color: #28a745;
    }
    
    .status-badge.expired {
        background: rgba(220, 53, 69, 0.1);
        color: #dc3545;
    }
    
    .modal-stats {
        display: grid;
        gap: 16px;
        margin-bottom: 24px;
    }
    
    .modal-stat {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 16px;
        background: white;
        border: 1px solid #eee;
        border-radius: 10px;
    }
    
    .modal-stat-label {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 14px;
        color: #666;
        font-weight: 600;
    }
    
    .modal-stat-label svg {
        color: rgba(var(--theme-color, #007bff), 1);
        width: 16px;
        height: 16px;
    }
    
    .modal-stat-value {
        text-align: right;
    }
    
    .usage {
        font-size: 20px;
        font-weight: 800;
        color: #333;
        margin-bottom: 4px;
    }
    
    .current {
        color: rgba(var(--theme-color, #007bff), 1);
    }
    
    .separator {
        color: #999;
        margin: 0 5px;
    }
    
    .total {
        color: #333;
    }
    
    .remaining, .days-left {
        font-size: 12px;
        color: #666;
    }
    
    .dates {
        margin-bottom: 4px;
    }
    
    .start-date, .end-date {
        font-size: 14px;
        color: #333;
        font-weight: 500;
    }
    
    .end-date {
        color: #666;
        font-size: 13px;
    }
    
    .modal-progress {
        background: #f8f9fa;
        border-radius: 10px;
        padding: 16px;
        margin-bottom: 24px;
    }
    
    .modal-progress-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 12px;
        font-size: 14px;
        color: #333;
        font-weight: 600;
    }
    
    .modal-progress-bar {
        height: 8px;
        background: #e9ecef;
        border-radius: 4px;
        overflow: hidden;
    }
    
    .modal-progress-fill {
        height: 100%;
        background: linear-gradient(90deg, rgba(var(--theme-color, #007bff), 1), rgba(var(--theme-color, #007bff), 0.7));
        border-radius: 4px;
        transition: width 0.5s ease;
    }
    
    .modal-features h5 {
        margin: 0 0 15px 0;
        font-size: 16px;
        color: #333;
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 700;
    }
    
    .modal-features h5 svg {
        color: rgba(var(--theme-color, #007bff), 1);
    }
    
    .features-list {
        display: grid;
        gap: 12px;
    }
    
    .feature-item {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 14px;
        color: #555;
        padding: 12px;
        background: #f8f9fa;
        border-radius: 8px;
    }
    
    .feature-item svg {
        color: rgba(var(--theme-color, #007bff), 1);
        width: 14px;
        height: 14px;
        flex-shrink: 0;
    }
    
    .modal-footer {
        display: flex;
        justify-content: flex-end;
        gap: 12px;
        padding: 20px;
        border-top: 1px solid #eee;
        flex-shrink: 0;
    }
    
    .btn {
        padding: 12px 24px;
        border-radius: 10px;
        border: none;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.3s ease;
        font-size: 14px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
    }
    
    .btn-outline {
        background: white;
        border: 2px solid #ddd;
        color: #333;
    }
    
    .btn-outline:hover {
        border-color: rgba(var(--theme-color, #007bff), 1);
        color: rgba(var(--theme-color, #007bff), 1);
        transform: translateY(-2px);
    }
    
    .btn-primary {
        background: linear-gradient(135deg, rgba(var(--theme-color, #007bff), 1) 0%, rgba(var(--theme-color, #007bff), 0.8) 100%);
        color: white;
        font-weight: 700;
        box-shadow: 0 4px 15px rgba(var(--theme-color, #007bff), 0.3);
    }
    
    .btn-primary:hover {
        background: linear-gradient(135deg, rgba(var(--theme-color, #007bff), 0.9) 0%, rgba(var(--theme-color, #007bff), 0.7) 100%);
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(var(--theme-color, #007bff), 0.4);
    }
    
    /* Responsive modal */
    @media (max-width: 576px) {
        .modal-content {
            margin: 10px;
            max-height: 85vh;
        }
        
        .modal-header {
            padding: 16px;
        }
        
        .modal-body {
            padding: 16px;
        }
        
        .modal-footer {
            padding: 16px;
            flex-direction: column;
        }
        
        .btn {
            width: 100%;
            justify-content: center;
        }
    }
    
    /* Empêcher le scroll quand le menu ou la modal est ouverte */
    body.subscription-menu-open,
    body.subscription-modal-open {
        overflow: hidden;
    }
    
    /* Responsive amélioré */
    @media (max-width: 768px) {
        .stats-grid {
            grid-template-columns: 1fr;
        }
        
        .menu-actions {
            flex-direction: column;
        }
        
        .btn-action.full {
            width: 100%;
        }
        
        .subscription-menu {
            max-height: 60vh;
            overflow-y: auto;
        }
    }
    
    @media (max-width: 480px) {
        .subscription-display-btn[style*="width: 320px"] {
            width: 280px !important;
        }
        
        .modal-content {
            max-height: 80vh;
        }
        
        .modal-plan-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 10px;
        }
        
        .modal-plan-price {
            margin-left: 0;
        }
    }
    
    /* Pour les très petits écrans */
    @media (max-width: 360px) {
        .subscription-display-btn {
            right: 5px;
        }
        
        .subscription-display-btn[style*="width: 320px"] {
            width: calc(100vw - 20px) !important;
            max-width: 300px !important;
        }
        
        .menu-content {
            padding: 15px;
        }
        
        .modal-content {
            margin: 5px;
        }
    }
`;

// Initialisation
document.addEventListener('DOMContentLoaded', function() {
    // Ajouter les styles
    const styleElement = document.createElement('style');
    styleElement.textContent = subscriptionStyles;
    document.head.appendChild(styleElement);
    
    // Initialiser le gestionnaire
    window.subscriptionManager = new SubscriptionManager();
});
// Correctif : masquer les boutons flottants quand une fenetre modale est ouverte
(function () {
    if (document.getElementById('lcv-modal-fab-fix')) return;
    const st = document.createElement('style');
    st.id = 'lcv-modal-fab-fix';
    st.textContent = `
        body:has(.modal-overlay.active, .modal-overlay.show, .modal-overlay.open, .modal.show, .confirmation-modal.active) .subscription-display-btn,
        body:has(.modal-overlay.active, .modal-overlay.show, .modal-overlay.open, .modal.show, .confirmation-modal.active) .ai-search-btn,
        body.modal-open .subscription-display-btn,
        body.modal-open .ai-search-btn { display: none !important; }
    `;
    document.head.appendChild(st);
})();

/* Dock : abonnement et SIRA ouverts en feuille basse (voir lcv-dock.js) */
(function () {
    if (window.LcvDock || document.getElementById("lcv-dock-js")) return;
    var s = document.createElement("script");
    s.id = "lcv-dock-js";
    s.src = "assets/js/lcv-dock.js";
    (document.body || document.documentElement).appendChild(s);
})();
