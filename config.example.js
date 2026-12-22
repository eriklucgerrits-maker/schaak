/* MAT-instellingen. Bevat NOOIT sleutels of pincodes. config.js zit nooit in een update-zip.
   backend: 'pocketbase' = spelen via de server (standaard sinds 0.2); 'demo' = alles lokaal op het toestel.
   Met ?demo=1 achter het adres draait de app altijd in demo-modus. */
window.MAT_CONFIG = {
  backend: 'pocketbase',
  pocketbase: {
    url: '',          /* vast serveradres, bijv. https://mat.jouwdomein.nl */
    serverFile: ''    /* 'server.json' = serveradres uit dat bestand lezen (GitHub Pages + wisselende tunnel).
                         Allebei leeg = zelfde adres als de app (PocketBase serveert de app vanuit pb_public) */
  }
};
