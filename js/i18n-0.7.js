/* Extra teksten voor 0.7 (chat, thema, menu). Aanvulling op i18n.js; wijzigt dat bestand niet. */
(function () {
  'use strict';
  if (!window.MAT || !MAT.i18n || !MAT.i18n.addRows) return;
  MAT.i18n.addRows([
    ['nav.main', 'Hoofdmenu', 'Main menu'], ['nav.home', 'Home', 'Home'], ['nav.new', 'Uitdagen', 'Challenge'], ['nav.chat', 'Chat', 'Chat'], ['nav.profile', 'Profiel', 'Profile'],
    ['theme.title', 'Weergave', 'Appearance'], ['theme.auto', 'Automatisch', 'Automatic'], ['theme.day', 'Dag', 'Day'], ['theme.night', 'Nacht', 'Night'],
    ['chat.title', 'Chat', 'Chat'], ['chat.empty', 'Nog geen berichten. Zeg hallo!', 'No messages yet. Say hello!'], ['chat.placeholder', 'Bericht', 'Message'], ['chat.send', 'Versturen', 'Send'],
    ['chat.online', 'Online', 'Online'], ['chat.offline', 'Offline', 'Offline'], ['chat.toGame', 'Naar partij', 'Go to game'], ['chat.today', 'Vandaag', 'Today'], ['chat.yesterday', 'Gisteren', 'Yesterday'],
    ['chat.none', 'Nog geen berichten', 'No messages yet'], ['chat.youPrefix', 'Jij: ', 'You: '], ['chat.noPlayers', 'Er zijn nog geen andere spelers.', 'There are no other players yet.'],
    ['chat.demo', 'Chat werkt alleen met de MAT-server (niet in demo-modus).', 'Chat only works with the MAT server (not in demo mode).'],
    ['chat.cpu', 'Je kunt niet chatten met de computer.', 'You cannot chat with the computer.'],
    ['chat.err.slow_down', 'Even rustig aan: te veel berichten achter elkaar.', 'Slow down: too many messages in a row.'],
    ['chat.err.too_long', 'Dit bericht is te lang (maximaal 500 tekens).', 'This message is too long (500 characters max).'],
    ['chat.err.network', 'Geen verbinding met de server. Probeer het zo opnieuw.', 'No connection to the server. Try again shortly.'],
    ['chat.err.unknown_action', 'De server is nog niet bijgewerkt voor chat (mat_lib.js op de iMac).', 'The server has not been updated for chat yet (mat_lib.js on the iMac).'],
    ['chat.err.auth', 'Log opnieuw in.', 'Please log in again.'],
    ['chat.err.generic', 'Versturen mislukt. Probeer het opnieuw.', 'Sending failed. Please try again.'],
    ['chat.q1', 'Goede zet!', 'Good move!'], ['chat.q2', 'Au!', 'Ouch!'], ['chat.q3', 'Hmm…', 'Hmm…'], ['chat.q4', 'Goed gespeeld', 'Well played'], ['chat.q5', 'Revanche?', 'Rematch?']
  ]);
})();
