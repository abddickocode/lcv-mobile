// Category Manager for handling category listings page
class CategoryManager {
    constructor() {
        this.apiUrl = 'https://api.lecoinventes.com/get_category_listings.php';
        this.imageBaseUrl = 'https://api.lecoinventes.com/images/';
        this.authStorageKey = 'lecoinventes_auth_v2';
        this.currentUserUuid = null;
        
        // URL parameters
        this.urlParams = new URLSearchParams(window.location.search);
        this.categoryUuid = this.urlParams.get('category') || '';
        
        if (!this.categoryUuid) {
            void ('No category UUID provided in URL');
            // Redirect to homepage or show error
            window.location.href = 'index.html';
            return;
        }
        
        // Elements
        this.pageTitle = document.getElementById('page-title');
        this.categoryName = document.getElementById('category-name');
        this.categoryIcon = document.getElementById('category-icon');
        this.categoryDescription = document.getElementById('category-description');
        this.categoryStats = document.getElementById('category-stats');
        this.listingsCount = document.getElementById('listings-count');
        this.subcategoriesCount = document.getElementById('subcategories-count');
        this.parentCategory = document.getElementById('parent-category');
        this.parentCategoryLink = document.getElementById('parent-category-link');
        this.parentCategoryName = document.getElementById('parent-category-name');
        this.subcategoriesSection = document.getElementById('subcategories-section');
        this.subcategoriesList = document.getElementById('subcategories-list');
        
        // Search and filters
        this.categorySearchInput = document.getElementById('category-search-input');
        this.clearCategorySearchBtn = document.getElementById('clear-category-search');
        this.filterTabs = document.querySelectorAll('.filter-tab[data-filter]');
        this.sortTabs = document.querySelectorAll('.filter-tab[data-sort]');
        this.advancedFilterToggle = document.getElementById('advanced-filter-toggle');
        this.activeFilters = document.getElementById('active-filters');
        this.filtersList = document.getElementById('filters-list');
        this.clearFiltersBtn = document.getElementById('clear-filters');
        
        // Listings
        this.listingsSkeleton = document.getElementById('listings-skeleton');
        this.listingsContainer = document.getElementById('listings-container');
        this.listingsGrid = document.getElementById('listings-grid');
        this.noListings = document.getElementById('no-listings');
        this.resultsTitle = document.getElementById('results-title');
        this.resultsCount = document.getElementById('results-count');
        this.paginationContainer = document.getElementById('pagination-container');
        this.pagination = document.getElementById('pagination');
        
        // Advanced filters
        this.advancedFilterForm = document.getElementById('advanced-filter-form');
        this.priceFromSlider = document.getElementById('priceFromSlider');
        this.priceToSlider = document.getElementById('priceToSlider');
        this.priceFromInput = document.getElementById('priceFromInput');
        this.priceToInput = document.getElementById('priceToInput');
        this.resetAdvancedFiltersBtn = document.getElementById('reset-advanced-filters');
        this.applyAdvancedFiltersBtn = document.getElementById('apply-advanced-filters');
        this.locationFilter = document.getElementById('location-filter');
        
        // Current state
        this.currentCategory = null;
        this.currentFilters = {
            search: '',
            condition: [],
            ad_type: [],
            sort: 'latest',
            price_min: 0,
            price_max: 1000000,
            location: '',
            promotions_only: '0',
            include_subcategories_listings: '1'
        };
        this.currentPage = 1;
        this.totalPages = 1;
        this.totalResults = 0;
        this.uniqueLocations = [];
        this.searchTimeout = null;
        
        // Initialize
        this.initUserUuid();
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
        void ('Initialisation du gestionnaire de catégorie...');
        void ('Category UUID:', this.categoryUuid);
        
        // Load category info first
        await this.loadCategoryInfo();
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Initialize range slider
        this.initRangeSlider();
        
        // Load listings
        await this.loadListings();
    }

    setupEventListeners() {
        // Search input
        this.categorySearchInput.addEventListener('input', (e) => {
            const value = e.target.value;
            this.handleSearchInput(value);
            
            if (value.trim()) {
                this.clearCategorySearchBtn.style.display = 'flex';
            } else {
                this.clearCategorySearchBtn.style.display = 'none';
            }
        });

        this.clearCategorySearchBtn.addEventListener('click', () => {
            this.categorySearchInput.value = '';
            this.clearCategorySearchBtn.style.display = 'none';
            this.currentFilters.search = '';
            this.loadListings(1);
        });

        // Filter tabs
        this.filterTabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                const filter = e.target.dataset.filter;
                this.handleFilterTabClick(filter);
            });
        });

        // Sort tabs
        this.sortTabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                const sort = e.target.dataset.sort;
                this.handleSortTabClick(sort);
            });
        });

        // Advanced filter toggle
        this.advancedFilterToggle.addEventListener('click', () => {
            const modal = new bootstrap.Modal(document.getElementById('advanced-filter-modal'));
            modal.show();
        });

        // Clear filters
        this.clearFiltersBtn.addEventListener('click', () => {
            this.clearAllFilters();
        });

        // Advanced filter events
        this.resetAdvancedFiltersBtn.addEventListener('click', () => {
            this.resetAdvancedFilters();
        });

        this.applyAdvancedFiltersBtn.addEventListener('click', () => {
            this.applyAdvancedFilters();
        });

        // Back button
        document.querySelector('.back-btn').addEventListener('click', (e) => {
            e.preventDefault();
            if (window.history.length > 1) {
                window.history.back();
            } else {
                window.location.href = 'index.html';
            }
        });
    }

    initRangeSlider() {
        // Custom range slider implementation similar to search page
        function controlFromInput(fromSlider, fromInput, toInput, controlSlider) {
            const [from, to] = getParsed(fromInput, toInput);
            fillSlider(fromInput, toInput, '#C6C6C6', '#2777FC', controlSlider);
            if (from > to) {
                fromSlider.value = to;
                fromInput.value = to;
            } else {
                fromSlider.value = from;
            }
        }

        function controlFromSlider(fromSlider, toSlider, fromInput) {
            const [from, to] = getParsed(fromSlider, toSlider);
            fillSlider(fromSlider, toSlider, '#C6C6C6', '#2777FC', toSlider);
            if (from > to) {
                fromInput.value = to;
            } else {
                fromInput.value = from;
            }
        }

        function getParsed(currentFrom, currentTo) {
            const from = parseInt(currentFrom.value, 10);
            const to = parseInt(currentTo.value, 10);
            return [from, to];
        }

        function fillSlider(from, to, sliderColor, rangeColor, controlSlider) {
            const rangeDistance = to.max - to.min;
            const fromPosition = from.value - to.min;
            const toPosition = to.value - to.min;
            controlSlider.style.background = `linear-gradient(
                to right,
                ${sliderColor} 0%,
                ${sliderColor} ${(fromPosition) / (rangeDistance) * 100}%,
                ${rangeColor} ${((fromPosition) / (rangeDistance)) * 100}%,
                ${rangeColor} ${(toPosition) / (rangeDistance) * 100}%, 
                ${sliderColor} ${(toPosition) / (rangeDistance) * 100}%, 
                ${sliderColor} 100%)`;
        }

        // Set event listeners
        this.priceFromSlider.oninput = () => controlFromSlider(this.priceFromSlider, this.priceToSlider, this.priceFromInput);
        this.priceToSlider.oninput = () => controlFromSlider(this.priceFromSlider, this.priceToSlider, this.priceToInput);
        this.priceFromInput.oninput = () => controlFromInput(this.priceFromSlider, this.priceFromInput, this.priceToInput, this.priceToSlider);
        this.priceToInput.oninput = () => controlFromInput(this.priceToSlider, this.priceToInput, this.priceFromInput, this.priceFromSlider);

        // Initialize
        fillSlider(this.priceFromSlider, this.priceToSlider, '#C6C6C6', '#2777FC', this.priceToSlider);
    }

    async loadCategoryInfo() {
        try {
            // First, get category information with the simple UUID parameter
            const categoryUrl = `${this.apiUrl}?uuid=${this.categoryUuid}`;
            void ('Loading category info from:', categoryUrl);
            
            const response = await fetch(categoryUrl);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            void ('Category info response:', data);
            
            if (data.success && data.category) {
                this.currentCategory = data.category;
                this.uniqueLocations = data.unique_locations || [];
                
                this.displayCategoryInfo(data);
                
                // Load unique locations for filter
                this.loadLocationFilter();
                
            } else {
                throw new Error(data.message || 'Catégorie non trouvée');
            }
            
        } catch (error) {
            void ('Erreur lors du chargement des informations de la catégorie:', error);
            // Show error message
            document.getElementById('category-info-section').innerHTML = `
                <div class="error-message">
                    <i class="iconsax" data-icon="close-circle" style="font-size: 48px; color: #dc3545;"></i>
                    <h3>Erreur</h3>
                    <p>Impossible de charger les informations de la catégorie.</p>
                    <button class="btn btn-primary" onclick="window.location.href='index.html'">
                        Retour à l'accueil
                    </button>
                </div>
            `;
        }
    }

    displayCategoryInfo(data) {
        const category = data.category;
        
        // Update page title
        document.title = `${category.name} - L'Coin Ventes`;
        this.pageTitle.textContent = category.name;
        this.categoryName.textContent = category.name;
        
        // Update category icon
        if (category.icon_class) {
            const iconElement = this.categoryIcon.querySelector('i');
            if (iconElement) {
                iconElement.setAttribute('data-icon', category.icon_class.replace('iconsax-', ''));
            }
        }
        
        // Update category description
        if (category.description) {
            this.categoryDescription.textContent = category.description;
            this.categoryDescription.style.display = 'block';
        } else {
            this.categoryDescription.style.display = 'none';
        }
        
        // Update stats
        this.listingsCount.textContent = category.stats.active_listings || 0;
        this.subcategoriesCount.textContent = category.stats.subcategories_count || 0;
        
        // Update parent category if exists
        if (category.parent) {
            this.parentCategoryName.textContent = category.parent.name;
            this.parentCategoryLink.href = `category-listings.html?category=${category.parent.uuid}`;
            if (category.parent.icon_class) {
                const parentIcon = this.parentCategoryLink.querySelector('i');
                if (parentIcon) {
                    parentIcon.setAttribute('data-icon', category.parent.icon_class.replace('iconsax-', ''));
                }
            }
            this.parentCategory.style.display = 'block';
        }
        
        // Update subcategories if exist
        if (data.category.subcategories && data.category.subcategories.length > 0) {
            this.displaySubcategories(data.category.subcategories);
            this.subcategoriesSection.style.display = 'block';
        }
        
        // Show category info section
        document.getElementById('category-info-section').style.display = 'block';
    }

    displaySubcategories(subcategories) {
        this.subcategoriesList.innerHTML = '';
        
        subcategories.forEach(subcategory => {
            const subcategoryCard = document.createElement('a');
            subcategoryCard.className = 'subcategory-card';
            subcategoryCard.href = `category-listings.html?category=${subcategory.uuid}`;
            
            subcategoryCard.innerHTML = `
                <div class="subcategory-icon">
                    <i class="iconsax" data-icon="${subcategory.icon_class ? subcategory.icon_class.replace('iconsax-', '') : 'category'}"></i>
                </div>
                <div class="subcategory-name">${this.escapeHtml(subcategory.name)}</div>
                <div class="subcategory-count">${subcategory.listings_count || 0}</div>
            `;
            
            this.subcategoriesList.appendChild(subcategoryCard);
        });
    }

    loadLocationFilter() {
        this.locationFilter.innerHTML = '';
        
        if (this.uniqueLocations && this.uniqueLocations.length > 0) {
            this.uniqueLocations.forEach(location => {
                const checkbox = document.createElement('div');
                checkbox.className = 'form-check';
                checkbox.innerHTML = `
                    <input class="form-check-input" type="radio" name="location" value="${this.escapeHtml(location)}" id="location-${this.escapeHtml(location).replace(/\s+/g, '-').toLowerCase()}">
                    <label class="form-check-label" for="location-${this.escapeHtml(location).replace(/\s+/g, '-').toLowerCase()}">
                        ${this.escapeHtml(location)}
                    </label>
                `;
                this.locationFilter.appendChild(checkbox);
            });
        } else {
            this.locationFilter.innerHTML = '<p class="text-muted">Aucune localisation disponible</p>';
        }
    }

    async loadListings(page = 1) {
        this.currentPage = page;
        
        try {
            // Show skeleton
            this.listingsSkeleton.style.display = 'block';
            this.listingsContainer.style.display = 'none';
            this.noListings.style.display = 'none';
            this.paginationContainer.style.display = 'none';
            
            // Build query parameters
            const params = new URLSearchParams({
                category_uuid: this.categoryUuid,
                page: page,
                limit: 12,
                sort: this.currentFilters.sort,
                include_subcategories_listings: this.currentFilters.include_subcategories_listings,
                include_category_info: '0' // We already have category info
            });
            
            // Add filters
            if (this.currentFilters.search) {
                params.append('search', this.currentFilters.search);
            }
            
            if (this.currentFilters.condition.length > 0) {
                params.append('condition', this.currentFilters.condition.join(','));
            }
            
            if (this.currentFilters.ad_type.length > 0) {
                params.append('ad_type', this.currentFilters.ad_type.join(','));
            }
            
            if (this.currentFilters.price_min > 0) {
                params.append('min_price', this.currentFilters.price_min);
            }
            
            if (this.currentFilters.price_max < 1000000) {
                params.append('max_price', this.currentFilters.price_max);
            }
            
            if (this.currentFilters.location) {
                params.append('location', this.currentFilters.location);
            }
            
            if (this.currentFilters.promotions_only === '1') {
                params.append('promotions_only', '1');
            }
            
            const url = `${this.apiUrl}?${params.toString()}`;
            void ('Loading listings from:', url);
            
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            void ('Listings response:', data);
            
            // Hide skeleton
            this.listingsSkeleton.style.display = 'none';
            
            if (data.success && data.listings && data.listings.length > 0) {
                this.totalResults = data.total || data.listings.length;
                this.totalPages = data.total_pages || 1;
                
                this.displayListings(data.listings);
                this.updateResultsInfo();
                this.updatePagination();
                
                this.listingsContainer.style.display = 'block';
                this.noListings.style.display = 'none';
                
            } else {
                this.listingsContainer.style.display = 'block';
                this.noListings.style.display = 'block';
                this.listingsGrid.innerHTML = '';
                this.paginationContainer.style.display = 'none';
                this.resultsCount.textContent = '0 résultats';
            }
            
        } catch (error) {
            void ('Erreur lors du chargement des annonces:', error);
            this.listingsSkeleton.style.display = 'none';
            this.listingsContainer.style.display = 'block';
            this.noListings.style.display = 'block';
            this.listingsGrid.innerHTML = '';
            this.paginationContainer.style.display = 'none';
            
            // Show error message
            this.noListings.innerHTML = `
                <div class="empty-state">
                    <i class="iconsax" data-icon="close-circle" style="font-size: 64px; color: #ff6b6b;"></i>
                    <h4>Erreur de connexion</h4>
                    <p>Impossible de charger les annonces. Vérifiez votre connexion internet.</p>
                    <button class="btn btn-primary" onclick="categoryManager.loadListings(${this.currentPage})">
                        Réessayer
                    </button>
                </div>
            `;
        }
    }

    displayListings(listings) {
        this.listingsGrid.innerHTML = '';
        
        listings.forEach((listing, index) => {
            const card = this.createListingCard(listing);
            this.listingsGrid.appendChild(card);
            
            // Add fade-in animation
            setTimeout(() => {
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            }, index * 50);
        });
    }

    createListingCard(listing) {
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
        const badgeHtml = this.generateBadgeHtml(listing);
        const priceDisplay = this.getPriceDisplay(listing);
        const reviewCount = listing.review_count || 0;
        const viewsCount = listing.views_count || 0;
        const typeBadges = this.generateTypeBadges(listing);
        const timeAgo = listing.time_ago || '';
        
        const showcase = document.createElement('div');
        showcase.className = 'showcase';
        showcase.style.opacity = '0';
        showcase.style.transform = 'translateY(20px)';
        showcase.style.transition = 'all 0.3s ease';
        
        // Rendre toute la carte cliquable
        showcase.addEventListener('click', (e) => {
            // Ne pas rediriger si on clique sur les boutons d'action
            if (!e.target.closest('.btn-action') && !e.target.closest('.view-button')) {
                window.location.href = productUrl;
            }
        });
        
        showcase.innerHTML = `
            <div class="showcase-banner">
                ${hasImage ? `
                    <img src="${imageUrl}" 
                         alt="${this.escapeHtml(listing.title)}" 
                         class="product-img default" 
                         width="200"
                         height="200"
                         loading="lazy"
                         onerror="this.parentElement.innerHTML='<div class=no-image-placeholder><i class=iconsax icon-name=image></i></div>'">
                    <img src="${imageUrl}" 
                         alt="${this.escapeHtml(listing.title)}" 
                         class="product-img hover" 
                         width="200"
                         height="200"
                         loading="lazy"
                         onerror="this.style.display='none'">
                ` : `
                    <div class="no-image-placeholder">
                        <i class="iconsax" icon-name="image"></i>
                    </div>
                `}

                ${badgeHtml}

                <div class="showcase-actions">
                    <button class="btn-action btn-heart" data-listing-uuid="${listingUuid}" title="Ajouter aux favoris">
                        <i class="iconsax" icon-name="heart-add"></i>
                    </button>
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
                        <i class="iconsax" icon-name="clock"></i>
                        <span>${timeAgo}</span>
                    </div>
                </div>

                ${starsHtml}

                <div class="price-box">
                    ${priceDisplay}
                </div>
                
                <button class="view-button" data-listing-uuid="${listingUuid}">
                    <i class="iconsax" icon-name="eye"></i>
                    Voir
                </button>
            </div>
        `;
        
        const heartBtn = showcase.querySelector('.btn-heart');
        const viewButton = showcase.querySelector('.view-button');
        
        heartBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.toggleFavorite(heartBtn, listingUuid);
        });
        
        viewButton.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            window.location.href = productUrl;
        });
        
        // Vérifier si l'annonce est déjà en favoris
        if (this.currentUserUuid) {
            this.checkFavorite(heartBtn, listingUuid);
        }
        
        return showcase;
    }

    generateTypeBadges(listing) {
        let badges = [];
        
        // Type d'annonce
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
        
        // Condition
        if (listing.condition && listing.condition !== 'NOT_APPLICABLE') {
            let badgeText = '';
            
            switch(listing.condition) {
                case 'NEW':
                    badgeText = 'Neuf';
                    break;
                case 'USED':
                    badgeText = 'Occasion';
                    break;
                case 'REFURBISHED':
                    badgeText = 'Reconditionné';
                    break;
            }
            
            if (badgeText) {
                badges.push(`<span class="listing-type-badge">${badgeText}</span>`);
            }
        }
        
        if (badges.length > 0) {
            return `<div class="listing-types">${badges.join('')}</div>`;
        }
        return '';
    }

    async toggleFavorite(element, listingUuid) {
        if (!this.currentUserUuid) {
            void ('Utilisateur non connecté, impossible d\'ajouter aux favoris');
            // Show login prompt or redirect
            return;
        }
        
        const icon = element.querySelector('i');
        const isCurrentlyFavorite = icon.getAttribute('icon-name') === 'heart-tag';
        
        try {
            const response = await fetch('https://api.lecoinventes.com/toggle_favorite.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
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
                } else {
                    icon.setAttribute('icon-name', 'heart-tag');
                    element.classList.add('favorited');
                }
                
                // Animation de feedback
                element.style.transform = 'scale(1.2)';
                setTimeout(() => {
                    element.style.transform = 'scale(1)';
                }, 200);
                
            } else {
                void ('Erreur API favoris:', result.message);
            }
            
        } catch (error) {
            void ('Erreur toggle favoris:', error);
        }
    }

    async checkFavorite(element, listingUuid) {
        if (!this.currentUserUuid) return;
        
        try {
            const response = await fetch(
                `https://api.lecoinventes.com/toggle_favorite.php?user_uuid=${this.currentUserUuid}&listing_uuid=${listingUuid}&action=check`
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
        
        // Si pas d'avis, ne pas afficher les étoiles
        if (reviewCount === 0) {
            return '';
        }
        
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        let html = '';
        
        for (let i = 1; i <= 5; i++) {
            if (i <= fullStars) {
                html += '<i class="iconsax" icon-name="star"></i>';
            } else if (i === fullStars + 1 && hasHalfStar) {
                html += '<i class="iconsax" icon-name="star-half"></i>';
            } else {
                html += '<i class="iconsax" icon-name="star-outline"></i>';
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

    generateBadgeHtml(listing) {
        let badgeText = '';
        let badgeClass = 'showcase-badge';
        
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
            const sizeClass = this.getPriceSizeClass(formattedFinal);
            
            if (originalPrice && originalPrice > finalPrice) {
                const formattedOriginal = this.formatPrice(originalPrice, listing.currency);
                return `
                    <span class="price-tag discount ${sizeClass}">${formattedFinal}</span>
                    <span class="price-original">${formattedOriginal}</span>
                `;
            }
            return `<span class="price-tag ${sizeClass}">${formattedFinal}</span>`;
        }
        
        if (listing.price_min && listing.price_max) {
            const formattedMin = this.formatPrice(listing.price_min, listing.currency);
            const formattedMax = this.formatPrice(listing.price_max, listing.currency);
            const combinedText = `${formattedMin} - ${formattedMax}`;
            const sizeClass = this.getPriceSizeClass(combinedText);
            return `<span class="price-tag ${sizeClass}">${formattedMin} - ${formattedMax}</span>`;
        }
        
        return '<span class="price-tag">Prix sur demande</span>';
    }

    getPriceSizeClass(priceText) {
        const length = priceText.length;
        if (length <= 12) return 'small';
        if (length <= 16) return 'medium';
        if (length <= 20) return 'large';
        return 'xlarge';
    }

    formatPrice(price, currency = 'FCFA') {
        if (!price) return '';
        const roundedPrice = Math.round(price);
        return `${roundedPrice.toLocaleString('fr-FR', { useGrouping: true, minimumFractionDigits: 0 }).replace(/,/g, '.')} ${currency}`;
    }

    updateResultsInfo() {
        this.resultsCount.textContent = `${this.totalResults} résultat${this.totalResults > 1 ? 's' : ''}`;
        this.resultsTitle.textContent = this.currentFilters.search 
            ? `Résultats pour "${this.currentFilters.search}"`
            : 'Annonces';
    }

    updatePagination() {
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
                this.loadListings(this.currentPage - 1);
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
                if (i !== this.currentPage) {
                    this.loadListings(i);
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
                this.loadListings(this.currentPage + 1);
            });
        }
        this.pagination.appendChild(nextLi);
    }

    handleSearchInput(value) {
        const query = value.trim();
        
        clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(() => {
            this.currentFilters.search = query;
            this.loadListings(1);
            this.updateActiveFilters();
        }, 500);
    }

    handleFilterTabClick(filter) {
        // Update active tab
        this.filterTabs.forEach(tab => {
            tab.classList.remove('active');
        });
        event.target.classList.add('active');
        
        // Update filters based on selected tab
        switch(filter) {
            case 'all':
                this.currentFilters.condition = [];
                this.currentFilters.ad_type = [];
                this.currentFilters.promotions_only = '0';
                break;
            case 'new':
                this.currentFilters.condition = ['NEW'];
                break;
            case 'used':
                this.currentFilters.condition = ['USED'];
                break;
            case 'sell':
                this.currentFilters.ad_type = ['SELL'];
                break;
            case 'rent':
                this.currentFilters.ad_type = ['RENT'];
                break;
            case 'promo':
                this.currentFilters.promotions_only = '1';
                break;
        }
        
        this.loadListings(1);
        this.updateActiveFilters();
    }

    handleSortTabClick(sort) {
        // Update active tab
        this.sortTabs.forEach(tab => {
            tab.classList.remove('active');
        });
        event.target.classList.add('active');
        
        // Update sort filter
        this.currentFilters.sort = sort;
        this.loadListings(1);
    }

    applyAdvancedFilters() {
        // Prix
        this.currentFilters.price_min = parseInt(this.priceFromInput.value) || 0;
        this.currentFilters.price_max = parseInt(this.priceToInput.value) || 1000000;
        
        // État
        this.currentFilters.condition = [];
        if (document.getElementById('adv-condition-new').checked) this.currentFilters.condition.push('NEW');
        if (document.getElementById('adv-condition-used').checked) this.currentFilters.condition.push('USED');
        if (document.getElementById('adv-condition-refurbished').checked) this.currentFilters.condition.push('REFURBISHED');
        
        // Type d'annonce
        this.currentFilters.ad_type = [];
        if (document.getElementById('adv-type-sell').checked) this.currentFilters.ad_type.push('SELL');
        if (document.getElementById('adv-type-rent').checked) this.currentFilters.ad_type.push('RENT');
        if (document.getElementById('adv-type-exchange').checked) this.currentFilters.ad_type.push('EXCHANGE');
        if (document.getElementById('adv-type-service').checked) this.currentFilters.ad_type.push('SERVICE');
        
        // Localisation
        const locationRadio = document.querySelector('input[name="location"]:checked');
        this.currentFilters.location = locationRadio ? locationRadio.value : '';
        
        // Promotions
        this.currentFilters.promotions_only = document.getElementById('promotions-only').checked ? '1' : '0';
        
        // Recharger les annonces
        this.loadListings(1);
        this.updateActiveFilters();
    }

    resetAdvancedFilters() {
        // Réinitialiser le formulaire
        this.advancedFilterForm.reset();
        
        // Réinitialiser le range slider
        this.priceFromSlider.value = 0;
        this.priceToSlider.value = 1000000;
        this.priceFromInput.value = 0;
        this.priceToInput.value = 1000000;
        this.initRangeSlider();
        
        // Réinitialiser les filtres
        this.currentFilters.price_min = 0;
        this.currentFilters.price_max = 1000000;
        this.currentFilters.condition = [];
        this.currentFilters.ad_type = [];
        this.currentFilters.location = '';
        this.currentFilters.promotions_only = '0';
    }

    clearAllFilters() {
        // Réinitialiser tous les filtres
        this.currentFilters = {
            search: '',
            condition: [],
            ad_type: [],
            sort: 'latest',
            price_min: 0,
            price_max: 1000000,
            location: '',
            promotions_only: '0',
            include_subcategories_listings: '1'
        };
        
        // Réinitialiser l'interface
        this.categorySearchInput.value = '';
        this.clearCategorySearchBtn.style.display = 'none';
        
        // Réinitialiser les onglets
        this.filterTabs.forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.filter === 'all') {
                tab.classList.add('active');
            }
        });
        
        this.sortTabs.forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.sort === 'latest') {
                tab.classList.add('active');
            }
        });
        
        // Réinitialiser les filtres avancés
        this.resetAdvancedFilters();
        
        // Cacher les filtres actifs
        this.activeFilters.style.display = 'none';
        
        // Recharger les annonces
        this.loadListings(1);
    }

    updateActiveFilters() {
        const activeFilters = [];
        
        // Recherche
        if (this.currentFilters.search) {
            activeFilters.push({
                type: 'search',
                label: `Recherche: "${this.currentFilters.search}"`,
                value: this.currentFilters.search
            });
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
        
        // Localisation
        if (this.currentFilters.location) {
            activeFilters.push({
                type: 'location',
                label: `Localisation: ${this.currentFilters.location}`,
                value: this.currentFilters.location
            });
        }
        
        // Promotions
        if (this.currentFilters.promotions_only === '1') {
            activeFilters.push({
                type: 'promotions',
                label: 'Promotions seulement',
                value: '1'
            });
        }
        
        // Afficher/masquer la section des filtres actifs
        if (activeFilters.length > 0) {
            this.activeFilters.style.display = 'block';
            this.filtersList.innerHTML = '';
            
            activeFilters.forEach(filter => {
                const tag = document.createElement('div');
                tag.className = 'filter-tag';
                tag.innerHTML = `
                    ${filter.label}
                    <i class="iconsax" data-icon="close-circle" data-type="${filter.type}" data-value="${filter.value}"></i>
                `;
                
                tag.querySelector('i').addEventListener('click', (e) => {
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
            case 'search':
                this.currentFilters.search = '';
                this.categorySearchInput.value = '';
                this.clearCategorySearchBtn.style.display = 'none';
                break;
            case 'condition':
                this.currentFilters.condition = [];
                // Réinitialiser l'onglet état
                this.filterTabs.forEach(tab => {
                    if (tab.dataset.filter === 'all') {
                        tab.classList.add('active');
                    } else {
                        tab.classList.remove('active');
                    }
                });
                break;
            case 'ad_type':
                this.currentFilters.ad_type = [];
                break;
            case 'price':
                this.currentFilters.price_min = 0;
                this.currentFilters.price_max = 1000000;
                this.priceFromSlider.value = 0;
                this.priceToSlider.value = 1000000;
                this.priceFromInput.value = 0;
                this.priceToInput.value = 1000000;
                this.initRangeSlider();
                break;
            case 'location':
                this.currentFilters.location = '';
                const locationRadios = document.querySelectorAll('input[name="location"]');
                locationRadios.forEach(radio => radio.checked = false);
                break;
            case 'promotions':
                this.currentFilters.promotions_only = '0';
                document.getElementById('promotions-only').checked = false;
                break;
        }
        
        this.updateActiveFilters();
        this.loadListings(1);
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    // Dans category-manager.js, ajoutez cette fonction
applyFilters(filters) {
    // Appliquer les filtres
    if (filters.search) {
        this.searchTerm = filters.search;
        document.getElementById('category-search-input').value = filters.search;
    } else {
        this.searchTerm = '';
    }
    
    if (filters.quickFilters) {
        this.activeFilters = filters.quickFilters.filter(f => f !== 'all');
    }
    
    if (filters.sort) {
        this.currentSort = filters.sort;
    }
    
    // Recharger les annonces avec les nouveaux filtres
    this.loadCategoryListings();
}
}

// Initialiser le gestionnaire de catégorie
window.categoryManager = new CategoryManager();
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
