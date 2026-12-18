// mobile-filter-manager.js
class MobileFilterManager {
    constructor() {
        this.isMobileFilterOpen = false;
        this.activeFilters = 0;
        
        // Éléments DOM
        this.filterToggleBtn = document.getElementById('filter-toggle-btn');
        this.closeFilterSidebar = document.getElementById('close-filter-sidebar');
        this.mobileFilterOverlay = document.getElementById('mobile-filter-overlay');
        this.mobileFilterSidebar = document.getElementById('mobile-filter-sidebar');
        this.mobileFilterContent = document.getElementById('mobile-filter-content');
        this.mobileClearFiltersBtn = document.getElementById('mobile-clear-filters');
        this.mobileApplyFiltersBtn = document.getElementById('mobile-apply-filters');
        this.activeFilterCount = document.getElementById('active-filter-count');
        
        // Filtres desktop à copier
        this.desktopFilterGrid = document.getElementById('desktop-filter-grid');
    }
    
    init() {
        this.setupEventListeners();
        this.copyFiltersToMobile();
        this.updateActiveFilterCount();
    }
    
    setupEventListeners() {
        // Ouvrir le sidebar des filtres
        if (this.filterToggleBtn) {
            this.filterToggleBtn.addEventListener('click', () => this.openFilterSidebar());
        }
        
        // Fermer le sidebar des filtres
        if (this.closeFilterSidebar) {
            this.closeFilterSidebar.addEventListener('click', () => this.closeFilterSidebarHandler());
        }
        
        // Fermer avec l'overlay
        if (this.mobileFilterOverlay) {
            this.mobileFilterOverlay.addEventListener('click', () => this.closeFilterSidebarHandler());
        }
        
        // Effacer les filtres
        if (this.mobileClearFiltersBtn) {
            this.mobileClearFiltersBtn.addEventListener('click', () => this.clearFilters());
        }
        
        // Appliquer les filtres
        if (this.mobileApplyFiltersBtn) {
            this.mobileApplyFiltersBtn.addEventListener('click', () => this.applyFilters());
        }
        
        // Fermer avec la touche Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isMobileFilterOpen) {
                this.closeFilterSidebarHandler();
            }
        });
    }
    
    copyFiltersToMobile() {
        if (!this.desktopFilterGrid || !this.mobileFilterContent) return;
        
        // Cloner les filtres depuis le desktop
        const clone = this.desktopFilterGrid.cloneNode(true);
        
        // Supprimer les éléments non nécessaires
        const elementsToRemove = clone.querySelectorAll('.active-filters, .filter-row:last-child');
        elementsToRemove.forEach(el => el.remove());
        
        // Ajouter des classes mobiles
        clone.querySelectorAll('.filter-tab').forEach(tab => {
            tab.classList.add('mobile-filter-tab');
        });
        
        // Mettre à jour le contenu mobile
        this.mobileFilterContent.innerHTML = '';
        this.mobileFilterContent.appendChild(clone);
        
        // Ajouter les événements aux filtres mobiles
        this.setupMobileFilterEvents();
    }
    
    setupMobileFilterEvents() {
        // Filtres rapides
        const filterTabs = this.mobileFilterContent.querySelectorAll('[data-filter]');
        filterTabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.preventDefault();
                this.toggleFilterTab(tab);
            });
        });
        
        // Options de tri
        const sortTabs = this.mobileFilterContent.querySelectorAll('[data-sort]');
        sortTabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                e.preventDefault();
                this.toggleSortTab(tab);
            });
        });
        
        // Recherche
        const searchInput = this.mobileFilterContent.querySelector('#category-search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.updateActiveFilterCount();
            });
            
            const clearBtn = this.mobileFilterContent.querySelector('#clear-category-search');
            if (clearBtn) {
                clearBtn.addEventListener('click', () => {
                    searchInput.value = '';
                    this.updateActiveFilterCount();
                });
            }
        }
    }
    
    toggleFilterTab(tab) {
        const isActive = tab.classList.contains('active');
        const filterType = tab.getAttribute('data-filter');
        
        if (filterType === 'all') {
            // Désactiver tous les autres filtres
            const allFilterTabs = this.mobileFilterContent.querySelectorAll('[data-filter]');
            allFilterTabs.forEach(t => {
                t.classList.remove('active');
            });
            tab.classList.add('active');
        } else {
            // Gérer le filtre "all"
            const allTab = this.mobileFilterContent.querySelector('[data-filter="all"]');
            if (allTab) {
                allTab.classList.remove('active');
            }
            
            // Basculer l'état du filtre
            tab.classList.toggle('active');
            
            // Vérifier si aucun filtre n'est actif
            const activeFilters = this.mobileFilterContent.querySelectorAll('[data-filter].active');
            if (activeFilters.length === 0) {
                if (allTab) {
                    allTab.classList.add('active');
                }
            }
        }
        
        this.updateActiveFilterCount();
    }
    
    toggleSortTab(tab) {
        const sortTabs = this.mobileFilterContent.querySelectorAll('[data-sort]');
        sortTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        this.updateActiveFilterCount();
    }
    
    openFilterSidebar() {
        this.isMobileFilterOpen = true;
        this.mobileFilterSidebar.classList.add('active');
        this.mobileFilterOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
    
    closeFilterSidebarHandler() {
        this.isMobileFilterOpen = false;
        this.mobileFilterSidebar.classList.remove('active');
        this.mobileFilterOverlay.classList.remove('active');
        document.body.style.overflow = '';
    }
    
    updateActiveFilterCount() {
        let count = 0;
        
        // Compter les filtres actifs
        const activeFilterTabs = this.mobileFilterContent.querySelectorAll('[data-filter].active');
        count += activeFilterTabs.length;
        
        // Compter les tris actifs (sauf le défaut)
        const activeSortTabs = this.mobileFilterContent.querySelectorAll('[data-sort].active');
        const defaultSort = this.mobileFilterContent.querySelector('[data-sort="latest"]');
        if (defaultSort && !defaultSort.classList.contains('active')) {
            count += activeSortTabs.length;
        }
        
        // Vérifier la recherche
        const searchInput = this.mobileFilterContent.querySelector('#category-search-input');
        if (searchInput && searchInput.value.trim() !== '') {
            count++;
        }
        
        this.activeFilters = count;
        
        // Mettre à jour le badge
        if (this.activeFilterCount) {
            this.activeFilterCount.textContent = count;
            this.activeFilterCount.style.display = count > 0 ? 'inline-block' : 'none';
        }
    }
    
    clearFilters() {
        // Réinitialiser les filtres
        const allTab = this.mobileFilterContent.querySelector('[data-filter="all"]');
        const latestSort = this.mobileFilterContent.querySelector('[data-sort="latest"]');
        const searchInput = this.mobileFilterContent.querySelector('#category-search-input');
        
        // Réinitialiser les filtres
        const filterTabs = this.mobileFilterContent.querySelectorAll('[data-filter]');
        filterTabs.forEach(tab => tab.classList.remove('active'));
        
        if (allTab) {
            allTab.classList.add('active');
        }
        
        // Réinitialiser le tri
        const sortTabs = this.mobileFilterContent.querySelectorAll('[data-sort]');
        sortTabs.forEach(tab => tab.classList.remove('active'));
        
        if (latestSort) {
            latestSort.classList.add('active');
        }
        
        // Réinitialiser la recherche
        if (searchInput) {
            searchInput.value = '';
        }
        
        this.updateActiveFilterCount();
    }
    
    applyFilters() {
        // Récupérer les filtres sélectionnés
        const filters = this.getSelectedFilters();
        
        // Synchroniser avec les filtres desktop
        this.syncWithDesktopFilters(filters);
        
        // Fermer le sidebar
        this.closeFilterSidebarHandler();
        
        // Appeler la fonction de filtrage principale
        if (window.categoryManager) {
            categoryManager.applyFilters(filters);
        }
    }
    
    getSelectedFilters() {
        const filters = {};
        
        // Filtres rapides
        const activeFilterTabs = this.mobileFilterContent.querySelectorAll('[data-filter].active');
        const filterValues = Array.from(activeFilterTabs).map(tab => tab.getAttribute('data-filter'));
        filters.quickFilters = filterValues;
        
        // Tri
        const activeSortTab = this.mobileFilterContent.querySelector('[data-sort].active');
        if (activeSortTab) {
            filters.sort = activeSortTab.getAttribute('data-sort');
        }
        
        // Recherche
        const searchInput = this.mobileFilterContent.querySelector('#category-search-input');
        if (searchInput && searchInput.value.trim() !== '') {
            filters.search = searchInput.value.trim();
        }
        
        return filters;
    }
    
    syncWithDesktopFilters(filters) {
        // Synchroniser les filtres rapides
        if (filters.quickFilters) {
            const desktopFilterTabs = document.querySelectorAll('.filter-tab[data-filter]');
            desktopFilterTabs.forEach(tab => {
                const filterValue = tab.getAttribute('data-filter');
                if (filters.quickFilters.includes(filterValue)) {
                    tab.classList.add('active');
                } else {
                    tab.classList.remove('active');
                }
            });
        }
        
        // Synchroniser le tri
        if (filters.sort) {
            const desktopSortTabs = document.querySelectorAll('.filter-tab[data-sort]');
            desktopSortTabs.forEach(tab => {
                if (tab.getAttribute('data-sort') === filters.sort) {
                    tab.classList.add('active');
                } else {
                    tab.classList.remove('active');
                }
            });
        }
        
        // Synchroniser la recherche
        if (filters.search) {
            const desktopSearchInput = document.getElementById('category-search-input');
            if (desktopSearchInput) {
                desktopSearchInput.value = filters.search;
            }
        }
    }
}

// Initialiser le gestionnaire de filtres mobile
const mobileFilterManager = new MobileFilterManager();