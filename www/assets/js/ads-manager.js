// assets/js/ads-manager.js
class AdsManager {
    constructor() {
        this.apiUrl = 'https://api.lecoinventes.com/get_ads.php?placement=HOMEPAGE';
        this.trackClickUrl = 'https://api.lecoinventes.com/track_ad_click.php';
        this.trackImpressionUrl = 'https://api.lecoinventes.com/update_ad_impression.php';
        this.ads = [];
        this.skeletonContainer = document.getElementById('ads-skeleton');
        this.adsContainer = document.getElementById('ads-container');
        this.swiperInstance = null;
        this.loading = false;
        this.loadTimeout = null;
        this.maxLoadTime = 10000;
        this.processedClicks = new Set();
        
        // Dimensions selon le viewport
        this.currentHeight = this.getAdHeight();
        window.addEventListener('resize', () => {
            this.currentHeight = this.getAdHeight();
        });
    }

    // Obtenir la hauteur selon le viewport
    getAdHeight() {
        if (window.innerWidth <= 480) return 120;
        if (window.innerWidth <= 768) return 150;
        return 180;
    }

    async init() {
        this.startLoadTimeout();
        await this.loadAds();
        this.clearLoadTimeout();
    }

    startLoadTimeout() {
        this.loadTimeout = setTimeout(() => {
            if (this.loading) {
                this.loading = false;
                this.showSkeletonOnly();
            }
        }, this.maxLoadTime);
    }

    clearLoadTimeout() {
        if (this.loadTimeout) {
            clearTimeout(this.loadTimeout);
            this.loadTimeout = null;
        }
    }

    async loadAds() {
        if (this.loading) return;
        
        this.loading = true;
        
        try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);
            
            const response = await fetch(this.apiUrl, {
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            
            const data = await response.json();
            
            if (data.success && data.ads && data.ads.length > 0) {
                this.ads = data.ads;
                this.displayAds();
                this.hideSkeleton();
                this.showAdsContainer();
                this.initSwiper();
                this.trackAllImpressions();
                
            } else {
                this.showSkeletonOnly();
            }
            
        } catch (error) {
            this.showSkeletonOnly();
        } finally {
            this.loading = false;
        }
    }

    async trackAllImpressions() {
        if (this.ads.length === 0) return;
        
        const impressionPromises = this.ads.map(ad => {
            return this.trackImpression(ad.advertisement_id);
        });
        
        try {
            await Promise.all(impressionPromises);
        } catch (error) {}
    }

    async trackImpression(adId) {
        try {
            const response = await fetch(this.trackImpressionUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ad_id: adId,
                    timestamp: Date.now(),
                    page_url: window.location.href,
                    referrer: document.referrer
                })
            });
            
            const data = await response.json();
            return data;
            
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    displayAds() {
        const wrapper = document.getElementById('advertisements-wrapper');
        if (!wrapper) return;
        
        wrapper.innerHTML = '';
        
        this.ads.forEach(ad => {
            const slide = this.createAdSlide(ad);
            wrapper.appendChild(slide);
        });
        
        // Appliquer la hauteur correcte
        this.updateAdsHeight();
    }

    createAdSlide(ad) {
        const slide = document.createElement('div');
        slide.className = 'swiper-slide';
        slide.dataset.adId = ad.advertisement_id;
        
        const escapeHtml = (text) => {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        };
        
        const adName = escapeHtml(ad.name || 'Publicité');
        let imageUrl = ad.image_url || '';
        // Variante large (ecran > 768 px) : fournie par l'API (image_url_wide). Si elle est absente,
        // une image nommee xxx-m.jpg est convertie en xxx-w.jpg. Si la variante large est introuvable,
        // l'image d'origine est reaffichee automatiquement (voir handleAdImageError).
        let altImageUrl = '';
        if (window.innerWidth > 768) {
            let wideUrl = ad.image_url_wide || '';
            if (!wideUrl && /-m\.(jpe?g|png|webp)$/i.test(imageUrl)) {
                wideUrl = imageUrl.replace(/-m\.(jpe?g|png|webp)$/i, '-w.$1');
            }
            if (wideUrl && wideUrl !== imageUrl) {
                altImageUrl = imageUrl;
                imageUrl = wideUrl;
            }
        }
        const targetUrl = ad.target_url || '#';
        const isValidImageUrl = imageUrl && 
            (imageUrl.startsWith('http') || imageUrl.startsWith('/') || imageUrl.startsWith('assets/'));
        
        // MODIFICATION IMPORTANTE ICI
        // Afficher business_name s'il existe, sinon advertiser_name (nom complet)
        let advertiserDisplayName = '';
        if (ad.business_name && ad.business_name.trim() !== '') {
            advertiserDisplayName = escapeHtml(ad.business_name.trim());
        } else if (ad.advertiser_name && ad.advertiser_name.trim() !== '') {
            advertiserDisplayName = escapeHtml(ad.advertiser_name.trim());
        }
        
        // Générer un ID unique pour le tracking
        const trackingId = `ad_${ad.advertisement_id}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        slide.innerHTML = `
            <a href="${targetUrl}" 
               class="banner-box ad-container" 
               rel="noopener noreferrer" target="_blank"
               data-ad-id="${ad.advertisement_id}"
               data-tracking-id="${trackingId}"
               onclick="adsManager.trackAdClick(event, ${ad.advertisement_id}, '${trackingId}')">
                ${isValidImageUrl ? 
                    `<img class="img-fluid banner-img" 
                         src="${imageUrl}" 
                         ${altImageUrl ? `data-fallback-src="${altImageUrl}"` : ''}
                         alt="${adName}"
                         loading="lazy"
                         onerror="adsManager.handleAdImageError(this, ${ad.advertisement_id})">` :
                    `<div class="ad-placeholder">
                        <div class="ad-placeholder-content">
                            <span class="ad-badge">Publicité</span>
                        </div>
                    </div>`
                }
                ${advertiserDisplayName ? 
                    `<div class="ad-overlay">
                        <span class="ad-badge">Publicité</span>
                        <span class="ad-advertiser">${advertiserDisplayName}</span>
                    </div>` : ''
                }
            </a>
        `;
        
        return slide;
    }

    updateAdsHeight() {
        const adContainers = document.querySelectorAll('.ad-container');
        const currentHeight = this.getAdHeight() + 'px';
        
        adContainers.forEach(container => {
            container.style.height = currentHeight;
        });
    }

    hideSkeleton() {
        if (this.skeletonContainer) {
            this.skeletonContainer.style.opacity = '0';
            setTimeout(() => {
                this.skeletonContainer.style.display = 'none';
            }, 300);
        }
    }

    showAdsContainer() {
        if (this.adsContainer) {
            this.adsContainer.style.display = 'block';
            this.adsContainer.style.opacity = '0';
            
            setTimeout(() => {
                this.adsContainer.style.transition = 'opacity 0.3s ease';
                this.adsContainer.style.opacity = '1';
            }, 10);
        }
    }

    showSkeletonOnly() {
        if (this.skeletonContainer) {
            this.skeletonContainer.classList.add('skeleton-error');
        }
    }

    initSwiper() {
        if (this.ads.length === 0) return;
        
        setTimeout(() => {
            if (typeof Swiper === 'undefined') {
                setTimeout(() => this.initSwiper(), 1000);
                return;
            }
            
            if (this.swiperInstance) {
                this.swiperInstance.destroy();
            }
            
            this.swiperInstance = new Swiper('#advertisements-slider', {
                slidesPerView: 1,
                spaceBetween: 0,
                loop: this.ads.length > 1,
                autoplay: {
                    delay: 5000,
                    disableOnInteraction: false,
                },
                pagination: {
                    el: '#advertisements-pagination',
                    clickable: true,
                    dynamicBullets: true,
                },
                on: {
                    init: () => {
                        this.updateAdsHeight();
                    },
                    resize: () => {
                        this.updateAdsHeight();
                    }
                }
            });
            
        }, 500);
    }

    async trackAdClick(event, adId, trackingId) {
        event.preventDefault();

        // event.currentTarget redevient null apres un await : on lit le lien tout de suite
        const link = event.currentTarget;
        const href = link ? link.href : '';
        const openTarget = () => {
            if (href && !href.endsWith('#')) {
                window.open(href, '_blank');
            }
        };

        try {
            if (this.processedClicks.has(trackingId)) {
                openTarget();
                return false;
            }

            this.processedClicks.add(trackingId);

            const response = await fetch(this.trackClickUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ad_id: adId,
                    tracking_id: trackingId,
                    timestamp: Date.now(),
                    page_url: window.location.href,
                    referrer: document.referrer
                })
            });

            await response.json();

            setTimeout(openTarget, 100);

        } catch (error) {
            openTarget();
        }

        return false;
    }

    handleAdImageError(imgElement, adId) {
        // Variante large introuvable : retour a l'image d'origine avant d'afficher le placeholder
        const fallback = imgElement.dataset.fallbackSrc;
        if (fallback) {
            imgElement.removeAttribute('data-fallback-src');
            imgElement.src = fallback;
            return;
        }
        const link = imgElement.closest('a');
        if (link) {
            link.innerHTML = `
                <div class="ad-placeholder">
                    <div class="ad-placeholder-content">
                        <span class="ad-badge">Publicité</span>
                    </div>
                </div>
            `;
            link.classList.add('ad-no-image');
            
            // Réappliquer la hauteur
            this.updateAdsHeight();
        }
    }
}

// Initialiser le gestionnaire de publicités
document.addEventListener('DOMContentLoaded', () => {
    window.adsManager = new AdsManager();
    adsManager.init();
});