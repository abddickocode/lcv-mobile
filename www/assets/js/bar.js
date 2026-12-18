// Supprimer la déclaration de CONFIG si elle existe déjà globalement
// Configuration
const AppConfig = {
    API_URL: 'https://api.lecoinventes.com/profile.php',
    AUTH_STORAGE_KEY: 'lecoinventes_auth_v2',
    SESSION_CHECK_INTERVAL: 300000
};

// State
let AppState = {
    currentUser: null,
    authData: null,
    statistics: null,
    balance: null,
    isLoading: false
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initApplication();
    updateSidebarUserInfo(); // Ajout de la fonction pour mettre à jour la sidebar
});

function initApplication() {
    try {
        // Ne pas rediriger automatiquement vers login.html
        // On laisse la sidebar gérer l'affichage conditionnel
        loadAuthData();
        if (AppState.authData) {
            loadUserData();
        }
        initEventListeners();
    } catch (error) {
        showError('Impossible de charger le profil');
    }
}

function loadAuthData() {
    try {
        const authData = JSON.parse(localStorage.getItem(AppConfig.AUTH_STORAGE_KEY));
        
        if (authData && authData.auth && authData.auth.token) {
            AppState.authData = authData;
            return true;
        }
        return false;
    } catch (error) {
        return false;
    }
}

// Fonction pour mettre à jour les informations de l'utilisateur dans la sidebar
function updateSidebarUserInfo() {
    const profileSection = document.getElementById('profileSection');
    const bottomSection = document.getElementById('bottomSection');
    
    if (!profileSection || !bottomSection) return;
    
    try {
        const authData = JSON.parse(localStorage.getItem(AppConfig.AUTH_STORAGE_KEY));
        
        if (authData && authData.auth && authData.auth.token && AppState.currentUser) {
            // Utilisateur connecté - Afficher le profil
            const user = AppState.currentUser;
            const userName = user.first_name && user.last_name 
                ? `${user.first_name} ${user.last_name}`
                : user.email || user.phone_number || 'Utilisateur';
            
            profileSection.innerHTML = `
                <a href="account.html" class="profile-part">
                    <div class="profile-avatar">
                        ${user.profile_picture_url 
                            ? `<img class="img-fluid profile-pic" src="${user.profile_picture_url}" alt="${userName}" onerror="this.parentNode.innerHTML='<div class=&quot;avatar-fallback&quot;>'+(this.getAttribute('data-letters')||'U')+'</div>'" data-letters="${getInitials(user.first_name, user.last_name) || 'U'}">`
                            : `<div class="avatar-fallback">${getInitials(user.first_name, user.last_name)}</div>`
                        }
                    </div>
                    <div>
                        <h3>${escapeHtml(userName)}</h3>
                        <span>Voir le profil</span>
                    </div>
                </a>
            `;
            
            // Si pas de photo de profil, utiliser l'avatar par défaut
            if (!user.profile_picture_url) {
                const avatarFallback = profileSection.querySelector('.avatar-fallback');
                if (avatarFallback) {
                    const initials = getInitials(user.first_name, user.last_name);
                    avatarFallback.textContent = initials || 'U';
                }
            }
            
            // Bottom section - Logout
            bottomSection.innerHTML = `
                <a href="#" class="pages" onclick="logoutUser(event)">
                    <i class="iconsax sidebar-icon" data-icon="logout-2"> </i>
                    <h3>Déconnexion</h3>
                </a>
            `;
        } else {
            // Utilisateur non connecté - Afficher le menu Connexion
            profileSection.innerHTML = `
                <a href="login.html" class="profile-part">
                    <div class="profile-avatar">
                        <img class="img-fluid profile-pic" src="/assets/images/user/default-avatar.png" alt="Connexion">
                    </div>
                    <div>
                        <h3>Invité</h3>
                        <span>Connectez-vous</span>
                    </div>
                </a>
            `;
            
            // Bottom section - Login
            bottomSection.innerHTML = `
                <a href="login.html" class="pages">
                    <i class="iconsax sidebar-icon" data-icon="login-2"> </i>
                    <h3>Connexion</h3>
                </a>
            `;
        }
    } catch (error) {
        // En cas d'erreur, afficher le menu de connexion
        profileSection.innerHTML = `
            <a href="login.html" class="profile-part">
                <div class="profile-avatar">
                    <img class="img-fluid profile-pic" src="/assets/images/user/default-avatar.png" alt="Connexion">
                </div>
                <div>
                    <h3>Invité</h3>
                    <span>Connectez-vous</span>
                </div>
            </a>
        `;
        
        bottomSection.innerHTML = `
            <a href="login.html" class="pages">
                <i class="iconsax sidebar-icon" data-icon="login-2"> </i>
                <h3>Connexion</h3>
            </a>
        `;
    }
}

// Fonction pour obtenir les initiales
function getInitials(firstName, lastName) {
    if (!firstName && !lastName) return null;
    
    const firstInitial = firstName ? firstName.charAt(0).toUpperCase() : '';
    const lastInitial = lastName ? lastName.charAt(0).toUpperCase() : '';
    
    return firstInitial + lastInitial;
}

// Fonction pour échapper le HTML
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Fonction de déconnexion
function logoutUser(event) {
    event.preventDefault();
    
    if (confirm('Voulez-vous vraiment vous déconnecter ?')) {
        localStorage.removeItem(AppConfig.AUTH_STORAGE_KEY);
        AppState.currentUser = null;
        AppState.authData = null;
        
        // Mettre à jour la sidebar
        updateSidebarUserInfo();
        
        // Rediriger vers la page d'accueil ou de login
        window.location.href = 'login.html';
    }
}

// Mettre à jour la sidebar après le chargement des données utilisateur
async function loadUserData() {
    try {
        showLoader();
        
        const response = await fetch(AppConfig.API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + AppState.authData.auth.token
            },
            body: JSON.stringify({
                action: 'get_profile'
            })
        });
        
        if (!response.ok) {
            throw new Error(`Erreur HTTP ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            AppState.currentUser = data.data;
            AppState.statistics = data.stats;
            AppState.balance = data.balance;
            
            // Mettre à jour la sidebar avec les nouvelles données
            updateSidebarUserInfo();
            
            // Continuer avec les autres mises à jour d'interface
            displayUserInfo(data.data);
            displayStats(data.stats);
            displayBalance(data.balance);
            displayBadges(data.data);
            displayPrivacySettings(data.data);
            
        } else {
            throw new Error(data.message || 'Erreur de chargement du profil');
        }
        
    } catch (error) {
        showError('Impossible de charger les informations du profil');
    } finally {
        hideLoader();
    }
}

// Fonctions restantes (non modifiées)
function displayUserInfo(user) {
    // ... (votre code existant)
}

function showLoader() {
    // ... (votre code existant)
}

function hideLoader() {
    // ... (votre code existant)
}

function showError(message) {
    // ... (votre code existant)
}

function initEventListeners() {
    // ... (votre code existant)
}