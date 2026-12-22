/* Spelers voor de demo-modus. Pincodes staan hier NIET; alleen een SHA-256-hash.
   Let op: een 4-cijferige code is met een hash nog steeds snel te raden. Dit is een drempel, geen slot.
   Echte beveiliging komt in fase 2 via Appwrite (server, met limiet op pogingen). */
(function () {
  window.MAT = window.MAT || {};
  window.MAT.DEMO_SEED = {
    users: [
      { id: 'u_erik', name: 'Erik', role: 'admin', pinHash: 'e76a7f0cbb9741d6d6933253c474af6c27cac1aa8813966325535ffe22edd998' },
      { id: 'u_oscar', name: 'Oscar', role: 'player', pinHash: 'a07fbf075e28210e918e8d2675e6c3aecda12342fdcf3eeeb8ac68a9ef7e6c07' },
      { id: 'u_hanna', name: 'Hanna', role: 'player', pinHash: '9bc1cc50b3af73141dfac9215ba0b7bb66c39ddf24150a473fc120722b6046a7' },
      { id: 'u_eva', name: 'Eva', role: 'player', pinHash: '952b28a221b9e3ea5636b787061f30c639b4e1b7720b12f1de58391893ae9d34' }
    ]
  };
})();
