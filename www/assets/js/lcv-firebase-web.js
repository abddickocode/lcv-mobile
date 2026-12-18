/* lcv-firebase-web.js - configuration Firebase pour les notifications du navigateur (FCM web).
   Ces valeurs sont des identifiants publics du projet, faits pour figurer dans le code des pages (ce ne sont pas des secrets).
   Pour activer les notifications Firebase sur le web, renseigner vapidKey avec la clé publique de la console Firebase :
   Paramètres du projet > Cloud Messaging > Configuration Web > Certificats Web Push > Générer une paire de clés (ou Importer).
   Tant que vapidKey est vide, le site garde son système actuel de notifications navigateur (Web Push du serveur). */
window.LCV_FIREBASE = {
  vapidKey: 'BAe6y3ywwVme5JEZNwMUzLTKM4qQ-Kce3Uw0d4W3zinjKhtlffOpUFt6KQCoI-h333_B1CB6PeVzAWScekEm5JE',
  sdk: 'https://www.gstatic.com/firebasejs/13.5.0/',
  config: {
    apiKey: 'AIzaSyApFo2OadFP4gALkWUUdpxa2bYHpqyIGr4',
    authDomain: 'le-coin-ventes.firebaseapp.com',
    projectId: 'le-coin-ventes',
    storageBucket: 'le-coin-ventes.firebasestorage.app',
    messagingSenderId: '798522056953',
    appId: '1:798522056953:web:69c0ad718f59031577c228'
    /* measurementId (Google Analytics) volontairement non utilisé : aucune statistique n'est envoyée à Google. */
  }
};
