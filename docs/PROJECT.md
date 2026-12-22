# MAT | PROJECT

Versie **0.4.0 (frontend-preview)**, gebaseerd op de door Erik aangeleverde 0.3.0-bestanden.

## Gebouwd
- Draaien met één vinger, zoomen met twee vingers, camera herstellen.
- Drie kleur-/materiaalvarianten: Obsidiaan, Marmer en Koninklijk. Dit zijn nog geen nieuwe gedetailleerde modellen.
- Eigen avatar lokaal op het apparaat, niet gedeeld.
- Experimentele 2D-zwaarden en zoom tijdens een slag, bovenop bestaande 3D-fragmenten. Nog geen volledig 3D-gevecht met rigged zwaarden.

## Nog nodig voor de serverfase
- `pb_hooks/mat.pb.js`, `pb_hooks/mat_lib.js`, `pb_migrations/1766400000_mat_init.js` en huidige PocketBase-frontend `js/store-pb.js` om admin toevoegen, online presence en gedeelde avatar veilig te bouwen.
- Pushmeldingen bij gesloten iPhone-webapp vragen een push-subscription en web-push serverimplementatie (VAPID, service-worker push handler, notificatie-instellingen).
- Online status moet op server gebaseerd zijn op heartbeat en vervaltijd; nooit afleiden uit enkel een open browser.
- Werkende 0.3.1-frontend is niet aangeleverd; deze preview is gebaseerd op 0.3.0. Niet blind over een nieuwere versie publiceren.
