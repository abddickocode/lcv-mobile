// assets/js/categories-manager.js
class CategoriesManager {
    constructor() {
        this.apiUrl = 'https://api.lecoinventes.com/get_categories.php';
        this.imageBaseUrl = 'https://api.lecoinventes.com/images/';
        this.skeletonContainer = document.getElementById('categories-skeleton');
        this.categoriesContainer = document.getElementById('categories-container');
        this.categories = [];
    }

    async init() {
        this.injectStyles();
        // Afficher d'abord le contenu existant
        this.showExistingContent();

        await this.loadCategories();
    }

    // ============================================
    // STYLES (design "mini-coupon" aligné sur le reste de l'app)
    // ============================================
    injectStyles() {
        if (document.getElementById('categories-coupon-styles')) return;

        const style = document.createElement('style');
        style.id = 'categories-coupon-styles';
        style.textContent = `
            .categories-slider {
                display: flex;
                gap: 12px;
                list-style: none;
                margin: 0;
                padding: 6px 2px 16px 2px;
                overflow-x: auto;
                overflow-y: visible;
                scroll-behavior: smooth;
                -webkit-overflow-scrolling: touch;
                cursor: grab;
            }

            .categories-slider.active {
                cursor: grabbing;
            }

            .categories-slider::-webkit-scrollbar {
                height: 0px;
                background: transparent;
            }

            .categories-slider li {
                flex: 0 0 auto;
            }

            .category-coupon-card {
                position: relative;
                display: flex;
                flex-direction: column;
                align-items: center;
                text-align: center;
                width: 88px;
                background: #ffffff;
                border: 2px solid rgba(220, 223, 226, 0.6);
                border-radius: 14px;
                padding: 12px 8px 10px 8px;
                text-decoration: none;
                transition: all 0.3s ease;
                box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
            }

            .category-coupon-card:hover,
            .category-coupon-card.show-dropdown {
                transform: translateY(-4px);
                box-shadow: 0 8px 18px rgba(0, 0, 0, 0.12);
                border-color: rgba(0, 49, 83, 0.35);
                text-decoration: none;
            }

            .category-coupon-icon {
                position: relative;
                width: 54px;
                height: 54px;
                border-radius: 50%;
                background: linear-gradient(135deg, rgba(0, 49, 83, 0.08), rgba(0, 49, 83, 0.03));
                border: 2px solid rgba(0, 49, 83, 0.15);
                display: flex;
                align-items: center;
                justify-content: center;
                margin-bottom: 8px;
                overflow: visible;
                transition: all 0.3s ease;
            }

            .category-coupon-card:hover .category-coupon-icon {
                background: linear-gradient(135deg, rgba(0, 49, 83, 0.14), rgba(0, 49, 83, 0.06));
                border-color: rgba(0, 49, 83, 0.3);
            }

            .category-coupon-icon img {
                width: 60%;
                height: 60%;
                object-fit: contain;
                border-radius: 50%;
            }

            .category-coupon-count {
                position: absolute;
                top: -4px;
                right: -4px;
                background: linear-gradient(135deg, rgba(255, 107, 107, 1), rgba(255, 135, 135, 1));
                color: #fff;
                font-size: 9px;
                font-weight: 700;
                line-height: 1;
                padding: 3px 5px;
                border-radius: 20px;
                min-width: 16px;
                text-align: center;
                box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
            }

            .category-coupon-name {
                font-size: 11.5px;
                font-weight: 600;
                color: rgb(32, 35, 38);
                margin: 0;
                line-height: 1.25;
                max-width: 100%;
                overflow: hidden;
                display: -webkit-box;
                -webkit-line-clamp: 2;
                -webkit-box-orient: vertical;
            }

            .category-coupon-caret {
                margin-top: 4px;
                font-size: 8px;
                color: rgba(90, 98, 104, 0.6);
                transition: transform 0.25s ease;
            }

            .category-coupon-card.show-dropdown .category-coupon-caret {
                transform: rotate(180deg);
                color: rgb(0, 49, 83);
            }

            .category-dropdown {
                position: absolute;
                top: 100%;
                left: 50%;
                transform: translateX(-50%) translateY(6px);
                background: #ffffff;
                border-radius: 12px;
                box-shadow: 0 10px 28px rgba(0, 0, 0, 0.16);
                border: 1px solid rgba(220, 223, 226, 0.6);
                padding: 8px;
                min-width: 170px;
                max-height: 260px;
                overflow-y: auto;
                opacity: 0;
                visibility: hidden;
                pointer-events: none;
                transition: all 0.25s ease;
                z-index: 60;
                text-align: left;
            }

            .category-coupon-card.show-dropdown .category-dropdown {
                opacity: 1;
                visibility: visible;
                pointer-events: auto;
                transform: translateX(-50%) translateY(2px);
            }

            .category-dropdown ul {
                list-style: none;
                margin: 0;
                padding: 0;
                display: block;
            }

            .category-dropdown li {
                width: 100%;
            }

            .category-dropdown li a {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 8px 10px;
                border-radius: 8px;
                font-size: 12px;
                font-weight: 500;
                color: rgb(32, 35, 38);
                text-decoration: none;
                transition: background 0.2s ease, color 0.2s ease;
                white-space: nowrap;
            }

            .category-dropdown li a:hover {
                background: rgba(0, 49, 83, 0.06);
                color: rgb(0, 49, 83);
            }

            .subcategory-icon {
                width: 20px;
                height: 20px;
                object-fit: contain;
                border-radius: 5px;
                flex-shrink: 0;
                background: rgba(var(--light-color, 248, 249, 250), 1);
            }

            .no-categories-message {
                width: 100%;
                padding: 24px 12px;
            }

            .no-categories-message i {
                color: rgba(90, 98, 104, 0.4);
            }

            @media (max-width: 480px) {
                .category-coupon-card {
                    width: 78px;
                    padding: 10px 6px 8px 6px;
                }

                .category-coupon-icon {
                    width: 48px;
                    height: 48px;
                }

                .category-coupon-name {
                    font-size: 11px;
                }
            }
        `;
        document.head.appendChild(style);
    }

    showExistingContent() {
        // Vérifier s'il y a du contenu existant
        if (this.categoriesContainer && this.categoriesContainer.innerHTML.trim() !== '') {
            // Masquer le skeleton
            if (this.skeletonContainer) {
                this.skeletonContainer.style.display = 'none';
            }
            // Afficher le conteneur
            this.categoriesContainer.style.display = 'block';
        }
    }

    async loadCategories() {
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);

            const response = await fetch(this.apiUrl, {
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            const data = await response.json();

            if (data.success && data.categories && data.categories.length > 0) {
                this.categories = data.categories;
                this.displayCategories();

            } else {
                this.showNoCategoriesMessage();
            }

        } catch (error) {
            // En cas d'erreur, vérifier s'il y a déjà du contenu
            if (!this.categoriesContainer || this.categoriesContainer.innerHTML.trim() === '') {
                this.showNoCategoriesMessage();
            }
        } finally {
            this.hideSkeleton();
        }
    }

    displayCategories() {
        if (!this.categoriesContainer || this.categories.length === 0) {
            this.showNoCategoriesMessage();
            return;
        }

        const ul = document.createElement('ul');
        ul.className = 'categories-slider custom-scrollbar';
        ul.id = 'categories-list';

        this.categories.forEach(category => {
            const li = this.createCategoryElement(category);
            ul.appendChild(li);
        });

        this.categoriesContainer.innerHTML = '';
        this.categoriesContainer.appendChild(ul);
        this.showCategoriesContainer();

        this.initHorizontalScroll(ul);
    }

    createCategoryElement(category) {
        const li = document.createElement('li');

        // Utiliser UUID au lieu de category_id
        const categoryUuid = category.uuid || category.category_uuid;

        // URL de redirection vers category.html avec UUID de la catégorie
        const categoryUrl = `category.html?category=${categoryUuid}`;

        // Construire l'URL complète de l'image
        const imageUrl = category.image_url
            ? this.imageBaseUrl + category.image_url
            : this.getFallbackIcon(category.name);

        const hasSubcategories = category.sub_categories && category.sub_categories.length > 0;

        li.innerHTML = `
            <a href="${categoryUrl}" class="category-coupon-card" data-category-uuid="${categoryUuid}">
                <div class="category-coupon-icon">
                    <img class="img-fluid category-img"
                         src="${imageUrl}"
                         alt="${this.escapeHtml(category.name)}"
                         loading="lazy"
                         onerror="this.onerror=null; this.src='${this.getFallbackIcon(category.name)}'">
                    ${category.listing_count > 0 ? `
                        <span class="category-coupon-count">${category.listing_count}</span>
                    ` : ''}
                </div>
                <h5 class="category-coupon-name">${this.escapeHtml(category.name)}</h5>
                ${hasSubcategories ? `
                    <i class="fas fa-chevron-down category-coupon-caret"></i>
                    <div class="category-dropdown">
                        <ul>
                            ${category.sub_categories.map(sub => {
                                const subUuid = sub.uuid || sub.category_uuid;
                                const subImageUrl = sub.image_url
                                    ? this.imageBaseUrl + sub.image_url
                                    : this.getFallbackIcon(sub.name);

                                return `
                                    <li>
                                        <a href="category.html?category=${subUuid}">
                                            <img src="${subImageUrl}"
                                                 alt="${this.escapeHtml(sub.name)}"
                                                 class="subcategory-icon"
                                                 loading="lazy"
                                                 onerror="this.onerror=null; this.src='${this.getFallbackIcon(sub.name)}'">
                                            <span>${this.escapeHtml(sub.name)}</span>
                                        </a>
                                    </li>
                                `;
                            }).join('')}
                        </ul>
                    </div>
                ` : ''}
            </a>
        `;

        // Ajouter l'événement hover pour les sous-catégories
        if (hasSubcategories) {
            const link = li.querySelector('a');
            link.addEventListener('mouseenter', () => {
                link.classList.add('show-dropdown');
            });
            link.addEventListener('mouseleave', () => {
                link.classList.remove('show-dropdown');
            });
            // Support tactile : premier tap ouvre le sous-menu, deuxième tap suit le lien
            link.addEventListener('click', (e) => {
                const isTouch = window.matchMedia('(hover: none)').matches;
                if (isTouch && !link.classList.contains('show-dropdown')) {
                    e.preventDefault();
                    document.querySelectorAll('.category-coupon-card.show-dropdown').forEach(el => {
                        if (el !== link) el.classList.remove('show-dropdown');
                    });
                    link.classList.add('show-dropdown');
                }
            });
        }

        return li;
    }

    showNoCategoriesMessage() {
        if (!this.categoriesContainer) return;

        this.categoriesContainer.innerHTML = `
            <div class="no-categories-message text-center py-4">
                <i class="iconsax mb-2" data-icon="folder-open" style="font-size: 40px;"></i>
                <p class="text-muted">Aucune catégorie disponible</p>
            </div>
        `;
        this.showCategoriesContainer();
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    getFallbackIcon(categoryName) {
        const initial = categoryName ? categoryName.charAt(0).toUpperCase() : 'C';
        const primaryColor = '#003153';
        const lightColor = '#e8f0fe';

        const svg = `
            <svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 24 24">
                <rect width="24" height="24" fill="${lightColor}" rx="12"/>
                <text x="12" y="17" text-anchor="middle" font-family="Arial, sans-serif"
                      font-weight="bold" font-size="14" fill="${primaryColor}">
                    ${initial}
                </text>
            </svg>
        `;

        return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
    }

    hideSkeleton() {
        if (this.skeletonContainer) {
            this.skeletonContainer.style.opacity = '0';
            setTimeout(() => {
                this.skeletonContainer.style.display = 'none';
            }, 300);
        }
    }

    showCategoriesContainer() {
        if (this.categoriesContainer) {
            this.categoriesContainer.style.display = 'block';
            this.categoriesContainer.style.opacity = '0';

            setTimeout(() => {
                this.categoriesContainer.style.transition = 'opacity 0.3s ease';
                this.categoriesContainer.style.opacity = '1';
            }, 10);
        }
    }

    initHorizontalScroll(container) {
        if (!container) return;

        let isDown = false;
        let startX;
        let scrollLeft;

        container.addEventListener('mousedown', (e) => {
            isDown = true;
            container.classList.add('active');
            startX = e.pageX - container.offsetLeft;
            scrollLeft = container.scrollLeft;
        });

        container.addEventListener('mouseleave', () => {
            isDown = false;
            container.classList.remove('active');
        });

        container.addEventListener('mouseup', () => {
            isDown = false;
            container.classList.remove('active');
        });

        container.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - container.offsetLeft;
            const walk = (x - startX) * 2;
            container.scrollLeft = scrollLeft - walk;
        });

        // Support tactile pour mobile
        container.addEventListener('touchstart', (e) => {
            isDown = true;
            startX = e.touches[0].pageX - container.offsetLeft;
            scrollLeft = container.scrollLeft;
        });

        container.addEventListener('touchend', () => {
            isDown = false;
        });

        container.addEventListener('touchmove', (e) => {
            if (!isDown) return;
            const x = e.touches[0].pageX - container.offsetLeft;
            const walk = (x - startX) * 2;
            container.scrollLeft = scrollLeft - walk;
        });
    }
}

// Initialiser le gestionnaire de catégories
document.addEventListener('DOMContentLoaded', () => {
    window.categoriesManager = new CategoriesManager();
    categoriesManager.init();
});