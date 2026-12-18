class SearchManager {
    constructor() {
        this.apiUrl = 'https://api.lecoinventes.com/search.php';
        this.categoriesUrl = 'https://api.lecoinventes.com/get_categories.php';
        this.favoriteApiUrl = 'https://api.lecoinventes.com/toggle_favorite.php';
        this.imageBaseUrl = 'https://api.lecoinventes.com/images/';
        this.authStorageKey = 'lecoinventes_auth_v2';
        this.currentUserUuid = null;
        
        // Éléments DOM
        this.searchInput = document.getElementById('search-input');
        this.searchForm = document.getElementById('search-form');
        this.searchSuggestions = document.getElementById('search-suggestions');
        this.suggestionsList = document.getElementById('suggestions-list');
        this.recentSearchesList = document.getElementById('recent-searches-list');
        this.clearRecentBtn = document.getElementById('clear-recent-searches');
        this.noRecentSearches = document.getElementById('no-recent-searches');
        this.searchResultsSection = document.getElementById('search-results-section');
        this.searchResultsContainer = document.getElementById('search-results-container');
        this.searchResults = document.getElementById('search-results');
        this.resultsSkeleton = document.getElementById('results-skeleton');
        this.noResults = document.getElementById('no-results');
        this.resultsTitle = document.getElementById('results-title');
        this.resultsCount = document.getElementById('results-count');
        this.paginationContainer = document.getElementById('pagination-container');
        this.pagination = document.getElementById('pagination');
        this.activeFilters = document.getElementById('active-filters');
        this.filtersList = document.getElementById('filters-list');
        this.clearFiltersBtn = document.getElementById('clear-filters');
        this.resetSearchBtn = document.getElementById('reset-search-btn');
        this.clearSearchBtn = document.getElementById('clear-search');
        
        // Filtres
        this.filterForm = document.getElementById('filter-form');
        this.filterCategory = document.getElementById('filter-category');
        this.applyFiltersBtn = document.getElementById('apply-filters');
        this.resetFiltersBtn = document.getElementById('reset-filters');
        
        // État de la recherche
        this.currentQuery = '';
        this.currentFilters = {
            category: '',
            condition: [],
            ad_type: [],
            sort_by: 'recent',
            price_min: 0,
            price_max: 1000000,
            regions: [],
            availability: 'all'
        };
        this.currentPage = 1;
        this.totalPages = 1;
        this.totalResults = 0;
        this.categories = [];
        this.recentSearches = [];
        this.searchTimeout = null;
        this.voiceRecognition = null;
        
        // Initialiser
        this.initUserUuid();
        this.initRecentSearches();
    }

    initUserUuid() {
        try {
            const authData = JSON.parse(localStorage.getItem(this.authStorageKey) || '{}');
            if (authData.user && authData.user.uuid) {
                this.currentUserUuid = authData.user.uuid;
            } else if (authData.auth && authData.auth.user && authData.auth.user.uuid) {
                this.currentUserUuid = authData.auth.user.uuid;
            }
        } catch (error) {
            void ('Erreur lecture auth data:', error);
        }
    }

    async init() {
        void ('Initialisation du gestionnaire de recherche...');
        
        // Charger les catégories
        await this.loadCategories();
        
        // Charger les recherches récentes
        this.loadRecentSearches();
        
        // Écouter les événements
        this.setupEventListeners();
        
        // Initialiser la reconnaissance vocale
        this.initVoiceRecognition();
        
        // Vérifier s'il y a une recherche dans l'URL
        this.checkUrlParams();
    }

    setupEventListeners() {
        // Recherche en temps réel
        if (this.searchInput) {
            this.searchInput.addEventListener('input', (e) => {
                const value = e.target.value;
                this.handleSearchInput(value);
                
                if (value.trim()) {
                    this.clearSearchBtn.classList.add('show');
                    this.clearSearchBtn.style.display = 'flex';
                } else {
                    this.clearSearchBtn.classList.remove('show');
                    this.clearSearchBtn.style.display = 'none';
                }
            });
        }

        // Soumission du formulaire
        if (this.searchForm) {
            this.searchForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.performSearch();
            });
        }

        // Recherche vocale
        const voiceBtn = document.getElementById('voice-search-btn');
        if (voiceBtn) {
            voiceBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.toggleVoiceSearch();
            });
        }

        // Effacer la recherche
        if (this.clearSearchBtn) {
            this.clearSearchBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.clearSearch();
            });
        }

        // Effacer les recherches récentes
        if (this.clearRecentBtn) {
            this.clearRecentBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.clearAllRecentSearches();
            });
        }

        // Appliquer les filtres
        if (this.applyFiltersBtn) {
            this.applyFiltersBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.applyFilters();
            });
        }

        // Réinitialiser les filtres
        if (this.resetFiltersBtn) {
            this.resetFiltersBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.resetFilters();
            });
        }

        // Effacer les filtres actifs
        if (this.clearFiltersBtn) {
            this.clearFiltersBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.clearActiveFilters();
            });
        }

        // Réinitialiser la recherche
        if (this.resetSearchBtn) {
            this.resetSearchBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.resetSearch();
            });
        }

        // Fermer les suggestions en cliquant ailleurs
        document.addEventListener('click', (e) => {
            if (this.searchForm && !this.searchForm.contains(e.target) && 
                this.searchSuggestions && !this.searchSuggestions.contains(e.target)) {
                this.hideSuggestions();
            }
        });

        // Gérer les touches
        if (this.searchInput) {
            this.searchInput.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    this.hideSuggestions();
                    this.stopVoiceSearch();
                }
                if (e.key === 'Enter' && e.target === this.searchInput) {
                    e.preventDefault();
                    this.performSearch();
                }
            });
        }
    }

    initVoiceRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (SpeechRecognition) {
            this.voiceRecognition = new SpeechRecognition();
            this.voiceRecognition.lang = 'fr-FR';
            this.voiceRecognition.continuous = false;
            this.voiceRecognition.interimResults = false;
            this.voiceRecognition.maxAlternatives = 1;
            
            this.voiceRecognition.onstart = () => {
                void ('Reconnaissance vocale démarrée');
                const voiceBtn = document.getElementById('voice-search-btn');
                if (voiceBtn) {
                    voiceBtn.classList.add('recording');
                    voiceBtn.innerHTML = '<i class="iconsax" data-icon="mic-slash-2"></i>';
                }
                
                if (this.searchInput) {
                    this.searchInput.placeholder = "Parlez maintenant...";
                    this.searchInput.value = '';
                }
                
                // Afficher un indicateur visuel
                this.showVoiceIndicator();
            };
            
            this.voiceRecognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                void ('Transcription vocale:', transcript);
                
                if (this.searchInput) {
                    this.searchInput.value = transcript;
                    this.searchInput.focus();
                    
                    // Recherche automatique après 500ms
                    setTimeout(() => {
                        this.performSearch();
                    }, 500);
                }
            };
            
            this.voiceRecognition.onerror = (event) => {
                void ('Erreur reconnaissance vocale:', event.error);
                
                // Messages d'erreur conviviaux
                let errorMessage = "Erreur de reconnaissance vocale";
                switch(event.error) {
                    case 'no-speech':
                        errorMessage = "Aucune parole détectée";
                        break;
                    case 'audio-capture':
                        errorMessage = "Problème de microphone";
                        break;
                    case 'not-allowed':
                        errorMessage = "Microphone non autorisé";
                        break;
                    case 'network':
                        errorMessage = "Erreur réseau";
                        break;
                }
                
                this.showToast(errorMessage, 'error');
            };
            
            this.voiceRecognition.onend = () => {
                void ('Reconnaissance vocale terminée');
                const voiceBtn = document.getElementById('voice-search-btn');
                if (voiceBtn) {
                    voiceBtn.classList.remove('recording');
                    voiceBtn.innerHTML = '<i class="iconsax" data-icon="mic-2"></i>';
                }
                
                if (this.searchInput) {
                    this.searchInput.placeholder = "Rechercher des annonces...";
                }
                
                // Masquer l'indicateur
                this.hideVoiceIndicator();
            };
        } else {
            void ('Reconnaissance vocale non supportée');
            const voiceBtn = document.getElementById('voice-search-btn');
            if (voiceBtn) {
                voiceBtn.style.display = 'none';
            }
        }
    }

    toggleVoiceSearch() {
        if (!this.voiceRecognition) {
            this.showToast("La reconnaissance vocale n'est pas supportée sur votre navigateur", 'warning');
            return;
        }
        
        try {
            if (this.isVoiceRecognitionActive()) {
                this.stopVoiceSearch();
            } else {
                this.startVoiceSearch();
            }
        } catch (error) {
            void ('Erreur lors du toggle de la reconnaissance vocale:', error);
            this.showToast("Erreur d'accès au microphone", 'error');
        }
    }

    startVoiceSearch() {
        if (!this.voiceRecognition) return;
        
        try {
            this.voiceRecognition.start();
        } catch (error) {
            void ('Erreur démarrage reconnaissance vocale:', error);
            this.showToast("Impossible de démarrer la reconnaissance vocale", 'error');
        }
    }

    stopVoiceSearch() {
        if (!this.voiceRecognition) return;
        
        try {
            this.voiceRecognition.stop();
        } catch (error) {
            void ('Erreur arrêt reconnaissance vocale:', error);
        }
    }

    isVoiceRecognitionActive() {
        return this.voiceRecognition && this.voiceRecognition.continuous;
    }

    showVoiceIndicator() {
        // Créer un indicateur visuel de reconnaissance vocale
        const indicator = document.createElement('div');
        indicator.id = 'voice-indicator';
        indicator.className = 'voice-indicator';
        indicator.innerHTML = `
            <div class="voice-pulse"></div>
            <div class="voice-text">Parlez maintenant...</div>
        `;
        document.body.appendChild(indicator);
        
        // Style pour l'indicateur
        const style = document.createElement('style');
        style.textContent = `
            .voice-indicator {
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(0, 49, 83, 0.95);
                color: white;
                padding: 20px;
                border-radius: 12px;
                z-index: 9999;
                text-align: center;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
            }
            .voice-pulse {
                width: 60px;
                height: 60px;
                border-radius: 50%;
                background: rgba(220, 53, 69, 0.7);
                margin: 0 auto 15px;
                animation: pulse 1.5s infinite;
            }
            .voice-text {
                font-size: 16px;
                font-weight: 500;
            }
            @keyframes pulse {
                0% { transform: scale(0.8); opacity: 0.7; }
                50% { transform: scale(1); opacity: 1; }
                100% { transform: scale(0.8); opacity: 0.7; }
            }
        `;
        document.head.appendChild(style);
    }

    hideVoiceIndicator() {
        const indicator = document.getElementById('voice-indicator');
        if (indicator) {
            indicator.remove();
        }
    }

    showToast(message, type = 'info') {
        // Supprimer les anciens toasts
        const oldToast = document.querySelector('.search-toast');
        if (oldToast) {
            oldToast.remove();
        }
        
        // Créer le toast
        const toast = document.createElement('div');
        toast.className = `search-toast search-toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <i class="iconsax" data-icon="${this.getToastIcon(type)}"></i>
                <span>${message}</span>
            </div>
        `;
        document.body.appendChild(toast);
        
        // Style pour le toast
        const style = document.createElement('style');
        style.textContent = `
            .search-toast {
                position: fixed;
                top: 100px;
                left: 50%;
                transform: translateX(-50%) translateY(-20px);
                background: white;
                padding: 12px 20px;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                z-index: 9999;
                animation: toastSlideIn 0.3s ease forwards;
                border-left: 4px solid #003153;
                min-width: 280px;
                max-width: 90%;
            }
            .search-toast-error {
                border-left-color: #dc3545;
            }
            .search-toast-warning {
                border-left-color: #ffc107;
            }
            .search-toast-success {
                border-left-color: #28a745;
            }
            .toast-content {
                display: flex;
                align-items: center;
                gap: 10px;
            }
            .toast-content i {
                font-size: 18px;
            }
            .search-toast-error .toast-content i {
                color: #dc3545;
            }
            .search-toast-warning .toast-content i {
                color: #ffc107;
            }
            .search-toast-success .toast-content i {
                color: #28a745;
            }
            .search-toast .toast-content span {
                font-size: 14px;
                color: #333;
            }
            @keyframes toastSlideIn {
                to {
                    transform: translateX(-50%) translateY(0);
                    opacity: 1;
                }
            }
        `;
        document.head.appendChild(style);
        
        // Supprimer après 3 secondes
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(-50%) translateY(-20px)';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.remove();
                }
            }, 300);
        }, 3000);
    }

    getToastIcon(type) {
        switch(type) {
            case 'error': return 'x-circle';
            case 'warning': return 'warning-triangle';
            case 'success': return 'tick-circle';
            default: return 'info-circle';
        }
    }

    async loadCategories() {
        try {
            const response = await fetch(this.categoriesUrl);
            const data = await response.json();
            
            if (data.success && data.categories) {
                this.categories = data.categories;
                
                // Remplir le select des catégories
                if (this.filterCategory) {
                    this.filterCategory.innerHTML = '<option value="">Toutes les catégories</option>';
                    this.categories.forEach(category => {
                        const option = document.createElement('option');
                        option.value = category.uuid;
                        option.textContent = category.name;
                        this.filterCategory.appendChild(option);
                    });
                }
            }
        } catch (error) {
            void ('Erreur lors du chargement des catégories:', error);
        }
    }

    initRecentSearches() {
        const stored = localStorage.getItem('recent_searches');
        if (stored) {
            try {
                this.recentSearches = JSON.parse(stored);
            } catch (e) {
                this.recentSearches = [];
            }
        }
    }

    saveRecentSearches() {
        localStorage.setItem('recent_searches', JSON.stringify(this.recentSearches));
    }

    loadRecentSearches() {
        if (!this.recentSearchesList) return;
        
        if (this.recentSearches.length === 0) {
            if (this.noRecentSearches) this.noRecentSearches.style.display = 'block';
            if (this.clearRecentBtn) this.clearRecentBtn.style.display = 'none';
            return;
        }
        
        if (this.noRecentSearches) this.noRecentSearches.style.display = 'none';
        if (this.clearRecentBtn) this.clearRecentBtn.style.display = 'block';
        
        this.recentSearchesList.innerHTML = '';
        this.recentSearches.forEach((search, index) => {
            const li = document.createElement('li');
            li.className = 'search-item';
            li.innerHTML = `
                <i class="iconsax" data-icon="history"></i>
                <span class="text">${this.escapeHtml(search)}</span>
                <button class="remove" data-index="${index}">
                    <i class="iconsax" data-icon="x-circle"></i>
                </button>
            `;
            
            li.addEventListener('click', (e) => {
                if (!e.target.closest('.remove')) {
                    if (this.searchInput) this.searchInput.value = search;
                    this.performSearch();
                }
            });
            
            const removeBtn = li.querySelector('.remove');
            removeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.removeRecentSearch(index);
            });
            
            this.recentSearchesList.appendChild(li);
        });
    }

    addRecentSearch(query) {
        if (!query.trim()) return;
        
        this.recentSearches = this.recentSearches.filter(s => s.toLowerCase() !== query.toLowerCase());
        this.recentSearches.unshift(query.trim());
        
        if (this.recentSearches.length > 10) {
            this.recentSearches = this.recentSearches.slice(0, 10);
        }
        
        this.saveRecentSearches();
        this.loadRecentSearches();
    }

    removeRecentSearch(index) {
        this.recentSearches.splice(index, 1);
        this.saveRecentSearches();
        this.loadRecentSearches();
    }

    clearAllRecentSearches() {
        this.recentSearches = [];
        this.saveRecentSearches();
        this.loadRecentSearches();
        this.showToast('Historique effacé', 'success');
    }

    handleSearchInput(value) {
        const query = value.trim();
        
        if (query) {
            if (this.clearSearchBtn) {
                this.clearSearchBtn.classList.add('show');
                this.clearSearchBtn.style.display = 'flex';
            }
        } else {
            if (this.clearSearchBtn) {
                this.clearSearchBtn.classList.remove('show');
                this.clearSearchBtn.style.display = 'none';
            }
            this.hideSuggestions();
            return;
        }
        
        clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(() => {
            this.showSuggestions(query);
        }, 300);
    }

    async showSuggestions(query) {
        if (!query || query.length < 2) {
            this.hideSuggestions();
            return;
        }
        
        try {
            const recentMatches = this.recentSearches.filter(search =>
                search.toLowerCase().includes(query.toLowerCase())
            ).slice(0, 5);
            
            const categoryMatches = this.categories.filter(category =>
                category.name.toLowerCase().includes(query.toLowerCase())
            ).slice(0, 5);
            
            if (!this.suggestionsList) return;
            
            this.suggestionsList.innerHTML = '';
            
            if (recentMatches.length > 0) {
                recentMatches.forEach(search => {
                    const item = document.createElement('div');
                    item.className = 'suggestion-item';
                    item.innerHTML = `
                        <i class="iconsax" data-icon="history"></i>
                        <span>${this.escapeHtml(search)}</span>
                    `;
                    item.addEventListener('click', () => {
                        if (this.searchInput) this.searchInput.value = search;
                        this.performSearch();
                    });
                    this.suggestionsList.appendChild(item);
                });
            }
            
            if (categoryMatches.length > 0) {
                categoryMatches.forEach(category => {
                    const item = document.createElement('div');
                    item.className = 'suggestion-item';
                    item.innerHTML = `
                        <i class="iconsax" data-icon="grid-apps"></i>
                        <span>${this.escapeHtml(category.name)}</span>
                        <span class="badge">Catégorie</span>
                    `;
                    item.addEventListener('click', () => {
                        if (this.searchInput) this.searchInput.value = category.name;
                        this.currentFilters.category = category.uuid;
                        this.performSearch();
                    });
                    this.suggestionsList.appendChild(item);
                });
            }
            
            const currentItem = document.createElement('div');
            currentItem.className = 'suggestion-item search-all';
            currentItem.innerHTML = `
                <i class="iconsax" data-icon="search-normal-2"></i>
                <span>Rechercher "${this.escapeHtml(query)}"</span>
            `;
            currentItem.addEventListener('click', () => {
                this.performSearch();
            });
            this.suggestionsList.appendChild(currentItem);
            
            if (this.searchSuggestions) {
                this.searchSuggestions.style.display = 'block';
            }
            
        } catch (error) {
            void ('Erreur lors de la génération des suggestions:', error);
        }
    }

    hideSuggestions() {
        if (this.searchSuggestions) {
            this.searchSuggestions.style.display = 'none';
        }
    }

    clearSearch() {
        this.stopVoiceSearch();
        
        if (this.searchInput) {
            this.searchInput.value = '';
            if (this.clearSearchBtn) {
                this.clearSearchBtn.classList.remove('show');
                this.clearSearchBtn.style.display = 'none';
            }
        }
        this.hideSuggestions();
        
        if (this.searchResultsSection) {
            this.searchResultsSection.style.display = 'none';
        }
        
        if (this.searchResultsContainer) {
            this.searchResultsContainer.style.display = 'none';
        }
        
        this.showToast('Recherche effacée', 'success');
    }

    resetSearch() {
        this.clearSearch();
        this.stopVoiceSearch();
        this.currentFilters = {
            category: '',
            condition: [],
            ad_type: [],
            sort_by: 'recent',
            price_min: 0,
            price_max: 1000000,
            regions: [],
            availability: 'all'
        };
        this.updateActiveFilters();
        this.showToast('Recherche réinitialisée', 'success');
    }

    async performSearch() {
        const query = this.searchInput ? this.searchInput.value.trim() : '';
        if (!query) {
            this.showToast('Veuillez saisir un terme de recherche', 'warning');
            return;
        }
        
        this.currentQuery = query;
        this.addRecentSearch(query);
        this.hideSuggestions();
        this.stopVoiceSearch();
        
        // Afficher la section résultats
        if (this.searchResultsSection) {
            this.searchResultsSection.style.display = 'block';
        }
        
        if (this.searchResultsContainer) {
            this.searchResultsContainer.style.display = 'none';
        }
        
        if (this.noResults) {
            this.noResults.style.display = 'none';
        }
        
        if (this.resultsSkeleton) {
            this.resultsSkeleton.style.display = 'block';
        }
        
        if (this.resultsTitle) {
            this.resultsTitle.textContent = `Résultats pour "${query}"`;
        }
        
        this.updateUrlParams();
        await this.executeSearch();
    }

    async executeSearch(page = 1) {
        this.currentPage = page;
        
        try {
            const params = new URLSearchParams({
                q: this.currentQuery,
                page: page,
                limit: 12
            });
            
            if (this.currentFilters.category) {
                params.append('category_uuid', this.currentFilters.category);
            }
            
            if (this.currentFilters.condition.length > 0) {
                params.append('condition', this.currentFilters.condition.join(','));
            }
            
            if (this.currentFilters.ad_type.length > 0) {
                params.append('ad_type', this.currentFilters.ad_type.join(','));
            }
            
            params.append('sort_by', this.currentFilters.sort_by);
            params.append('price_min', this.currentFilters.price_min);
            params.append('price_max', this.currentFilters.price_max);
            
            if (this.currentFilters.regions.length > 0) {
                params.append('region', this.currentFilters.regions.join(','));
            }
            
            params.append('availability', this.currentFilters.availability);
            
            void ('Recherche avec paramètres:', params.toString());
            
            const response = await fetch(`${this.apiUrl}?${params.toString()}`);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (this.resultsSkeleton) {
                this.resultsSkeleton.style.display = 'none';
            }
            
            if (data.success && data.listings && data.listings.length > 0) {
                this.totalResults = data.total || data.listings.length;
                this.totalPages = data.total_pages || 1;
                
                this.displayResults(data.listings);
                this.updateResultsInfo();
                this.updatePagination();
                
                if (this.searchResultsContainer) {
                    this.searchResultsContainer.style.display = 'block';
                }
                
                if (this.noResults) {
                    this.noResults.style.display = 'none';
                }
                
                this.showToast(`${this.totalResults} résultat${this.totalResults > 1 ? 's' : ''} trouvé${this.totalResults > 1 ? 's' : ''}`, 'success');
            } else {
                this.showEmptyResults();
            }
            
        } catch (error) {
            void ('Erreur lors de la recherche:', error);
            this.showErrorResults(error);
        }
    }

    displayResults(listings) {
        if (!this.searchResults) return;
        
        this.searchResults.innerHTML = '';
        
        // Ajouter un délai d'animation pour chaque carte
        listings.forEach((listing, index) => {
            setTimeout(() => {
                const card = this.createListingCard(listing, 'search');
                if (card) {
                    card.style.animationDelay = `${index * 0.05}s`;
                    this.searchResults.appendChild(card);
                }
            }, 10);
        });
    }

    createListingCard(listing, type) {
        const listingUuid = listing.uuid || listing.listing_uuid;
        const productUrl = `product-details.html?id=${listingUuid}`;
        
        let imageUrl = listing.image_url || listing.main_image;
        let hasImage = false;
        
        if (imageUrl && imageUrl !== 'null' && imageUrl.trim() !== '') {
            if (!imageUrl.startsWith('http') && !imageUrl.startsWith('data:')) {
                const cleanImagePath = imageUrl.startsWith('/') ? imageUrl.substring(1) : imageUrl;
                imageUrl = this.imageBaseUrl + cleanImagePath;
            }
            hasImage = true;
        }
        
        const starsHtml = this.generateStarsHtml(listing);
        const badgeHtml = this.generateBadgeHtml(listing, type);
        const priceDisplay = this.getPriceDisplay(listing);
        const viewsCount = listing.views_count || 0;
        const typeBadges = this.generateTypeBadges(listing);
        
        const showcase = document.createElement('div');
        showcase.className = 'showcase';
        
        showcase.innerHTML = `
            <div class="showcase-banner">
                ${hasImage ? `
                    <img src="${imageUrl}" 
                         alt="${this.escapeHtml(listing.title)}" 
                         class="product-img default" 
                         width="200"
                         height="200"
                         loading="lazy"
                         onerror="this.parentElement.innerHTML='<div class=no-image-placeholder><i class=iconsax icon-name=picture></i></div>'">
                    <img src="${imageUrl}" 
                         alt="${this.escapeHtml(listing.title)}" 
                         class="product-img hover" 
                         width="200"
                         height="200"
                         loading="lazy"
                         onerror="this.style.display='none'">
                ` : `
                    <div class="no-image-placeholder">
                        <i class="iconsax" icon-name="picture"></i>
                    </div>
                `}

                ${badgeHtml}

                <div class="showcase-actions">
                    <button class="btn-action btn-heart" data-listing-uuid="${listingUuid}" title="Ajouter aux favoris">
                        <i class="iconsax" icon-name="heart-add"></i>
                    </button>
                    <a href="${productUrl}" class="btn-action btn-eye" title="Voir l'annonce">
                        <i class="iconsax" icon-name="eye"></i>
                    </a>
                </div>
            </div>

            <div class="showcase-content">
                <a href="${productUrl}" class="showcase-category">${this.escapeHtml(listing.category_name || 'catégorie')}</a>
                <a href="${productUrl}">
                    <h3 class="showcase-title">${this.escapeHtml(listing.title)}</h3>
                </a>

                ${typeBadges}

                <div class="showcase-meta">
                    <div class="showcase-views">
                        <i class="iconsax" icon-name="eye"></i>
                        <span>${viewsCount.toLocaleString()}</span>
                    </div>
                    <div class="showcase-time">
                        <i class="iconsax" icon-name="calendar-1"></i>
                        <span>${this.formatDate(listing.created_at)}</span>
                    </div>
                </div>

                ${starsHtml}

                <div class="price-box">
                    ${priceDisplay}
                </div>
                
                <a href="${productUrl}" class="view-button">
                    <i class="iconsax" icon-name="shopping-cart"></i>
                    Voir l'annonce
                </a>
            </div>
        `;
        
        // Gestion des clics sur la carte
        showcase.addEventListener('click', (e) => {
            // Ne pas rediriger si on clique sur les boutons d'action ou le bouton voir
            if (!e.target.closest('.btn-action') && !e.target.closest('.view-button')) {
                window.location.href = productUrl;
            }
        });
        
        const heartBtn = showcase.querySelector('.btn-heart');
        const eyeBtn = showcase.querySelector('.btn-eye');
        
        if (heartBtn) {
            heartBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.toggleFavorite(heartBtn, listingUuid, listing.title);
            });
        }
        
        if (eyeBtn) {
            eyeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                // Le lien <a> fait déjà la redirection
            });
        }
        
        if (this.currentUserUuid && heartBtn) {
            this.checkFavorite(heartBtn, listingUuid);
        }
        
        return showcase;
    }

    generateTypeBadges(listing) {
        let badges = [];
        
        if (listing.ad_type) {
            let badgeText = '';
            
            switch(listing.ad_type) {
                case 'SELL':
                    badgeText = 'À vendre';
                    break;
                case 'RENT':
                    badgeText = 'À louer';
                    break;
                case 'EXCHANGE':
                    badgeText = 'Échange';
                    break;
                case 'SERVICE':
                    badgeText = 'Service';
                    break;
                default:
                    badgeText = listing.ad_type;
            }
            
            badges.push(`<span class="listing-type-badge">${badgeText}</span>`);
        }
        
        if (listing.delivery_status && listing.delivery_status !== 'NOT_APPLICABLE') {
            let badgeText = '';
            
            switch(listing.delivery_status) {
                case 'PICKUP_ONLY':
                    badgeText = 'Retrait';
                    break;
                case 'DELIVERY_AVAILABLE':
                case 'DELIVERY_ONLY':
                    badgeText = 'Livraison';
                    break;
                default:
                    badgeText = listing.delivery_status;
            }
            
            badges.push(`<span class="listing-type-badge">${badgeText}</span>`);
        }
        
        if (badges.length > 0) {
            return `<div class="listing-types">${badges.join('')}</div>`;
        }
        return '';
    }

    async toggleFavorite(element, listingUuid, listingTitle = '') {
        if (!this.currentUserUuid) {
            this.showToast('Connectez-vous pour ajouter aux favoris', 'warning');
            return;
        }
        
        const icon = element.querySelector('i');
        const isCurrentlyFavorite = icon.getAttribute('icon-name') === 'heart-tag';
        
        try {
            const response = await fetch(this.favoriteApiUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_uuid: this.currentUserUuid,
                    listing_uuid: listingUuid,
                    action: isCurrentlyFavorite ? 'remove' : 'add'
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                if (isCurrentlyFavorite) {
                    icon.setAttribute('icon-name', 'heart-add');
                    element.classList.remove('favorited');
                    this.showToast(`Retiré des favoris`, 'success');
                } else {
                    icon.setAttribute('icon-name', 'heart-tag');
                    element.classList.add('favorited');
                    this.showToast(`Ajouté aux favoris`, 'success');
                }
                
                // Animation de feedback
                element.style.transform = 'scale(1.2)';
                setTimeout(() => {
                    element.style.transform = 'scale(1)';
                }, 200);
            } else {
                this.showToast(result.message || 'Erreur lors de l\'ajout aux favoris', 'error');
            }
        } catch (error) {
            void ('Erreur toggle favoris:', error);
            this.showToast('Erreur de connexion', 'error');
        }
    }

    async checkFavorite(element, listingUuid) {
        if (!this.currentUserUuid) return;
        
        try {
            const response = await fetch(
                `${this.favoriteApiUrl}?user_uuid=${this.currentUserUuid}&listing_uuid=${listingUuid}&action=check`
            );
            const data = await response.json();
            
            if (data.success && data.is_favorite) {
                const icon = element.querySelector('i');
                icon.setAttribute('icon-name', 'heart-tag');
                element.classList.add('favorited');
            }
        } catch (error) {
            void ('Erreur vérification favoris:', error);
        }
    }

    generateStarsHtml(listing) {
        const rating = listing.average_rating || this.calculateRating(listing);
        const reviewCount = listing.review_count || 0;
        
        if (reviewCount === 0) return '';
        
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        let html = '';
        
        for (let i = 1; i <= 5; i++) {
            if (i <= fullStars) {
                html += '<i class="iconsax" icon-name="star"></i>';
            } else if (i === fullStars + 1 && hasHalfStar) {
                html += '<i class="iconsax" icon-name="star"></i>';
            } else {
                html += '<i class="iconsax" icon-name="star" style="opacity:.25"></i>';
            }
        }
        
        return `<div class="showcase-rating">${html}</div>`;
    }

    calculateRating(listing) {
        const views = listing.views_count || 0;
        const conv = listing.conversations_count || 0;
        const trans = listing.transactions_count || 0;
        const favoriteCount = listing.favorite_count || 0;
        
        let rating = 3.0;
        
        if (views > 100) rating += 0.5;
        if (views > 500) rating += 0.5;
        if (conv > 5) rating += 0.5;
        if (trans > 0) rating += 0.5;
        if (favoriteCount > 0) rating += (favoriteCount * 0.1);
        
        return Math.min(rating, 5);
    }

    generateBadgeHtml(listing, type) {
        let badgeText = '';
        let badgeClass = 'showcase-badge';
        
        if (type === 'search') {
            if (listing.transactions_count > 5) {
                badgeText = 'TOP VENTE';
                badgeClass += ' angle black';
            } else if (listing.favorite_count > 20) {
                badgeText = 'POPULAIRE';
                badgeClass += ' pink';
            } else if (listing.promotion_type === 'HIGHLIGHTED') {
                badgeText = 'EN VEDETTE';
                badgeClass += ' angle pink';
            }
        }
        
        if (listing.promotion_type) {
            switch(listing.promotion_type) {
                case 'HIGHLIGHT':
                    badgeText = 'EN VEDETTE';
                    badgeClass += ' pink';
                    break;
                case 'FLASH':
                    badgeText = 'FLASH';
                    badgeClass += ' orange';
                    break;
                case 'REDUCTION':
                    const discount = listing.discount_value || 0;
                    badgeText = `-${Math.round(discount)}%`;
                    badgeClass += ' orange';
                    break;
            }
        }
        
        return badgeText ? `<p class="${badgeClass}">${badgeText}</p>` : '';
    }

    getPriceDisplay(listing) {
        let finalPrice = listing.price;
        let originalPrice = null;
        
        if (listing.discount_type && listing.discount_value && listing.promotion_type) {
            if (listing.discount_type === 'PERCENTAGE' && listing.price) {
                originalPrice = listing.price;
                finalPrice = listing.price * (1 - (listing.discount_value / 100));
            } else if (listing.discount_type === 'FIXED' && listing.price) {
                originalPrice = listing.price;
                finalPrice = listing.price - listing.discount_value;
            }
        }
        
        if (finalPrice && finalPrice > 0) {
            const formattedFinal = this.formatPrice(finalPrice, listing.currency);
            
            if (originalPrice && originalPrice > finalPrice) {
                const formattedOriginal = this.formatPrice(originalPrice, listing.currency);
                return `
                    <span class="price-tag discount">${formattedFinal}</span>
                    <span class="price-original">${formattedOriginal}</span>
                `;
            }
            return `<span class="price-tag">${formattedFinal}</span>`;
        }
        
        if (listing.price_min && listing.price_max) {
            const formattedMin = this.formatPrice(listing.price_min, listing.currency);
            const formattedMax = this.formatPrice(listing.price_max, listing.currency);
            return `<span class="price-tag">${formattedMin} - ${formattedMax}</span>`;
        }
        
        return '<span class="price-tag">Prix sur demande</span>';
    }

    formatPrice(price, currency = 'FCFA') {
        if (!price) return '';
        const roundedPrice = Math.round(price);
        return `${roundedPrice.toLocaleString('fr-FR', { useGrouping: true, minimumFractionDigits: 0 }).replace(/,/g, '.')} ${currency}`;
    }

    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        
        if (diffDays === 0) return "Aujourd'hui";
        if (diffDays === 1) return "Hier";
        if (diffDays < 7) return `Il y a ${diffDays} jours`;
        if (diffDays < 30) return `Il y a ${Math.floor(diffDays / 7)} semaines`;
        
        return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    }

    updateResultsInfo() {
        if (this.resultsCount) {
            this.resultsCount.textContent = `${this.totalResults} résultat${this.totalResults > 1 ? 's' : ''}`;
        }
    }

    updatePagination() {
        if (!this.paginationContainer || !this.pagination) return;
        
        if (this.totalPages <= 1) {
            this.paginationContainer.style.display = 'none';
            return;
        }
        
        this.paginationContainer.style.display = 'block';
        this.pagination.innerHTML = '';
        
        // Page précédente
        const prevLi = document.createElement('li');
        prevLi.className = `page-item ${this.currentPage === 1 ? 'disabled' : ''}`;
        prevLi.innerHTML = '<a class="page-link" href="#" aria-label="Previous">&laquo;</a>';
        if (this.currentPage > 1) {
            prevLi.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.executeSearch(this.currentPage - 1);
            });
        }
        this.pagination.appendChild(prevLi);
        
        // Pages
        const maxVisible = 5;
        let startPage = Math.max(1, this.currentPage - Math.floor(maxVisible / 2));
        let endPage = Math.min(this.totalPages, startPage + maxVisible - 1);
        
        if (endPage - startPage + 1 < maxVisible) {
            startPage = Math.max(1, endPage - maxVisible + 1);
        }
        
        for (let i = startPage; i <= endPage; i++) {
            const pageLi = document.createElement('li');
            pageLi.className = `page-item ${i === this.currentPage ? 'active' : ''}`;
            pageLi.innerHTML = `<a class="page-link" href="#">${i}</a>`;
            pageLi.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (i !== this.currentPage) {
                    this.executeSearch(i);
                }
            });
            this.pagination.appendChild(pageLi);
        }
        
        // Page suivante
        const nextLi = document.createElement('li');
        nextLi.className = `page-item ${this.currentPage === this.totalPages ? 'disabled' : ''}`;
        nextLi.innerHTML = '<a class="page-link" href="#" aria-label="Next">&raquo;</a>';
        if (this.currentPage < this.totalPages) {
            nextLi.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.executeSearch(this.currentPage + 1);
            });
        }
        this.pagination.appendChild(nextLi);
    }

    applyFilters() {
        // Catégorie
        if (this.filterCategory) {
            this.currentFilters.category = this.filterCategory.value;
        }
        
        // État
        this.currentFilters.condition = [];
        if (document.getElementById('condition-new')?.checked) this.currentFilters.condition.push('NEW');
        if (document.getElementById('condition-used')?.checked) this.currentFilters.condition.push('USED');
        if (document.getElementById('condition-refurbished')?.checked) this.currentFilters.condition.push('REFURBISHED');
        
        // Type d'annonce
        this.currentFilters.ad_type = [];
        if (document.getElementById('type-sell')?.checked) this.currentFilters.ad_type.push('SELL');
        if (document.getElementById('type-rent')?.checked) this.currentFilters.ad_type.push('RENT');
        if (document.getElementById('type-exchange')?.checked) this.currentFilters.ad_type.push('EXCHANGE');
        if (document.getElementById('type-service')?.checked) this.currentFilters.ad_type.push('SERVICE');
        
        // Tri
        const sortRadios = document.querySelectorAll('input[name="sort-by"]:checked');
        if (sortRadios.length > 0) {
            this.currentFilters.sort_by = sortRadios[0].value;
        }
        
        // Prix
        const fromInput = document.getElementById('fromInput');
        const toInput = document.getElementById('toInput');
        if (fromInput && toInput) {
            this.currentFilters.price_min = parseInt(fromInput.value) || 0;
            this.currentFilters.price_max = parseInt(toInput.value) || 1000000;
        }
        
        // Régions
        this.currentFilters.regions = [];
        const regionCheckboxes = document.querySelectorAll('#region-filter input[type="checkbox"]:checked');
        regionCheckboxes.forEach(checkbox => {
            this.currentFilters.regions.push(checkbox.value);
        });
        
        // Disponibilité
        const availabilityRadio = document.querySelector('input[name="availability"]:checked');
        if (availabilityRadio) {
            this.currentFilters.availability = availabilityRadio.value;
        }
        
        this.updateActiveFilters();
        
        if (this.currentQuery) {
            this.executeSearch(1);
            this.showToast('Filtres appliqués', 'success');
        } else {
            this.showToast('Filtres sauvegardés', 'success');
        }
    }

    resetFilters() {
        if (this.filterForm) {
            this.filterForm.reset();
        }
        
        if (document.getElementById('sort-recent')) {
            document.getElementById('sort-recent').checked = true;
        }
        
        if (document.getElementById('availability-all')) {
            document.getElementById('availability-all').checked = true;
        }
        
        this.currentFilters = {
            category: '',
            condition: [],
            ad_type: [],
            sort_by: 'recent',
            price_min: 0,
            price_max: 1000000,
            regions: [],
            availability: 'all'
        };
        
        this.updateActiveFilters();
        this.showToast('Filtres réinitialisés', 'success');
    }

    updateActiveFilters() {
        if (!this.activeFilters || !this.filtersList) return;
        
        const activeFilters = [];
        
        // Catégorie
        if (this.currentFilters.category) {
            const category = this.categories.find(c => c.uuid === this.currentFilters.category);
            if (category) {
                activeFilters.push({
                    type: 'category',
                    label: `Catégorie: ${category.name}`,
                    value: this.currentFilters.category
                });
            }
        }
        
        // État
        if (this.currentFilters.condition.length > 0) {
            const labels = this.currentFilters.condition.map(c => {
                switch(c) {
                    case 'NEW': return 'Neuf';
                    case 'USED': return 'Occasion';
                    case 'REFURBISHED': return 'Reconditionné';
                    default: return c;
                }
            });
            activeFilters.push({
                type: 'condition',
                label: `État: ${labels.join(', ')}`,
                value: this.currentFilters.condition.join(',')
            });
        }
        
        // Type
        if (this.currentFilters.ad_type.length > 0) {
            const labels = this.currentFilters.ad_type.map(t => {
                switch(t) {
                    case 'SELL': return 'Vente';
                    case 'RENT': return 'Location';
                    case 'EXCHANGE': return 'Échange';
                    case 'SERVICE': return 'Service';
                    default: return t;
                }
            });
            activeFilters.push({
                type: 'ad_type',
                label: `Type: ${labels.join(', ')}`,
                value: this.currentFilters.ad_type.join(',')
            });
        }
        
        // Prix
        if (this.currentFilters.price_min > 0 || this.currentFilters.price_max < 1000000) {
            activeFilters.push({
                type: 'price',
                label: `Prix: ${this.currentFilters.price_min.toLocaleString()} - ${this.currentFilters.price_max.toLocaleString()} FCFA`,
                value: `${this.currentFilters.price_min}-${this.currentFilters.price_max}`
            });
        }
        
        // Régions
        if (this.currentFilters.regions.length > 0) {
            activeFilters.push({
                type: 'region',
                label: `Région: ${this.currentFilters.regions.join(', ')}`,
                value: this.currentFilters.regions.join(',')
            });
        }
        
        if (activeFilters.length > 0) {
            this.activeFilters.style.display = 'block';
            this.filtersList.innerHTML = '';
            
            activeFilters.forEach(filter => {
                const tag = document.createElement('div');
                tag.className = 'filter-tag';
                tag.innerHTML = `
                    ${filter.label}
                    <i class="iconsax" data-icon="x-circle" data-type="${filter.type}" data-value="${filter.value}"></i>
                `;
                
                tag.querySelector('i').addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    this.removeFilter(filter.type, filter.value);
                });
                
                this.filtersList.appendChild(tag);
            });
        } else {
            this.activeFilters.style.display = 'none';
        }
    }

    removeFilter(type, value) {
        switch(type) {
            case 'category':
                this.currentFilters.category = '';
                if (this.filterCategory) this.filterCategory.value = '';
                break;
            case 'condition':
                this.currentFilters.condition = [];
                document.querySelectorAll('input[name^="condition"]').forEach(cb => cb.checked = false);
                break;
            case 'ad_type':
                this.currentFilters.ad_type = [];
                document.querySelectorAll('input[name^="type-"]').forEach(cb => cb.checked = false);
                break;
            case 'price':
                this.currentFilters.price_min = 0;
                this.currentFilters.price_max = 1000000;
                const fromInput = document.getElementById('fromInput');
                const toInput = document.getElementById('toInput');
                if (fromInput && toInput) {
                    fromInput.value = 0;
                    toInput.value = 1000000;
                }
                break;
            case 'region':
                this.currentFilters.regions = [];
                document.querySelectorAll('#region-filter input[type="checkbox"]').forEach(cb => cb.checked = false);
                break;
        }
        
        this.updateActiveFilters();
        
        if (this.currentQuery) {
            this.executeSearch(1);
            this.showToast('Filtre retiré', 'success');
        }
    }

    clearActiveFilters() {
        this.resetFilters();
        this.updateActiveFilters();
        
        if (this.currentQuery) {
            this.executeSearch(1);
        }
    }

    checkUrlParams() {
        const urlParams = new URLSearchParams(window.location.search);
        const query = urlParams.get('q');
        
        if (query && this.searchInput) {
            this.searchInput.value = query;
            this.performSearch();
        }
    }

    updateUrlParams() {
        const params = new URLSearchParams();
        if (this.currentQuery) {
            params.set('q', this.currentQuery);
        }
        
        const newUrl = `${window.location.pathname}?${params.toString()}`;
        window.history.pushState({}, '', newUrl);
    }

    showEmptyResults() {
        if (this.searchResultsContainer) {
            this.searchResultsContainer.style.display = 'block';
        }
        
        if (this.noResults) {
            this.noResults.style.display = 'block';
            this.noResults.innerHTML = `
                <div class="no-results-icon">
                    <i class="iconsax" data-icon="search-normal-2" style="font-size: 64px; color: rgba(153, 153, 153, 0.5);"></i>
                </div>
                <h4 class="mt-3">Aucun résultat trouvé</h4>
                <p class="text-muted">Essayez avec d'autres mots-clés ou modifiez vos filtres.</p>
                <button class="btn theme-btn mt-3" onclick="searchManager.resetFilters()">Réinitialiser les filtres</button>
            `;
        }
        
        if (this.searchResults) {
            this.searchResults.innerHTML = '';
        }
        
        if (this.paginationContainer) {
            this.paginationContainer.style.display = 'none';
        }
        
        if (this.resultsCount) {
            this.resultsCount.textContent = '0 résultats';
        }
        
        this.showToast('Aucun résultat trouvé', 'warning');
    }

    showErrorResults(error) {
        if (this.resultsSkeleton) {
            this.resultsSkeleton.style.display = 'none';
        }
        
        if (this.noResults) {
            this.noResults.style.display = 'block';
            this.noResults.innerHTML = `
                <div class="no-results-icon">
                    <i class="iconsax" data-icon="x-circle" style="font-size: 64px; color: rgba(220, 53, 69, 0.5);"></i>
                </div>
                <h4 class="mt-3">Erreur de connexion</h4>
                <p class="text-muted">Impossible de charger les résultats. Vérifiez votre connexion internet.</p>
                <button class="btn theme-btn mt-3" onclick="searchManager.executeSearch(${this.currentPage})">Réessayer</button>
            `;
        }
        
        if (this.searchResults) {
            this.searchResults.innerHTML = '';
        }
        
        if (this.paginationContainer) {
            this.paginationContainer.style.display = 'none';
        }
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
}

// Initialiser le gestionnaire de recherche
document.addEventListener('DOMContentLoaded', () => {
    window.searchManager = new SearchManager();
    window.searchManager.init();
});
/* ===== JAGO : pastille sur les cartes des biens confies a Le Coin Ventes ===== */
(function () {
    if (window.__jagoFlagInstalled) return;
    window.__jagoFlagInstalled = true;

    var API = 'https://api.lecoinventes.com/jago.php';
    var PHONE_LABEL = '71 00 71 59';
    var known = {};
    var waiting = {};
    var timer = null;

    function injectStyle() {
        if (document.getElementById('jago-flag-style')) return;
        var st = document.createElement('style');
        st.id = 'jago-flag-style';
        st.textContent =
            '.jago-card-badge{position:absolute;left:8px;bottom:8px;z-index:3;display:inline-flex;align-items:center;gap:5px;' +
            'padding:3px 9px 3px 5px;border-radius:999px;background:#fff;color:rgb(var(--theme-color,0,49,83));font-size:11px;font-weight:800;' +
            'letter-spacing:.4px;box-shadow:0 2px 8px rgba(0,0,0,.18);pointer-events:none;line-height:1.2}' +
            '.jago-card-badge img{height:16px;width:auto;display:block}' +
            '.jago-card-note{display:flex;align-items:center;gap:6px;margin:6px 0 2px;padding:5px 9px;border-radius:8px;' +
            'background:rgba(var(--theme-color,0,49,83),.08);color:rgb(var(--theme-color,0,49,83));font-size:12px;font-weight:700;line-height:1.3}' +
            '.jago-card-note i{font-size:11px}';
        document.head.appendChild(st);
    }

    function uuidOf(card) {
        var el = card.querySelector('[data-listing-uuid]');
        return el ? el.getAttribute('data-listing-uuid') : '';
    }

    function decorate(card) {
        if (card.getAttribute('data-jago') === '1') return;
        card.setAttribute('data-jago', '1');
        card.classList.add('is-jago');
        var zone = card.querySelector('.product-image, .showcase-banner');
        if (zone) {
            var b = document.createElement('span');
            b.className = 'jago-card-badge';
            var img = document.createElement('img');
            img.src = 'assets/images/jago.png';
            img.alt = '';
            img.onerror = function () { img.style.display = 'none'; };
            b.appendChild(img);
            b.appendChild(document.createTextNode('JAGO'));
            zone.appendChild(b);
        }
        var details = card.querySelector('.product-details, .showcase-content');
        if (details) {
            var note = document.createElement('div');
            note.className = 'jago-card-note';
            note.innerHTML = '<i class="fas fa-phone"></i>';
            note.appendChild(document.createTextNode('Appelez le ' + PHONE_LABEL));
            var anchor = details.querySelector('.bottom-panel, .price-box, .price-container');
            if (anchor && anchor.parentNode === details) {
                details.insertBefore(note, anchor);
            } else {
                details.appendChild(note);
            }
        }
    }

    function collect(root) {
        var cards = [];
        if (!root || root.nodeType !== 1) return cards;
        if (root.matches && root.matches('.product-card, .showcase')) cards.push(root);
        if (root.querySelectorAll) {
            var list = root.querySelectorAll('.product-card, .showcase');
            for (var i = 0; i < list.length; i++) cards.push(list[i]);
        }
        return cards;
    }

    function register(card) {
        if (card.getAttribute('data-jago-checked')) return;
        var uuid = uuidOf(card);
        if (!uuid) return;
        card.setAttribute('data-jago-checked', '1');
        if (known[uuid] === true) { decorate(card); return; }
        if (known[uuid] === false) return;
        (waiting[uuid] = waiting[uuid] || []).push(card);
        clearTimeout(timer);
        timer = setTimeout(flush, 150);
    }

    function flush() {
        var uuids = Object.keys(waiting);
        if (!uuids.length) return;
        var batch = {};
        uuids.slice(0, 100).forEach(function (u) { batch[u] = waiting[u]; delete waiting[u]; });
        var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 5000);
        fetch(API + '?action=flags&listing_uuids=' + encodeURIComponent(Object.keys(batch).join(',')), ctrl ? { signal: ctrl.signal } : {})
            .then(function (r) { return r.json(); })
            .then(function (d) {
                clearTimeout(to);
                if (!d || !d.success || !d.data || !Array.isArray(d.data.jago)) return;
                injectStyle();
                var flagged = {};
                d.data.jago.forEach(function (u) { flagged[u] = true; });
                Object.keys(batch).forEach(function (u) {
                    known[u] = !!flagged[u];
                    if (flagged[u]) batch[u].forEach(decorate);
                });
            })
            .catch(function () { clearTimeout(to); })
            .then(function () { if (Object.keys(waiting).length) { clearTimeout(timer); timer = setTimeout(flush, 50); } });
    }

    function scan(root) { collect(root).forEach(register); }

    function start() {
        scan(document.body);
        new MutationObserver(function (muts) {
            for (var i = 0; i < muts.length; i++) {
                for (var j = 0; j < muts[i].addedNodes.length; j++) scan(muts[i].addedNodes[j]);
            }
        }).observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
