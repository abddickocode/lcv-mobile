/*====================
 Assistant de Recherche IA - Bouton flottant (style subscription-display-btn)
=======================*/

const AI_SEARCH_CONFIG = {
    API_URL: 'https://api.lecoinventes.com/ai.php',
    BASE_URL: 'https://api.lecoinventes.com/images/',
    COLLAPSED_WIDTH: '60px',
    EXPANDED_WIDTH: '380px',
    LOGO_URL: 'assets/images/sira-t.png',
    CONTACT_EMAIL: 'contact@lecoinventes.com',
    SUGGESTIONS: [
        'Vendre mon terrain avec JAGO',
        'Biens JAGO à acheter',
        'Trouver un plombier DEME',
        'Proposer mes services'
    ]
};

class AISearchAssistant {
    constructor() {
        this.isExpanded = false;
        this.isLoading = false;
        this.init();
    }

    init() {
        this.createButton();
        this.createSuggestions();

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.ai-search-btn') && this.isExpanded) {
                this.collapseMenu();
            }
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isExpanded) this.collapseMenu();
        });
    }

    createButton() {
        const old = document.querySelector('.ai-search-btn');
        if (old) old.remove();

        const container = document.createElement('div');
        container.className = 'ai-search-btn';
        container.style.width = AI_SEARCH_CONFIG.COLLAPSED_WIDTH;

        container.innerHTML = `
            <div class="ai-search-toggle" onclick="aiSearchAssistant.toggleMenu(event)">
                <div class="ai-toggle-icon">
                    <img src="${AI_SEARCH_CONFIG.LOGO_URL}" alt="SIRA" class="ai-logo">
                </div>
                <div class="ai-toggle-text">SIRA</div>
            </div>
            <div class="ai-search-menu">
                <div class="ai-menu-content">
                    <div class="ai-menu-header">
                        <h4>Assistant de recherche SIRA</h4>
                        <button class="ai-btn-close" onclick="aiSearchAssistant.collapseMenu()">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                        </button>
                    </div>
                    <p class="ai-subtitle">Décris un article, un bien JAGO ou un service dont tu as besoin, SIRA cherche parmi les annonces, les biens JAGO et les DEME.</p>
                    <div class="ai-input-row">
                        <input type="text" class="ai-search-input" placeholder="Ex: baskets rouges à moins de 20000 FCFA, un plombier à Hamdallaye, vendre mon terrain">
                        <button class="ai-search-submit" onclick="aiSearchAssistant.runSearch()">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <line x1="22" y1="2" x2="11" y2="13"></line>
                                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                            </svg>
                        </button>
                    </div>
                    <div class="ai-suggestions" data-target="widget"></div>
                    <div class="ai-results-area"></div>
                    <div class="ai-footer">
                        <a href="mailto:${AI_SEARCH_CONFIG.CONTACT_EMAIL}" class="ai-footer-link" title="Écrire à ABD DICKO">Propulsé par ABD DICKO</a>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(container);

        const input = container.querySelector('.ai-search-input');
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') this.runSearch();
        });

        setTimeout(() => {
            container.style.opacity = '0';
            container.style.display = 'block';
            setTimeout(() => {
                container.style.transition = 'opacity 0.5s ease';
                container.style.opacity = '1';
            }, 100);
        }, 100);
    }

    // ---- Suggestions rapides (widget et barre inline) ----
    createSuggestions() {
        const build = () => AI_SEARCH_CONFIG.SUGGESTIONS.map(text =>
            `<button type="button" class="ai-chip" data-q="${this.escapeHtml(text)}">${this.escapeHtml(text)}</button>`
        ).join('');

        const widgetBox = document.querySelector('.ai-suggestions[data-target="widget"]');
        if (widgetBox) widgetBox.innerHTML = build();

        const inlineResults = document.getElementById('sira-inline-results');
        if (inlineResults && !document.getElementById('sira-inline-suggestions')) {
            const box = document.createElement('div');
            box.id = 'sira-inline-suggestions';
            box.className = 'ai-suggestions ai-suggestions-inline';
            box.innerHTML = build();
            inlineResults.parentNode.insertBefore(box, inlineResults);
        }

        document.addEventListener('click', (e) => {
            const chip = e.target.closest('.ai-chip');
            if (!chip) return;
            e.preventDefault();
            e.stopPropagation();
            const query = chip.getAttribute('data-q') || '';
            if (chip.closest('.ai-search-btn')) {
                const container = document.querySelector('.ai-search-btn');
                container.querySelector('.ai-search-input').value = query;
                this.performSearch(query, container.querySelector('.ai-results-area'));
            } else {
                const input = document.getElementById('search-input');
                if (input) input.value = query;
                this.performSearch(query, document.getElementById('sira-inline-results'));
            }
        });
    }

    toggleMenu(event) {
        event.stopPropagation();
        this.isExpanded = !this.isExpanded;
        const container = document.querySelector('.ai-search-btn');
        const menu = container.querySelector('.ai-search-menu');

        if (this.isExpanded) {
            container.style.width = AI_SEARCH_CONFIG.EXPANDED_WIDTH;
            menu.style.display = 'block';
            setTimeout(() => {
                menu.style.opacity = '1';
                menu.style.transform = 'translateY(0)';
                container.querySelector('.ai-search-input').focus();
            }, 10);
            document.body.classList.add('ai-search-open');
        } else {
            this.collapseMenu();
        }
    }

    collapseMenu() {
        this.isExpanded = false;
        const container = document.querySelector('.ai-search-btn');
        const menu = container.querySelector('.ai-search-menu');
        menu.style.opacity = '0';
        menu.style.transform = 'translateY(-10px)';
        setTimeout(() => {
            container.style.width = AI_SEARCH_CONFIG.COLLAPSED_WIDTH;
            menu.style.display = 'none';
            document.body.classList.remove('ai-search-open');
        }, 300);
    }

    // ---- Widget flottant (SIRA) ----
    async runSearch() {
        const container = document.querySelector('.ai-search-btn');
        const input = container.querySelector('.ai-search-input');
        const query = input.value.trim();
        if (!query) return;
        const resultsArea = container.querySelector('.ai-results-area');
        await this.performSearch(query, resultsArea);
    }

    // ---- Barre de recherche inline (nouvel emplacement, même moteur SIRA) ----
    async runInlineSearch() {
        const input = document.getElementById('search-input');
        const resultsArea = document.getElementById('sira-inline-results');
        if (!input || !resultsArea) return;
        const query = input.value.trim();
        if (!query) return;
        await this.performSearch(query, resultsArea);
    }

    clearInlineSearch() {
        const input = document.getElementById('search-input');
        const resultsArea = document.getElementById('sira-inline-results');
        if (input) input.value = '';
        if (resultsArea) resultsArea.innerHTML = '';
    }

    // ---- Logique partagée : appel API + rendu, quel que soit l'endroit ----
    // Consentement explicite avant d'envoyer une question a un service d'IA tiers (exigence des stores).
    ensureConsent(resultsArea) {
        let ok = false;
        try { ok = localStorage.getItem('lcv_sira_consent_v1') === '1'; } catch (e) { ok = false; }
        if (ok) return Promise.resolve(true);
        return new Promise((resolve) => {
            resultsArea.innerHTML =
                '<div class="ai-consent" role="dialog" aria-label="Utilisation de SIRA" style="padding:14px;border:1px solid rgba(128,128,128,.35);border-radius:14px;line-height:1.45;font-size:14px">' +
                '<strong style="display:block;margin-bottom:6px">Avant d\'utiliser SIRA</strong>' +
                '<p style="margin:0 0 10px">Pour te répondre, ta question est envoyée à un service d\'intelligence artificielle tiers (Google Gemini). ' +
                'N\'y écris pas d\'informations sensibles (mot de passe, code reçu, numéro de carte). ' +
                'Tu peux refuser : la recherche classique reste disponible. <a href="privacy.html" style="text-decoration:underline">Politique de confidentialité</a></p>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
                '<button type="button" data-ai-consent="yes" style="flex:1;min-width:120px;padding:10px 14px;border:0;border-radius:10px;background:rgb(var(--theme-color,0,49,83));color:#fff;font-weight:600">J\'accepte</button>' +
                '<button type="button" data-ai-consent="no" style="flex:1;min-width:120px;padding:10px 14px;border:1px solid rgba(128,128,128,.45);border-radius:10px;background:transparent;color:inherit">Non merci</button>' +
                '</div></div>';
            resultsArea.querySelectorAll('[data-ai-consent]').forEach((b) => {
                b.addEventListener('click', () => {
                    if (b.getAttribute('data-ai-consent') === 'yes') {
                        try { localStorage.setItem('lcv_sira_consent_v1', '1'); } catch (e) {}
                        resolve(true);
                    } else {
                        resultsArea.innerHTML = '<div class="ai-no-results">SIRA est désactivé. Tu peux utiliser la recherche classique.</div>';
                        resolve(false);
                    }
                });
            });
        });
    }

    async performSearch(query, resultsArea) {
        if (this.isLoading || !resultsArea) return;
        if (!(await this.ensureConsent(resultsArea))) return;
        this.isLoading = true;
        resultsArea.innerHTML = `
            <div class="ai-loading">
                <div class="ai-loading-spinner"></div>
                <span>SIRA analyse ta demande...</span>
            </div>
        `;

        try {
            const response = await fetch(AI_SEARCH_CONFIG.API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query })
            });
            const data = await response.json();

            if (data.success) {
                this.renderResultsInto(resultsArea, data);
            } else {
                // On ne montre jamais le code/message d'erreur technique à l'utilisateur,
                // juste un message simple et rassurant.
                this.renderNotFoundInto(resultsArea);
            }
        } catch (error) {
            this.renderNotFoundInto(resultsArea);
        } finally {
            this.isLoading = false;
        }
    }

    renderNotFoundInto(resultsArea) {
        resultsArea.innerHTML = `<div class="ai-no-results">SIRA n'a rien trouvé pour cette recherche. Essaie de reformuler.</div>`;
    }

    renderResultsInto(resultsArea, data) {
        const listings = Array.isArray(data.listings) ? data.listings : [];
        const helpers = Array.isArray(data.helpers) ? data.helpers : [];
        const actions = Array.isArray(data.actions) ? data.actions : [];

        // Une réponse sans résultat mais avec un message ou des actions (ex. "comment vendre mon terrain ?")
        // est une vraie réponse : on l'affiche.
        if (listings.length === 0 && helpers.length === 0 && actions.length === 0 && !data.message) {
            this.renderNotFoundInto(resultsArea);
            return;
        }

        // data.message est l'explication donnée par l'agent lui-même (pas des filtres
        // techniques à décoder : un texte en langage naturel, on l'affiche tel quel).
        const messageHtml = data.message
            ? `<div class="ai-agent-message">${this.escapeHtml(data.message)}</div>`
            : '';

        const helpersHtml = helpers.length ? `
            <div class="ai-results-count">${helpers.length} DEME</div>
            <div class="ai-results-list">${helpers.map(h => this.renderHelperCard(h)).join('')}</div>
        ` : '';

        const listingsHtml = listings.length ? `
            <div class="ai-results-count${helpers.length ? ' ai-results-count-next' : ''}">${listings.length} annonce${listings.length > 1 ? 's' : ''}</div>
            <div class="ai-results-list">${listings.map(l => this.renderCard(l)).join('')}</div>
        ` : '';

        resultsArea.innerHTML = `
            ${messageHtml}
            ${this.renderActions(actions)}
            ${helpersHtml}
            ${listingsHtml}
        `;
    }

    // Boutons d'action proposés par SIRA (les libellés et liens viennent du serveur, jamais de l'IA)
    renderActions(actions) {
        const safe = actions.filter(a => a && typeof a.url === 'string' && typeof a.label === 'string'
            && /^(?:[a-z0-9_\-]+\.html(?:\?[\w=&%\-]*)?|tel:\+?\d+)$/i.test(a.url));
        if (!safe.length) return '';
        return `<div class="ai-actions">${safe.map((a, i) =>
            `<a class="ai-action${i === 0 ? ' ai-action-primary' : ''}" href="${this.escapeHtml(a.url)}">${this.escapeHtml(a.label)}</a>`
        ).join('')}</div>`;
    }

    renderHelperCard(helper) {
        const url = `helper.html?id=${encodeURIComponent(helper.uuid)}`;
        let img = helper.profile_picture_url;
        if (img && !img.startsWith('http') && !img.startsWith('data:')) {
            img = AI_SEARCH_CONFIG.BASE_URL + img.replace(/^\//, '');
        }
        const name = helper.display_name || '';
        const initial = this.escapeHtml(name.charAt(0).toUpperCase() || '?');

        const services = (helper.services || [])
            .map(sv => sv.name)
            .filter((n, i, arr) => n && arr.indexOf(n) === i)
            .slice(0, 3)
            .join(', ');

        const rate = this.getHelperRateText(helper);
        const rating = helper.reviews_count > 0
            ? `Note ${Number(helper.average_rating).toFixed(1)} (${helper.reviews_count} avis)`
            : 'Nouveau DEME';
        const availability = helper.is_available
            ? '<span class="ai-helper-badge ai-helper-badge-on">Disponible</span>'
            : '<span class="ai-helper-badge ai-helper-badge-off">Indisponible</span>';

        return `
            <a class="ai-result-card ai-helper-card" href="${url}">
                <div class="ai-result-img ai-helper-avatar">
                    ${img ? `<img src="${this.escapeHtml(img)}" alt="${this.escapeHtml(name)}" loading="lazy">` : `<div class="ai-helper-initial">${initial}</div>`}
                </div>
                <div class="ai-result-info">
                    <span class="ai-result-cat">${this.escapeHtml(services || 'DEME')}</span>
                    <div class="ai-result-title">${this.escapeHtml(name)}${helper.headline ? ' - ' + this.escapeHtml(helper.headline) : ''}</div>
                    <div class="ai-helper-meta">${this.escapeHtml(helper.location_display || '')}${helper.location_display ? ' | ' : ''}${this.escapeHtml(rating)}</div>
                    <div class="ai-helper-foot">
                        <span class="ai-result-price">${rate}</span>
                        ${availability}
                    </div>
                </div>
            </a>
        `;
    }

    getHelperRateText(helper) {
        const currency = helper.currency || 'FCFA';
        const fmt = n => Math.round(n).toLocaleString('fr-FR');
        if (helper.hourly_rate_min && helper.hourly_rate_max && helper.hourly_rate_max > helper.hourly_rate_min) {
            return `${fmt(helper.hourly_rate_min)} - ${fmt(helper.hourly_rate_max)} ${currency}/h`;
        }
        if (helper.hourly_rate_min) {
            return `${fmt(helper.hourly_rate_min)} ${currency}/h`;
        }
        const priced = (helper.services || []).find(sv => sv.price);
        if (priced) {
            return `${fmt(priced.price)} ${currency}${priced.price_type === 'HOURLY' ? '/h' : ''}`;
        }
        return 'Tarif sur devis';
    }

    renderCard(listing) {
        const url = `view.html?id=${listing.listing_uuid}`;
        let img = listing.image_url;
        if (img && !img.startsWith('http')) {
            img = AI_SEARCH_CONFIG.BASE_URL + img.replace(/^\//, '');
        }

        const price = this.getPriceText(listing);

        return `
            <a class="ai-result-card" href="${url}">
                <div class="ai-result-img">
                    ${img ? `<img src="${img}" alt="${this.escapeHtml(listing.title)}" loading="lazy">` : `<div class="ai-no-image"><i class="iconsax" icon-name="picture"></i></div>`}
                </div>
                <div class="ai-result-info">
                    <span class="ai-result-cat">${this.escapeHtml(listing.category_name || '')}${listing.is_jago ? '<span class="ai-jago-badge">JAGO</span>' : ''}</span>
                    <div class="ai-result-title">${this.escapeHtml(listing.title)}</div>
                    <div class="ai-result-price">${price}</div>
                </div>
            </a>
        `;
    }

    getPriceText(listing) {
        const currency = listing.currency || 'FCFA';
        if (listing.price && listing.price > 0) {
            return `${Math.round(listing.price).toLocaleString('fr-FR')} ${currency}`;
        }
        if (listing.price_min && listing.price_max) {
            return `${Math.round(listing.price_min).toLocaleString('fr-FR')} - ${Math.round(listing.price_max).toLocaleString('fr-FR')} ${currency}`;
        }
        return 'Prix sur demande';
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
}

const aiSearchStyles = `
    .ai-search-btn {
        position: fixed;
        left: 20px;
        top: 50%;
        transform: translateY(-50%);
        background: white;
        border: 1px solid #e0e0e0;
        border-radius: 12px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.1);
        z-index: 9998;
        transition: all 0.3s cubic-bezier(0.4,0,0.2,1);
        overflow: hidden;
    }
    @media (max-width: 768px) {
        .ai-search-btn { left: 10px; top: auto; bottom: 90px; transform: translateY(0); }
    }
    .ai-search-toggle {
        display: flex;
        align-items: center;
        padding: 12px 8px;
        cursor: pointer;
        height: 60px;
        box-sizing: border-box;
        min-width: 60px;
    }
    .ai-search-toggle:hover { background: #f8f9fa; }
    .ai-toggle-icon {
        color: rgba(var(--theme-color, #007bff), 1);
        background: rgba(var(--theme-color, #007bff), 0.1);
        width: auto; min-width: 44px; height: 36px; border-radius: 10px;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
        overflow: hidden;
        background: none;
    }
    .ai-logo {
        width: auto;
        height: auto;
        max-width: 44px;
        max-height: 22px;
        object-fit: contain;
        border-radius: 0;
    }
    .ai-toggle-text {
        font-size: 14px; font-weight: 600; color: #333; margin-left: 12px;
        white-space: nowrap; opacity: 0; transform: translateX(-10px);
        transition: opacity 0.3s ease, transform 0.3s ease;
    }
    .ai-search-btn[style*="width: 380px"] .ai-toggle-text { opacity: 1; transform: translateX(0); }
    .ai-search-menu {
        display: none; opacity: 0; transform: translateY(-10px);
        transition: opacity 0.3s ease, transform 0.3s ease;
        border-top: 1px solid #e0e0e0;
        max-height: 70vh; overflow-y: auto;
    }
    .ai-menu-content { padding: 18px; }
    .ai-menu-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .ai-menu-header h4 { margin: 0; font-size: 15px; font-weight: 700; color: #333; }
    .ai-btn-close { background: none; border: none; cursor: pointer; color: #999; padding: 4px; }
    .ai-subtitle { font-size: 12px; color: #777; margin: 0 0 12px 0; }
    .ai-input-row { display: flex; gap: 8px; margin-bottom: 14px; }
    .ai-search-input {
        flex: 1; padding: 10px 12px; border: 1px solid #ddd; border-radius: 8px;
        font-size: 13px; outline: none;
    }
    .ai-search-input:focus { border-color: rgba(var(--theme-color, #007bff), 1); }
    .ai-search-submit {
        background: rgba(var(--theme-color, #007bff), 1); color: white; border: none;
        border-radius: 8px; width: 40px; display: flex; align-items: center; justify-content: center;
        cursor: pointer; flex-shrink: 0;
    }
    .ai-loading { display: flex; flex-direction: column; align-items: center; padding: 25px 10px; gap: 10px; }
    .ai-loading-spinner {
        width: 26px; height: 26px; border: 3px solid #f3f3f3;
        border-top: 3px solid rgba(var(--theme-color, #007bff), 1);
        border-radius: 50%; animation: ai-spin 1s linear infinite;
    }
    @keyframes ai-spin { 0% { transform: rotate(0deg);} 100% { transform: rotate(360deg);} }
    .ai-loading span { font-size: 13px; color: #666; }
    .ai-agent-message {
        font-size: 12px; color: #555; background: #f8f9fa; border-radius: 8px;
        padding: 8px 10px; margin-bottom: 10px; line-height: 1.4;
    }
    .ai-results-count { font-size: 12px; color: #777; margin-bottom: 8px; font-weight: 600; }
    .ai-results-list { display: flex; flex-direction: column; gap: 8px; }
    .ai-result-card {
        display: flex; gap: 10px; text-decoration: none; color: inherit;
        border: 1px solid #eee; border-radius: 8px; padding: 8px;
        transition: all 0.2s ease;
    }
    .ai-result-card:hover { border-color: rgba(var(--theme-color, #007bff), 1); background: #f8f9fa; }
    .ai-result-img { width: 56px; height: 56px; border-radius: 6px; overflow: hidden; flex-shrink: 0; background: #f0f0f0; }
    .ai-result-img img { width: 100%; height: 100%; object-fit: cover; }
    .ai-no-image { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; color: #bbb; }
    .ai-result-info { flex: 1; min-width: 0; }
    .ai-result-cat { font-size: 10px; color: #999; text-transform: uppercase; font-weight: 600; }
    .ai-result-title {
        font-size: 13px; font-weight: 600; color: #333;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .ai-result-price { font-size: 13px; font-weight: 700; color: rgba(var(--theme-color, #007bff), 1); margin-top: 2px; }
    .ai-no-results { font-size: 13px; color: #888; text-align: center; padding: 20px 10px; }
    .ai-footer {
        margin-top: 15px;
        padding-top: 10px;
        border-top: 1px solid #eee;
        text-align: center;
        font-size: 11px;
        color: #999;
    }
    .ai-footer a, .ai-footer-link {
        font-weight: 600;
        color: rgba(var(--theme-color, 0, 49, 83), 1);
        text-decoration: none;
    }
    .ai-footer a:hover { text-decoration: underline; }
    body.ai-search-open { overflow: hidden; }

    /* Voisins (prestataires de services) dans les résultats SIRA */
    .ai-results-count-next { margin-top: 14px; }
    .ai-helper-avatar { border-radius: 50%; }
    .ai-helper-initial {
        width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;
        font-size: 20px; font-weight: 700; color: #fff;
        background: rgba(var(--theme-color, #007bff), 1);
    }
    .ai-helper-meta { font-size: 11px; color: #888; margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ai-helper-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 2px; }
    .ai-helper-foot .ai-result-price { margin-top: 0; }
    .ai-helper-badge { font-size: 10px; font-weight: 600; padding: 2px 7px; border-radius: 10px; white-space: nowrap; flex-shrink: 0; }
    .ai-helper-badge-on { background: #e6f6ec; color: #1e8e4a; }
    .ai-helper-badge-off { background: #f1f1f1; color: #888; }

    /* Suggestions rapides */
    .ai-suggestions { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 12px; }
    .ai-suggestions-inline { justify-content: center; margin: 10px 0 0; }
    .ai-chip {
        border: 1px solid rgba(var(--theme-color, 0, 49, 83), 0.25); background: #fff;
        color: rgba(var(--theme-color, 0, 49, 83), 1); border-radius: 16px; padding: 5px 11px;
        font-size: 12px; font-weight: 600; cursor: pointer; line-height: 1.3;
    }
    .ai-chip:hover { background: rgba(var(--theme-color, 0, 49, 83), 0.06); }

    /* Actions proposées par SIRA */
    .ai-actions { display: flex; flex-direction: column; gap: 6px; margin-bottom: 12px; }
    .ai-action {
        display: flex; align-items: center; justify-content: center; text-align: center;
        padding: 10px 12px; border-radius: 10px; font-size: 13px; font-weight: 700; text-decoration: none;
        border: 1px solid rgba(var(--theme-color, 0, 49, 83), 1); color: rgba(var(--theme-color, 0, 49, 83), 1); background: #fff;
    }
    .ai-action-primary { background: rgba(var(--theme-color, 0, 49, 83), 1); color: #fff; }
    .ai-action:hover { opacity: .92; }
    .ai-jago-badge {
        display: inline-block; margin-left: 6px; padding: 1px 6px; border-radius: 6px; font-size: 9px; font-weight: 800;
        letter-spacing: .4px; background: rgba(var(--theme-color, 0, 49, 83), 1); color: #fff; vertical-align: middle;
    }

    /* Résultats SIRA pour la barre de recherche inline (nouvel emplacement) */
    .ai-inline-results { margin-top: 14px; }
    .ai-inline-results:empty { margin-top: 0; }
`;

document.addEventListener('DOMContentLoaded', function () {
    const styleEl = document.createElement('style');
    styleEl.textContent = aiSearchStyles;
    document.head.appendChild(styleEl);
    window.aiSearchAssistant = new AISearchAssistant();
});
/* Dock : abonnement et SIRA ouverts en feuille basse (voir lcv-dock.js) */
(function () {
    if (window.LcvDock || document.getElementById("lcv-dock-js")) return;
    var s = document.createElement("script");
    s.id = "lcv-dock-js";
    s.src = "assets/js/lcv-dock.js";
    (document.body || document.documentElement).appendChild(s);
})();
