# Le Coin Ventes - application mobile (Capacitor)

Identifiant : com.lecoinventes.app - Nom : Le Coin Ventes
Reference web : ../www (dossier www du projet lecoinventes, copie propre dans ./www, voir ci-dessous).

## Mise a jour du contenu web
    node scripts/sync-web.js        (copie propre de ../www vers ./www, sans secrets ni PHP)
    npx cap sync                    (copie vers android et ios)
Capacitor 9 demande Node 24 ou plus pour la ligne de commande.

## Notifications push (FCM)
Le front (assets/js/push.js) enregistre le jeton FCM aupres de https://api.lecoinventes.com/push_register.php.
Fichiers a fournir (non versionnes) :
- Android : android/app/google-services.json (console Firebase, application Android com.lecoinventes.app)
- iOS : ios/App/App/GoogleService-Info.plist (application iOS com.lecoinventes.app) et ajout au projet Xcode
- iOS : cle APNs (.p8) televersee dans Firebase > Parametres du projet > Cloud Messaging

## Android : AAB signe
1. Creer la cle d'envoi (une seule fois, a conserver) :
   keytool -genkeypair -v -keystore keys/lcv-upload.jks -alias lcv-upload -keyalg RSA -keysize 2048 -validity 10000
2. Copier android/keystore.properties.example en android/keystore.properties et renseigner les mots de passe.
3. Android Studio : Build > Generate Signed App Bundle / APK > Android App Bundle, ou en ligne de commande :
   cd android && ./gradlew bundleRelease
   Sortie : android/app/build/outputs/bundle/release/app-release.aab
4. Play Console : Production ou Test interne > Creer une release > televerser l'AAB (activer Play App Signing).

## iOS : archive App Store
1. Xcode : ouvrir ios/App/App.xcodeproj, cible App > Signing & Capabilities > choisir l'equipe, verifier Push Notifications et Background Modes.
2. Destination "Any iOS Device (arm64)", puis Product > Archive.
3. Organizer > Distribute App > App Store Connect > Upload (ou Export pour obtenir le .ipa signe).
4. Numeros de version : MARKETING_VERSION et CURRENT_PROJECT_VERSION (a incrementer a chaque envoi).

## Versions Android
versionCode et versionName dans android/app/build.gradle (a incrementer a chaque envoi).

## API et CORS
CapacitorHttp est active : les appels fetch/XHR passent par le reseau natif (pas de blocage CORS).
Si vous le desactivez, autorisez les origines https://localhost (Android) et capacitor://localhost (iOS) cote API.
