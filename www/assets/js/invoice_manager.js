// invoice_manager.js - Gestionnaire de factures côté client

class InvoiceManager {
    constructor() {
        this.apiUrl = 'https://api.lecoinventes.com/invoice_api.php';
        this.userUuid = this.getUserUuid();
        this.currentInvoice = null;
    }
    
    getUserUuid() {
        // Récupérer l'UUID depuis localStorage ou session
        return localStorage.getItem('user_uuid') || 
               sessionStorage.getItem('user_uuid') || 
               'demo-user-uuid';
    }
    
    async getInvoiceDetails(invoiceId) {
        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'get_invoice_details',
                    invoice_id: invoiceId,
                    user_uuid: this.userUuid
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.currentInvoice = data.data.invoice;
                return data.data.invoice;
            } else {
                throw new Error(data.message || 'Erreur inconnue');
            }
        } catch (error) {
            void ('Erreur:', error);
            throw error;
        }
    }
    
    async downloadInvoice(invoiceId, format = 'pdf') {
        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'download_invoice_pdf',
                    invoice_id: invoiceId,
                    user_uuid: this.userUuid
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Créer un lien de téléchargement
                const link = document.createElement('a');
                link.href = data.data.download_url;
                link.download = data.data.filename;
                link.target = '_blank';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                return data.data;
            } else {
                throw new Error(data.message || 'Erreur lors du téléchargement');
            }
        } catch (error) {
            void ('Erreur:', error);
            throw error;
        }
    }
    
    async sendInvoiceEmail(invoiceId, recipientEmail) {
        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'send_invoice_email',
                    invoice_id: invoiceId,
                    user_uuid: this.userUuid,
                    recipient_email: recipientEmail
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                return data.data;
            } else {
                throw new Error(data.message || 'Erreur lors de l\'envoi');
            }
        } catch (error) {
            void ('Erreur:', error);
            throw error;
        }
    }
    
    async getUserInvoices(filters = {}) {
        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'get_user_invoices',
                    user_uuid: this.userUuid,
                    ...filters
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                return data.data;
            } else {
                throw new Error(data.message || 'Erreur lors de la récupération');
            }
        } catch (error) {
            void ('Erreur:', error);
            throw error;
        }
    }
    
    async getInvoiceSummary(period = 'month') {
        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'get_invoice_summary',
                    user_uuid: this.userUuid,
                    period: period
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                return data.data;
            } else {
                throw new Error(data.message || 'Erreur lors de la récupération');
            }
        } catch (error) {
            void ('Erreur:', error);
            throw error;
        }
    }
    
    async validateInvoice(invoiceId) {
        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'validate_invoice',
                    invoice_id: invoiceId
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                return data.data;
            } else {
                throw new Error(data.message || 'Erreur lors de la validation');
            }
        } catch (error) {
            void ('Erreur:', error);
            throw error;
        }
    }
    
    async regenerateInvoice(invoiceId) {
        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    action: 'regenerate_invoice',
                    invoice_id: invoiceId,
                    user_uuid: this.userUuid
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                return data.data;
            } else {
                throw new Error(data.message || 'Erreur lors de la régénération');
            }
        } catch (error) {
            void ('Erreur:', error);
            throw error;
        }
    }
    
    formatCurrency(amount, currency = 'FCFA') {
        return new Intl.NumberFormat('fr-FR', {
            style: 'currency',
            currency: 'XOF',
            currencyDisplay: 'symbol'
        }).format(amount);
    }
    
    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
    
    generateInvoiceQRCode(invoiceId) {
        // Générer un QR code pour la facture
        const qrData = JSON.stringify({
            invoice_id: invoiceId,
            verification_url: `https://lecoinventes.com/verify/${invoiceId}`,
            timestamp: Date.now()
        });
        
        // Dans un cas réel, utiliser une bibliothèque QR code
        return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(qrData)}`;
    }
    
    shareInvoice(invoiceId, platform = 'whatsapp') {
        const invoiceUrl = `https://lecoinventes.com/invoice/${invoiceId}`;
        const message = `Ma facture LeCoinVentes: ${invoiceUrl}`;
        
        let shareUrl;
        
        switch (platform) {
            case 'whatsapp':
                shareUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
                break;
            case 'facebook':
                shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(invoiceUrl)}`;
                break;
            case 'twitter':
                shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}`;
                break;
            case 'email':
                shareUrl = `mailto:?subject=Ma facture LeCoinVentes&body=${encodeURIComponent(message)}`;
                break;
            default:
                shareUrl = invoiceUrl;
        }
        
        window.open(shareUrl, '_blank');
    }
}

// Exporter pour utilisation globale
window.InvoiceManager = InvoiceManager;