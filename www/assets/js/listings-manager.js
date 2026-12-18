// Configuration
const CONFIG = {
    AUTH_STORAGE_KEY: 'lecoinventes_auth_v2',
    BASE_URL: 'https://api.lecoinventes.com/images/',
    API_URL: 'https://api.lecoinventes.com/'
};

class ListingsManager {
    constructor() {
        this.apiUrl = CONFIG.API_URL + 'get_listings.php';
        this.imageBaseUrl = CONFIG.BASE_URL;
        this.authStorageKey = CONFIG.AUTH_STORAGE_KEY;
        this.listingsTypes = ['daily_selection', 'flash_sale', 'recommended'];
        this.loading = {};
        this.currentUserUuid = null;
        this.initUserUuid();
        
        // ANCIEN COMPORTEMENT: Stockage local des favoris
        this.favorites = JSON.parse(localStorage.getItem('product_favorites') || '[]');
        this.watchlist = JSON.parse(localStorage.getItem('product_watchlist') || '[]');
    }

    initUserUuid() {
        try {
            const authData = JSON.parse(localStorage.getItem(this.authStorageKey) || '{}');
            if (authData.user && authData.user.uuid) {
                this.currentUserUuid = authData.user.uuid;
            } else if (authData.auth && authData.auth.user && authData.auth.user.uuid) {
                this.currentUserUuid = authData.auth.user.uuid;
            }
        } catch (error) {}
    }

    async init() {
        this.showExistingContent();
        await this.loadDailySelection();
        await this.loadFlashSale();
        await this.loadRecommended();
    }

    showExistingContent() {
        const containers = {
            'daily_selection': document.getElementById('daily_selection-container'),
            'flash_sale': document.getElementById('flash_sale-container'),
            'recommended': document.getElementById('recommended-container')
        };

        Object.keys(containers).forEach(type => {
            const container = containers[type];
            if (container && container.innerHTML.trim() !== '') {
                const skeleton = document.getElementById(`${type}-skeleton`);
                if (skeleton) skeleton.style.display = 'none';
                container.style.display = 'grid';
            }
        });
    }

    async loadDailySelection(limit = 10) {
        await this.loadListings('daily_selection', limit);
    }

    async loadFlashSale(limit = 10) {
        await this.loadListings('flash_sale', limit);
    }

    async loadRecommended(limit = 10) {
        if (this.currentUserUuid) {
            await this.loadPersonalizedRecommendations(limit);
        } else {
            await this.loadListings('recommended', limit);
        }
    }

    async loadListings(type, limit = 10) {
        if (this.loading[type]) return;
        
        this.loading[type] = true;
        
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);
            
            const response = await fetch(`${this.apiUrl}?type=${type}&limit=${limit}`, {
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            const data = await response.json();
            
            if (data.success && data.listings && data.listings.length > 0) {
                this.displayListings(type, data.listings);
            } else {
                this.showNoContentMessage(type);
            }
            
        } catch (error) {
            const container = this.getContainerByType(type);
            if (container && container.innerHTML.trim() === '') {
                this.showNoContentMessage(type);
            }
        } finally {
            this.loading[type] = false;
            this.hideSkeleton(type);
        }
    }

    async loadPersonalizedRecommendations(limit = 10) {
        if (!this.currentUserUuid) {
            await this.loadListings('recommended', limit);
            return;
        }

        const type = 'recommended';
        if (this.loading[type]) return;
        
        this.loading[type] = true;
        
        try {
            const favoritesResponse = await fetch(
                `${this.apiUrl}?type=user_favorites&user_uuid=${this.currentUserUuid}&limit=10`
            );
            
            const favoritesData = await favoritesResponse.json();
            let recommendedListings = [];
            
            if (favoritesData.success && favoritesData.listings && favoritesData.listings.length > 0) {
                const favoriteCategories = [...new Set(favoritesData.listings.map(l => l.category_id))];
                
                const similarResponse = await fetch(
                    `${this.apiUrl}?type=similar&categories=${favoriteCategories.join(',')}&limit=${limit}`
                );
                const similarData = await similarResponse.json();
                
                if (similarData.success && similarData.listings) {
                    recommendedListings = similarData.listings;
                }
            }
            
            if (recommendedListings.length < limit) {
                const bestSellingResponse = await fetch(
                    `${this.apiUrl}?type=best_selling&limit=${limit - recommendedListings.length}`
                );
                const bestSellingData = await bestSellingResponse.json();
                
                if (bestSellingData.success && bestSellingData.listings) {
                    const existingIds = new Set(recommendedListings.map(l => l.listing_id));
                    const newListings = bestSellingData.listings.filter(l => !existingIds.has(l.listing_id));
                    recommendedListings = [...recommendedListings, ...newListings];
                }
            }
            
            if (recommendedListings.length > 0) {
                this.displayListings(type, recommendedListings);
            } else {
                this.showNoContentMessage(type);
            }
            
        } catch (error) {
            await this.loadListings('recommended', limit);
        } finally {
            this.loading[type] = false;
            this.hideSkeleton(type);
        }
    }

    displayListings(type, listings) {
        const container = this.getContainerByType(type);
        if (!container) return;
        
        container.innerHTML = '';
        
        listings.forEach((listing) => {
            const card = this.createListingCard(listing, type);
            container.appendChild(card);
        });
        
        this.showContainer(container);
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
        
        const rating = listing.average_rating || this.calculateRating(listing);
        const reviewCount = listing.review_count || 0;
        const viewsCount = listing.views_count || 0;
        const badgeHtml = this.generateBadgeHtml(listing, type);
        const typeBadges = this.generateTypeBadges(listing);
        const priceDisplay = this.getPriceDisplay(listing);
        
        // Vérifier si déjà en favoris/watchlist
        const isFavorite = this.favorites.includes(listingUuid);
        const isInWatchlist = this.watchlist.includes(listingUuid);
        
        // Créer l'élément du produit
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        
        productCard.innerHTML = `
            <div class="product-image">
                ${hasImage ? `
                    <img src="${imageUrl}" 
                         alt="${this.escapeHtml(listing.title)}"
                         loading="lazy"
                         onerror="this.parentElement.innerHTML='<div class=no-image><i class=iconsax icon-name=picture></i></div>'">
                ` : `
                    <div class="no-image">
                        <i class="iconsax" icon-name="picture"></i>
                    </div>
                `}
                
                ${badgeHtml}
                
                <div class="product-actions">
                    <button class="action-btn btn-heart ${isFavorite ? 'favorited' : ''}" 
                            data-listing-uuid="${listingUuid}" 
                            title="${isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}">
                        <i class="iconsax" icon-name="${isFavorite ? 'heart-tag' : 'heart-add'}"></i>
                    </button>
                    <button class="action-btn btn-eye ${isInWatchlist ? 'watched' : ''}" 
                            data-listing-uuid="${listingUuid}" 
                            title="${isInWatchlist ? 'Retirer de la liste' : 'Voir plus tard'}">
                        <i class="iconsax" icon-name="eye"></i>
                    </button>
                </div>
            </div>
            
            <div class="product-details">
                <span class="product-category">${this.escapeHtml(listing.category_name || 'Catégorie')}</span>
                <a href="${productUrl}" class="product-title">${this.escapeHtml(listing.title)}</a>
                
                <div class="product-meta">
                    <div class="product-rating">
                        ${rating > 0 ? `
                            <div class="rating-stars">
                                ${this.generateStars(rating)}
                            </div>
                            <span class="rating-value">${rating.toFixed(1)}</span>
                            ${reviewCount > 0 ? `<span class="rating-count">(${reviewCount})</span>` : ''}
                        ` : '<span class="rating-count">Aucun avis</span>'}
                    </div>
                    <div class="product-views">
                        <i class="iconsax" icon-name="eye"></i>
                        <span>${viewsCount.toLocaleString()}</span>
                    </div>
                </div>
                
                ${typeBadges}
                
                <div class="bottom-panel">
                    <div class="price-container">
                        ${priceDisplay}
                    </div>
                    <button class="view-button" data-listing-uuid="${listingUuid}">
                        <i class="iconsax" icon-name="eye"></i>
                        Voir
                    </button>
                </div>
            </div>
        `;
        
        // ANCIEN COMPORTEMENT: Gestion des clics sur toute la carte
        const titleLink = productCard.querySelector('.product-title');
        const viewButton = productCard.querySelector('.view-button');
        
        // Lien direct pour le titre
        titleLink.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.href = productUrl;
        });
        
        // Bouton Voir
        viewButton.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            window.location.href = productUrl;
        });
        
        // Gestion des boutons d'action
        const heartBtn = productCard.querySelector('.btn-heart');
        const eyeBtn = productCard.querySelector('.btn-eye');
        
        // ANCIEN COMPORTEMENT: Favoris avec animation locale
        heartBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.toggleFavorite(heartBtn, listingUuid);
        });
        
        // ANCIEN COMPORTEMENT: Watchlist avec animation locale
        eyeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.toggleWatchlist(eyeBtn, listingUuid);
        });
        
        return productCard;
    }

    // ANCIEN COMPORTEMENT: Toggle favoris (local + API si connecté)
    toggleFavorite(element, listingUuid) {
        const icon = element.querySelector('i');
        const isCurrentlyFavorite = icon.getAttribute('icon-name') === 'heart-tag';
        
        // Animation visuelle immédiate
        element.style.transform = 'scale(1.2)';
        
        if (isCurrentlyFavorite) {
            // Retirer des favoris
            icon.setAttribute('icon-name', 'heart-add');
            element.classList.remove('favorited');
            element.title = 'Ajouter aux favoris';
            
            // Mettre à jour le stockage local
            this.favorites = this.favorites.filter(id => id !== listingUuid);
            localStorage.setItem('product_favorites', JSON.stringify(this.favorites));
            
            // Si connecté, synchroniser avec l'API
            if (this.currentUserUuid) {
                this.syncFavoriteWithAPI(listingUuid, 'remove');
            }
        } else {
            // Ajouter aux favoris
            icon.setAttribute('icon-name', 'heart-tag');
            element.classList.add('favorited');
            element.title = 'Retirer des favoris';
            
            // Mettre à jour le stockage local
            if (!this.favorites.includes(listingUuid)) {
                this.favorites.push(listingUuid);
                localStorage.setItem('product_favorites', JSON.stringify(this.favorites));
            }
            
            // Si connecté, synchroniser avec l'API
            if (this.currentUserUuid) {
                this.syncFavoriteWithAPI(listingUuid, 'add');
            }
        }
        
        // Animation de retour
        setTimeout(() => {
            element.style.transform = 'scale(1)';
        }, 200);
    }

    // ANCIEN COMPORTEMENT: Toggle watchlist (uniquement local)
    toggleWatchlist(element, listingUuid) {
        const isCurrentlyWatched = element.classList.contains('watched');
        
        // Animation visuelle
        element.style.transform = 'scale(1.2)';
        
        if (isCurrentlyWatched) {
            // Retirer de la watchlist
            element.classList.remove('watched');
            element.title = 'Voir plus tard';
            
            // Mettre à jour le stockage local
            this.watchlist = this.watchlist.filter(id => id !== listingUuid);
            localStorage.setItem('product_watchlist', JSON.stringify(this.watchlist));
        } else {
            // Ajouter à la watchlist
            element.classList.add('watched');
            element.title = 'Retirer de la liste';
            
            // Mettre à jour le stockage local
            if (!this.watchlist.includes(listingUuid)) {
                this.watchlist.push(listingUuid);
                localStorage.setItem('product_watchlist', JSON.stringify(this.watchlist));
            }
        }
        
        // Animation de retour
        setTimeout(() => {
            element.style.transform = 'scale(1)';
        }, 200);
    }

    // Synchronisation avec l'API (en arrière-plan)
    async syncFavoriteWithAPI(listingUuid, action) {
        if (!this.currentUserUuid) return;
        
        try {
            await fetch(CONFIG.API_URL + 'toggle_favorite.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    user_uuid: this.currentUserUuid,
                    listing_uuid: listingUuid,
                    action: action
                })
            });
        } catch (error) {
            void ('Erreur synchronisation favoris:', error);
        }
    }

    generateStars(rating) {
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
        
        return html;
    }

    generateBadgeHtml(listing, type) {
        let badgeText = '';
        let badgeClass = 'product-badge';
        
        if (type === 'daily_selection') {
            badgeText = 'TOP';
            badgeClass += ' angle popular';
        }
        else if (type === 'flash_sale') {
            const discount = listing.discount_percent || (listing.discount_type === 'PERCENTAGE' ? listing.discount_value : null);
            if (discount && discount > 0) {
                badgeText = `-${Math.round(discount)}%`;
                badgeClass += ' discount';
            } else {
                badgeText = 'FLASH';
                badgeClass += ' flash';
            }
        }
        else if (type === 'recommended') {
            if (listing.transaction_count > 10) {
                badgeText = 'TOP VENTE';
                badgeClass += ' popular';
            } else if (listing.favorite_count > 20) {
                badgeText = 'POPULAIRE';
                badgeClass += ' popular';
            } else if (listing.promotion_type === 'HIGHLIGHTED') {
                badgeText = 'EN VEDETTE';
                badgeClass += ' angle popular';
            }
        }
        
        return badgeText ? `<span class="${badgeClass}">${badgeText}</span>` : '';
    }

    generateTypeBadges(listing) {
        let badges = [];
        
        // Type d'annonce
        if (listing.ad_type) {
            let badgeText = '';
            let badgeClass = 'type-badge';
            
            switch(listing.ad_type) {
                case 'SELL':
                    badgeText = 'À vendre';
                    badgeClass += ' sell';
                    break;
                case 'RENT':
                    badgeText = 'À louer';
                    badgeClass += ' rent';
                    break;
                case 'EXCHANGE':
                    badgeText = 'Échange';
                    badgeClass += ' exchange';
                    break;
                case 'SERVICE':
                    badgeText = 'Service';
                    badgeClass += ' exchange';
                    break;
            }
            
            if (badgeText) {
                badges.push(`<span class="${badgeClass}">${badgeText}</span>`);
            }
        }
        
        // Type de livraison
        if (listing.delivery_status && listing.delivery_status !== 'NOT_APPLICABLE') {
            if (listing.delivery_status === 'DELIVERY_AVAILABLE' || listing.delivery_status === 'DELIVERY_ONLY') {
                badges.push('<span class="type-badge delivery">Livraison</span>');
            } else if (listing.delivery_status === 'PICKUP_ONLY') {
                badges.push('<span class="type-badge delivery">Retrait</span>');
            }
        }
        
        if (badges.length > 0) {
            return `<div class="type-badges">${badges.join('')}</div>`;
        }
        return '';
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
                    <span class="current-price">${formattedFinal}</span>
                    <span class="original-price">${formattedOriginal}</span>
                `;
            }
            return `<span class="current-price">${formattedFinal}</span>`;
        }
        
        if (listing.price_min && listing.price_max) {
            const formattedMin = this.formatPrice(listing.price_min, listing.currency);
            const formattedMax = this.formatPrice(listing.price_max, listing.currency);
            return `<span class="price-range">${formattedMin} - ${formattedMax}</span>`;
        }
        
        return '<span class="price-range">Prix sur demande</span>';
    }

    formatPrice(price, currency = 'FCFA') {
        if (!price) return '';
        const roundedPrice = Math.round(price);
        return `${roundedPrice.toLocaleString('fr-FR', { useGrouping: true, minimumFractionDigits: 0 }).replace(/,/g, '.')} ${currency}`;
    }

    calculateRating(listing) {
        const views = listing.views_count || 0;
        const conv = listing.conversations_count || 0;
        const trans = listing.transactions_count || 0;
        const favoriteCount = listing.favorite_count || 0;
        
        let rating = 0.0;
        
        if (views > 100) rating += 0.0;
        if (views > 500) rating += 0.0;
        if (conv > 5) rating += 0.0;
        if (trans > 0) rating += 0.0;
        if (favoriteCount > 0) rating += (favoriteCount * 0.1);
        
        return Math.min(rating, 5);
    }

    showNoContentMessage(type) {
        const container = this.getContainerByType(type);
        if (!container) return;
        
        container.innerHTML = `
            <div class="no-content-message">
                <i class="iconsax" icon-name="emoji-sad"></i>
                <h4>Aucun produit disponible</h4>
                <p>Il n'y a pas de produits disponibles dans cette catégorie pour le moment.</p>
            </div>
        `;
        this.showContainer(container);
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    hideSkeleton(type) {
        const skeleton = document.getElementById(`${type}-skeleton`);
        if (skeleton) {
            skeleton.style.opacity = '0';
            setTimeout(() => {
                skeleton.style.display = 'none';
            }, 300);
        }
    }

    showContainer(container) {
        if (container) {
            container.style.display = 'grid';
            container.style.opacity = '0';
            setTimeout(() => {
                container.style.transition = 'opacity 0.3s ease';
                container.style.opacity = '1';
            }, 10);
        }
    }

    getContainerByType(type) {
        const containers = {
            'daily_selection': document.getElementById('daily_selection-container'),
            'flash_sale': document.getElementById('flash_sale-container'),
            'recommended': document.getElementById('recommended-container')
        };
        return containers[type];
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Charger Iconsax CSS
    const iconsaxCSS = document.createElement('link');
    iconsaxCSS.rel = 'stylesheet';
    iconsaxCSS.href = 'https://iconsax.gitlab.io/i/icons.css';
    document.head.appendChild(iconsaxCSS);
    
    window.listingsManager = new ListingsManager();
    listingsManager.init();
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
