
    // ============================================================================
// FONCTIONS DE PROGRESSION DES ÉTAPES
// ============================================================================

function createProgressBar(steps, currentStepIndex) {
    const completedSteps = steps.filter(step => step.completed).length;
    const totalSteps = steps.length;
    const percentage = Math.round((completedSteps / totalSteps) * 100);
    
    return `
        <div class="transaction-progress">
            <div class="progress-header">
                <span>Progression: ${completedSteps}/${totalSteps} étapes</span>
                <span>${percentage}%</span>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${percentage}%"></div>
            </div>
            <div class="progress-steps">
                ${steps.map((step, index) => `
                    <div class="progress-step ${step.completed ? 'completed' : ''} ${index === currentStepIndex ? 'current' : ''}">
                        <div class="step-dot">${index + 1}</div>
                        <div class="step-label">${step.label}</div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

function createOfferTimeline(offerData) {
    const steps = [];
    const status = offerData.status || 'PENDING';
    
    // Étape 1: Offre créée
    steps.push({
        title: 'Offre envoyée',
        date: formatDateForDisplay(offerData.created_at),
        description: 'Votre offre a été envoyée au vendeur',
        completed: true,
        icon: 'fas fa-paper-plane'
    });
    
    // Étape 2: Statut actuel
    if (status === 'ACCEPTED') {
        steps.push({
            title: 'Offre acceptée',
            date: formatDateForDisplay(offerData.accepted_at),
            description: 'Le vendeur a accepté votre offre',
            completed: true,
            icon: 'fas fa-check-circle'
        });
    } else if (status === 'REJECTED') {
        steps.push({
            title: 'Offre refusée',
            date: formatDateForDisplay(offerData.rejected_at),
            description: offerData.rejection_reason || 'Le vendeur a refusé votre offre',
            completed: true,
            icon: 'fas fa-times-circle'
        });
    } else if (status === 'NEGOTIATING') {
        steps.push({
            title: 'En négociation',
            date: formatDateForDisplay(offerData.counter_offered_at),
            description: 'Contre-offre en cours',
            completed: false,
            icon: 'fas fa-exchange-alt'
        });
    } else {
        steps.push({
            title: 'En attente de réponse',
            date: 'En attente...',
            description: 'En attente de la réponse du vendeur',
            completed: false,
            icon: 'fas fa-clock'
        });
    }
    
    // Étape 3: Transaction créée
    if (status === 'ACCEPTED' && offerData.transaction_uuid) {
        steps.push({
            title: 'Transaction créée',
            date: formatDateForDisplay(offerData.transaction_created_at),
            description: 'Transaction sécurisée créée',
            completed: true,
            icon: 'fas fa-sync-alt'
        });
    }
    
    // Étape 4: Processus de transaction
    if (offerData.transaction_status) {
        steps.push({
            title: 'Processus transaction',
            date: formatDateForDisplay(offerData.transaction_updated_at),
            description: `Étape: ${getTransactionStatusText(offerData.transaction_status)}`,
            completed: offerData.transaction_status === 'COMPLETED',
            icon: 'fas fa-cogs'
        });
    }
    
    let timelineHTML = '';
    steps.forEach((step, index) => {
        timelineHTML += `
            <div class="timeline-step ${step.completed ? 'completed' : ''} ${index === steps.length - 1 ? 'current' : ''}">
                <div class="timeline-icon">
                    <i class="${step.icon}"></i>
                </div>
                <div class="timeline-content">
                    <div class="timeline-title">${step.title}</div>
                    <div class="timeline-date">${step.date}</div>
                    <div class="timeline-description">${step.description}</div>
                </div>
            </div>
        `;
    });
    
    return timelineHTML;
}

// ============================================================================
// FONCTION MISE À JOUR : createSystemMessageElement avec progression
// ============================================================================

function createSystemMessageElement(message) {
    const container = document.createElement('div');
    container.className = 'system-message';
    
    let metadata = {};
    try {
        metadata = message.metadata ? JSON.parse(message.metadata) : {};
    } catch (e) {
        void ('Erreur parsing metadata:', e);
    }
    
    const isSender = message.sender_id === AppState.userUuid;
    const userRole = determineUserRole();
    
    let content = '';
    let actions = '';
    let progress = '';
    
    switch (message.message_type) {
        case 'OFFER':
            const offerStatus = metadata.status || 'PENDING';
            const amount = metadata.amount || 0;
            const originalPrice = metadata.original_price || amount;
            const discount = originalPrice - amount;
            const discountPercent = originalPrice > 0 ? Math.round((discount / originalPrice) * 100) : 0;
            
            content = `
                <div class="system-header">
                    <h4 class="system-title">
                        <i class="fas fa-handshake"></i>
                        ${isSender ? 'Vous avez fait une offre' : 'Offre reçue'}
                    </h4>
                    <span class="system-status status-${offerStatus.toLowerCase()}">
                        ${getOfferStatusText(offerStatus)}
                    </span>
                </div>
                <div class="system-content">
                    <p>${escapeHtml(message.content || 'Offre de prix')}</p>
                    <div class="offer-price">
                        ${formatPrice(amount)}
                        ${discount > 0 ? `<span class="discount-badge">-${discountPercent}%</span>` : ''}
                    </div>
                    ${originalPrice > amount ? `
                        <div class="original-price">
                            Prix initial: ${formatPrice(originalPrice)}
                        </div>
                    ` : ''}
                </div>
            `;
            
            // Ajouter la timeline pour les offres
            if (metadata) {
                const timelineHTML = createOfferTimeline(metadata);
                content += `<div class="offer-timeline">${timelineHTML}</div>`;
            }
            
            if (offerStatus === 'PENDING') {
                if (!isSender) {
                    actions = `
                        <div class="offer-actions">
                            <button class="offer-action-btn accept-offer" onclick="acceptOffer('${message.uuid}')">
                                <i class="fas fa-check"></i>
                                Accepter
                            </button>
                            <button class="offer-action-btn reject-offer" onclick="rejectOffer('${message.uuid}')">
                                <i class="fas fa-times"></i>
                                Refuser
                            </button>
                            <button class="offer-action-btn counter-offer" onclick="makeCounterOffer('${message.uuid}')">
                                <i class="fas fa-exchange-alt"></i>
                                Contre-offre
                            </button>
                        </div>
                    `;
                }
            } else if (offerStatus === 'ACCEPTED' && metadata.transaction_uuid) {
                // Afficher la progression de la transaction
                progress = createTransactionProgressHTML(metadata.transaction_uuid, userRole);
                
                // Vérifier si l'utilisateur doit agir
                if (!isSender && metadata.transaction_status === 'TERMS_AGREED') {
                    // Cacher le bouton si l'utilisateur est le vendeur et a déjà accepté
                    const shouldShowButton = !(userRole === 'seller' && AppState.transaction?.seller_accepted_terms);
                    
                    if (shouldShowButton) {
                        actions = `
                            <div class="offer-actions">
                                <button class="offer-action-btn view-details" onclick="viewTransactionDetails('${metadata.transaction_uuid}')">
                                    <i class="fas fa-eye"></i>
                                    Voir la transaction
                                </button>
                                <button class="offer-action-btn accept-terms" onclick="acceptTerms('${metadata.transaction_uuid}')" 
                                        style="${userRole === 'seller' && AppState.transaction?.seller_accepted_terms ? 'display:none' : ''}">
                                    <i class="fas fa-check-double"></i>
                                    ${userRole === 'buyer' ? 'Accepter les termes' : 'Confirmer la vente'}
                                </button>
                            </div>
                        `;
                    } else {
                        actions = `
                            <div class="offer-actions">
                                <button class="offer-action-btn view-details" onclick="viewTransactionDetails('${metadata.transaction_uuid}')">
                                    <i class="fas fa-eye"></i>
                                    Voir la transaction
                                </button>
                            </div>
                        `;
                    }
                }
            }
            break;
            
        case 'TRANSACTION_UPDATE':
            const transactionStatus = metadata.status || 'PENDING';
            
            // Afficher la progression de la transaction
            if (metadata.transaction_uuid) {
                progress = createTransactionProgressHTML(metadata.transaction_uuid, userRole);
            }
            
            content = `
                <div class="system-header">
                    <h4 class="system-title">
                        <i class="fas fa-sync-alt"></i>
                        Mise à jour de transaction
                    </h4>
                    <span class="system-status status-${transactionStatus.toLowerCase()}">
                        ${getTransactionStatusText(transactionStatus)}
                    </span>
                </div>
                <div class="system-content">
                    <p>${escapeHtml(message.content)}</p>
                    ${metadata.amount ? `<div class="offer-price">${formatPrice(metadata.amount)}</div>` : ''}
                </div>
            `;
            
            // Déterminer les actions disponibles en fonction du statut
            actions = determineTransactionActions(metadata, userRole);
            break;
    }
    
    const time = document.createElement('div');
    time.className = 'message-time';
    time.innerHTML = `<i class="far fa-clock"></i> ${formatMessageTime(message.created_at)}`;
    
    container.innerHTML = content + (progress || '') + (actions || '');
    container.appendChild(time);
    
    return container;
}

function createTransactionProgressHTML(transactionUuid, userRole) {
    const transaction = AppState.transaction;
    if (!transaction) return '';
    
    // Définir les étapes en fonction du rôle et du statut
    let steps = [];
    const isCompleted = transaction.current_step === 'COMPLETED';
    const isBuyer = userRole === 'buyer';
    const isSeller = userRole === 'seller';
    
    if (isBuyer) {
        steps = [
            { 
                label: 'Offre envoyée', 
                completed: true 
            },
            { 
                label: 'Offre acceptée', 
                completed: transaction.status === 'ACCEPTED' 
            },
            { 
                label: 'Termes acceptés', 
                completed: transaction.buyer_accepted_terms 
            },
            { 
                label: 'Paiement effectué', 
                completed: transaction.escrow_status === 'HELD' || transaction.escrow_status === 'RELEASED' 
            },
            { 
                label: 'Réception confirmée', 
                completed: transaction.buyer_confirmed_receipt 
            }
        ];
    } else if (isSeller) {
        steps = [
            { 
                label: 'Offre reçue', 
                completed: true 
            },
            { 
                label: 'Offre acceptée', 
                completed: transaction.status === 'ACCEPTED' 
            },
            { 
                label: 'Vente confirmée', 
                completed: transaction.seller_accepted_terms 
            },
            { 
                label: 'Paiement sécurisé', 
                completed: transaction.escrow_status === 'HELD' 
            },
            { 
                label: 'Livraison confirmée', 
                completed: transaction.seller_confirmed_delivery 
            }
        ];
    } else {
        steps = [
            { 
                label: 'Transaction créée', 
                completed: true 
            },
            { 
                label: 'Termes acceptés', 
                completed: transaction.buyer_accepted_terms && transaction.seller_accepted_terms 
            },
            { 
                label: 'Paiement sécurisé', 
                completed: transaction.escrow_status === 'HELD' 
            },
            { 
                label: 'En cours', 
                completed: transaction.current_step === 'IN_PROGRESS' 
            },
            { 
                label: 'Terminée', 
                completed: isCompleted 
            }
        ];
    }
    
    // Trouver l'étape actuelle
    let currentStepIndex = 0;
    for (let i = 0; i < steps.length; i++) {
        if (!steps[i].completed) {
            currentStepIndex = i;
            break;
        }
        if (i === steps.length - 1 && steps[i].completed) {
            currentStepIndex = i;
        }
    }
    
    return createProgressBar(steps, currentStepIndex);
}

function determineTransactionActions(metadata, userRole) {
    const transactionUuid = metadata.transaction_uuid;
    if (!transactionUuid) return '';
    
    const transaction = AppState.transaction;
    if (!transaction) return '';
    
    let actions = `
        <div class="offer-actions">
            <button class="offer-action-btn view-details" onclick="viewTransactionDetails('${transactionUuid}')">
                <i class="fas fa-eye"></i>
                Voir la transaction
            </button>
    `;
    
    // Déterminer les actions disponibles
    const currentStep = transaction.current_step;
    const status = transaction.status;
    
    // Bouton "Accepter les termes" uniquement si nécessaire
    if ((currentStep === 'TERMS_AGREED' || status === 'ACCEPTED') && 
        !(userRole === 'buyer' ? transaction.buyer_accepted_terms : transaction.seller_accepted_terms)) {
        
        actions += `
            <button class="offer-action-btn accept-terms" onclick="acceptTerms('${transactionUuid}')">
                <i class="fas fa-check-double"></i>
                Accepter les termes
            </button>
        `;
    }
    
    // Bouton "Confirmer la réception" (acheteur seulement)
    if (userRole === 'buyer' && currentStep === 'IN_PROGRESS' && !transaction.buyer_confirmed_receipt) {
        actions += `
            <button class="offer-action-btn confirm-receipt" onclick="confirmReceipt('${transactionUuid}')">
                <i class="fas fa-box-open"></i>
                Confirmer la réception
            </button>
        `;
    }
    
    // Bouton "Confirmer la livraison" (vendeur seulement)
    if (userRole === 'seller' && currentStep === 'IN_PROGRESS' && !transaction.seller_confirmed_delivery) {
        actions += `
            <button class="offer-action-btn confirm-delivery" onclick="confirmDelivery('${transactionUuid}')">
                <i class="fas fa-shipping-fast"></i>
                Confirmer la livraison
            </button>
        `;
    }
    
    actions += `</div>`;
    
    return actions;
}

// ============================================================================
// MODAL D'ÉTAT DE L'OFFRE
// ============================================================================

function showOfferStatusModal(messageUuid = null) {
    // Récupérer l'offre actuelle ou spécifique
    let offerData = null;
    
    if (messageUuid) {
        // Trouver l'offre spécifique
        const message = AppState.messages.find(m => m.uuid === messageUuid);
        if (message && message.message_type === 'OFFER') {
            try {
                offerData = JSON.parse(message.metadata || '{}');
                offerData.message_content = message.content;
                offerData.created_at = message.created_at;
            } catch (e) {
                void ('Erreur parsing metadata:', e);
            }
        }
    } else if (AppState.currentOffer) {
        // Utiliser l'offre actuelle
        offerData = AppState.currentOffer.metadata;
    }
    
    if (!offerData) {
        showInfo('Aucune offre', 'Aucune offre disponible pour afficher le statut.');
        return;
    }
    
    // Mettre à jour le modal
    const timelineElement = document.getElementById('offerTimeline');
    const detailsElement = document.getElementById('currentOfferDetails');
    
    if (timelineElement) {
        timelineElement.innerHTML = createOfferTimeline(offerData);
    }
    
    if (detailsElement) {
        const amount = offerData.amount || 0;
        const originalPrice = offerData.original_price || amount;
        const discount = originalPrice - amount;
        const discountPercent = originalPrice > 0 ? Math.round((discount / originalPrice) * 100) : 0;
        
        detailsElement.innerHTML = `
            <div class="offer-summary">
                <h4>Détails de l'offre</h4>
                <div class="summary-item">
                    <span class="summary-label">Montant :</span>
                    <span class="summary-value">${formatPrice(amount)}</span>
                </div>
                <div class="summary-item">
                    <span class="summary-label">Prix initial :</span>
                    <span class="summary-value">${formatPrice(originalPrice)}</span>
                </div>
                <div class="summary-item">
                    <span class="summary-label">Économie :</span>
                    <span class="summary-value" style="color:#28a745">
                        ${formatPrice(discount)} 
                        ${discountPercent > 0 ? `(${discountPercent}%)` : ''}
                    </span>
                </div>
                <div class="summary-item">
                    <span class="summary-label">Statut :</span>
                    <span class="summary-value status-${(offerData.status || 'pending').toLowerCase()}">
                        ${getOfferStatusText(offerData.status || 'PENDING')}
                    </span>
                </div>
                ${offerData.transaction_uuid ? `
                <div class="summary-item">
                    <span class="summary-label">Transaction :</span>
                    <span class="summary-value">
                        <button class="text-btn" onclick="viewTransactionDetails('${offerData.transaction_uuid}')">
                            Voir la transaction
                        </button>
                    </span>
                </div>
                ` : ''}
            </div>
        `;
    }
    
    // Ajuster le style de l'en-tête selon le statut
    const headerElement = document.getElementById('offerStatusHeader');
    if (headerElement) {
        const status = offerData.status || 'PENDING';
        let gradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
        
        if (status === 'ACCEPTED') {
            gradient = 'linear-gradient(135deg, #28a745 0%, #20c997 100%)';
        } else if (status === 'REJECTED') {
            gradient = 'linear-gradient(135deg, #dc3545 0%, #fd7e14 100%)';
        } else if (status === 'NEGOTIATING') {
            gradient = 'linear-gradient(135deg, #17a2b8 0%, #20c997 100%)';
        }
        
        headerElement.style.background = gradient;
    }
    
    openModal('offerStatusModal');
}

// ============================================================================
// MODAL DE PROCESSUS DE DÉCISION
// ============================================================================

let decisionProcess = {
    isProcessing: false,
    currentStep: 0,
    totalSteps: 4,
    data: null,
    type: 'offer' // 'offer' ou 'purchase'
};

function showDecisionProcess(data, type = 'offer') {
    decisionProcess = {
        isProcessing: true,
        currentStep: 0,
        totalSteps: 4,
        data: data,
        type: type
    };
    
    // Mettre à jour le titre
    const titleElement = document.getElementById('finalDecisionTitle');
    if (titleElement) {
        titleElement.innerHTML = `
            <i class="fas fa-${type === 'purchase' ? 'shopping-cart' : 'handshake'}"></i>
            ${type === 'purchase' ? 'Processus d\'achat' : 'Processus d\'offre'}
        `;
    }
    
    // Démarrer l'animation
    updateDecisionSteps();
    openModal('finalDecisionModal');
}

function updateDecisionSteps() {
    const steps = [
        { element: 'step1', text: 'Vérification des conditions de l\'offre...' },
        { element: 'step2', text: 'Acceptation des termes...' },
        { element: 'step3', text: 'Préparation de la transaction...' },
        { element: 'step4', text: 'Finalisation en cours...' }
    ];
    
    // Réinitialiser toutes les étapes
    steps.forEach((step, index) => {
        const stepElement = document.getElementById(step.element);
        if (stepElement) {
            stepElement.classList.remove('active', 'completed');
            if (index < decisionProcess.currentStep) {
                stepElement.classList.add('completed');
            } else if (index === decisionProcess.currentStep) {
                stepElement.classList.add('active');
            }
        }
    });
    
    // Mettre à jour les textes selon l'étape
    switch (decisionProcess.currentStep) {
        case 0:
            document.getElementById('step1Text').textContent = 'Vérification de la disponibilité du produit...';
            document.getElementById('step2Text').textContent = 'En attente...';
            break;
        case 1:
            document.getElementById('step1Text').textContent = '✓ Conditions vérifiées';
            document.getElementById('step2Text').textContent = 'Validation des termes de transaction...';
            break;
        case 2:
            document.getElementById('step1Text').textContent = '✓ Conditions vérifiées';
            document.getElementById('step2Text').textContent = '✓ Termes acceptés';
            document.getElementById('step3Text').textContent = 'Création de la transaction sécurisée...';
            break;
        case 3:
            document.getElementById('step1Text').textContent = '✓ Conditions vérifiées';
            document.getElementById('step2Text').textContent = '✓ Termes acceptés';
            document.getElementById('step3Text').textContent = '✓ Transaction créée';
            document.getElementById('step4Text').textContent = 'Finalisation de l\'opération...';
            break;
    }
}

async function proceedWithDecision() {
    const currentStep = decisionProcess.currentStep;
    const totalSteps = decisionProcess.totalSteps;
    
    if (currentStep < totalSteps - 1) {
        // Passer à l'étape suivante
        decisionProcess.currentStep++;
        updateDecisionSteps();
        
        // Simuler le traitement entre les étapes
        setTimeout(() => {
            proceedWithDecision();
        }, 1000);
    } else {
        // Dernière étape - Confirmer l'opération
        await completeDecision();
    }
}

async function completeDecision() {
    try {
        const data = decisionProcess.data;
        const type = decisionProcess.type;
        
        // Fermer le modal de processus
        closeModal('finalDecisionModal');
        
        if (type === 'purchase') {
            await confirmDirectPurchase();
        } else {
            await confirmOffer();
        }
        
        // Réinitialiser l'état
        decisionProcess = {
            isProcessing: false,
            currentStep: 0,
            totalSteps: 4,
            data: null,
            type: 'offer'
        };
        
    } catch (error) {
        void ('Erreur lors de la finalisation:', error);
        showError('Erreur', 'Une erreur est survenue lors de la finalisation.');
        
        // Réinitialiser l'état en cas d'erreur
        decisionProcess.isProcessing = false;
    }
}

function cancelDecision() {
    if (confirm('Êtes-vous sûr de vouloir annuler le processus ?')) {
        closeModal('finalDecisionModal');
        decisionProcess.isProcessing = false;
    }
}

// ============================================================================
// MODIFIER LES FONCTIONS EXISTANTES POUR UTILISER LA PROGRESSION
// ============================================================================

// Modifier submitOffer pour utiliser le processus de décision
async function submitOffer() {
    const offerPrice = parseFloat(document.getElementById('offerPrice').value);
    const message = document.getElementById('offerMessage').value;
    
    if (!offerPrice || offerPrice <= 0) {
        showError('Erreur', 'Veuillez entrer un prix valide.');
        return;
    }
    
    const originalPrice = AppState.listing ? parseFloat(AppState.listing.price) : 0;
    
    // Valider que l'offre est raisonnable
    if (offerPrice > originalPrice * 2) {
        if (!confirm('Votre offre est plus du double du prix initial. Êtes-vous sûr de vouloir continuer ?')) {
            return;
        }
    }
    
    // Vérifier s'il y a déjà une transaction active
    if (AppState.transaction && AppState.transaction.transaction_status === 'ACCEPTED') {
        showError('Erreur', 'Une transaction est déjà en cours pour cet article.');
        return;
    }
    
    const savings = originalPrice - offerPrice;
    const discountPercent = originalPrice > 0 ? Math.round((savings / originalPrice) * 100) : 0;
    
    // Stocker temporairement l'offre
    AppState.pendingOffer = { 
        offerPrice, 
        message,
        originalPrice,
        savings,
        discountPercent
    };
    
    // Fermer le modal d'offre
    closeModal('offerModal');
    
    // Démarrer le processus de décision
    showDecisionProcess(AppState.pendingOffer, 'offer');
}

// Modifier showDirectPurchaseConfirmation pour utiliser le processus de décision
function showDirectPurchaseConfirmation() {
    if (!AppState.listing) {
        showError('Erreur', 'Information produit manquante.');
        return;
    }
    
    // Vérifier si le produit est disponible
    if (AppState.listing.status !== 'ACTIVE') {
        showError('Indisponible', 'Ce produit n\'est plus disponible.');
        return;
    }
    
    // Vérifier si l'utilisateur n'est pas le vendeur
    if (AppState.userUuid === AppState.listing.user_uuid) {
        showError('Erreur', 'Vous ne pouvez pas acheter votre propre produit.');
        return;
    }
    
    // Vérifier si c'est un échange ou location
    if (AppState.listing.ad_type === 'EXCHANGE' || AppState.listing.ad_type === 'RENT') {
        showError('Erreur', `Cet article est proposé en ${AppState.listing.ad_type === 'RENT' ? 'location' : 'échange'}, pas à l'achat direct.`);
        return;
    }
    
    const price = AppState.listing.price;
    const title = AppState.listing.title;
    
    // Créer l'objet d'achat direct
    const purchaseData = {
        price: price,
        title: title,
        message: `Je souhaite acheter cet article au prix de ${formatPrice(price)}.`
    };
    
    // Stocker temporairement
    AppState.pendingPurchase = purchaseData;
    
    // Démarrer le processus de décision
    showDecisionProcess(purchaseData, 'purchase');
}


// ============================================================================
// FONCTIONS UTILITAIRES SUPPLÉMENTAIRES
// ============================================================================

function formatDateForDisplay(dateString) {
    if (!dateString) return 'Non spécifié';
    
    try {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);
        
        if (diffMins < 1) return 'À l\'instant';
        if (diffMins < 60) return `Il y a ${diffMins} min`;
        if (diffHours < 24) return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        if (diffDays < 7) return `Il y a ${diffDays} jour${diffDays > 1 ? 's' : ''}`;
        
        return date.toLocaleDateString('fr-FR', { 
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    } catch (e) {
        return dateString;
    }
}

function getOfferStatusText(status) {
    const statusMap = {
        'PENDING': 'En attente',
        'ACCEPTED': 'Acceptée',
        'REJECTED': 'Refusée',
        'NEGOTIATING': 'En négociation',
        'COMPLETED': 'Terminée',
        'EXPIRED': 'Expirée'
    };
    
    return statusMap[status] || status;
}

// ============================================================================
// INITIALISATION DES BOUTONS
// ============================================================================

// Mettre à jour la fonction updateActionButtons pour ajouter le bouton de statut
function updateActionButtons() {
    const offerButton = document.getElementById('offerButton');
    const directPurchaseButton = document.getElementById('directPurchaseButton');
    const offerButtonText = document.getElementById('offerButtonText');
    
    if (!AppState.listing || AppState.listing.status !== 'ACTIVE') {
        offerButton.style.display = 'none';
        directPurchaseButton.style.display = 'none';
        return;
    }
    
    // Vérifier si l'utilisateur est le vendeur
    const isSeller = AppState.userUuid === AppState.listing.user_uuid;
    
    if (isSeller) {
        offerButton.style.display = 'none';
        directPurchaseButton.style.display = 'none';
        return;
    }
    
    // Vérifier l'état de la transaction
    if (AppState.transaction) {
        switch (AppState.transaction.transaction_status) {
            case 'ACCEPTED':
            case 'COMPLETED':
            case 'CANCELLED':
                offerButton.style.display = 'none';
                directPurchaseButton.style.display = 'none';
                break;
            case 'PENDING':
            case 'NEGOTIATING':
                offerButton.style.display = 'flex';
                directPurchaseButton.style.display = 'flex';
                offerButtonText.textContent = 'Négocier';
                break;
            default:
                offerButton.style.display = 'flex';
                directPurchaseButton.style.display = 'flex';
                offerButtonText.textContent = 'Faire une offre';
        }
    } else {
        // Pas de transaction, afficher les boutons normalement
        offerButton.style.display = 'flex';
        directPurchaseButton.style.display = 'flex';
        offerButtonText.textContent = 'Faire une offre';
    }
    
    // Désactiver l'achat direct pour les échanges et locations
    if (AppState.listing.ad_type === 'EXCHANGE' || AppState.listing.ad_type === 'RENT') {
        directPurchaseButton.style.display = 'none';
    }
    
    // Ajouter un bouton pour voir le statut de l'offre actuelle
    if (AppState.currentOffer) {
        // S'assurer qu'il n'y a pas déjà un bouton de statut
        if (!document.getElementById('offerStatusBtn')) {
            const statusBtn = document.createElement('button');
            statusBtn.id = 'offerStatusBtn';
            statusBtn.className = 'status-btn';
            statusBtn.innerHTML = '<i class="fas fa-chart-line"></i> Statut';
            statusBtn.onclick = () => showOfferStatusModal(AppState.currentOffer.uuid);
            
            // Insérer après le bouton d'offre
            offerButton.parentNode.insertBefore(statusBtn, offerButton.nextSibling);
        }
    } else if (document.getElementById('offerStatusBtn')) {
        // Supprimer le bouton de statut s'il n'y a pas d'offre active
        document.getElementById('offerStatusBtn').remove();
    }
}
