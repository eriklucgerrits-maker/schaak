/* Kopieer naar config.js en vul in. Bevat NOOIT sleutels. config.js zit nooit in een update-zip.
   In versie 0.1 draait de app altijd in demo-modus (alles lokaal op het toestel). */
window.MAT_CONFIG = {
  backend: 'demo',            // 'demo' nu; 'appwrite' vanaf fase 2
  appwrite: {
    endpoint: '',             // bijv. https://fra.cloud.appwrite.io/v1 (exact het endpoint van jouw regio)
    projectId: '',
    databaseId: '',
    functions: { challenge: '', respond: '', submitMove: '', drawOffer: '', resign: '' }
  }
};
