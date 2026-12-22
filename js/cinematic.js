/* MAT Cinematic: visual layer, never modifies a move or the server. */
(function(){'use strict';
 var MAT=window.MAT=window.MAT||{};
 var KEY='mat.cinematic.settings';
 var defaults={effects:'all',speed:'normal',sound:false};
 function read(){try{return Object.assign({},defaults,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){return Object.assign({},defaults);}}
 function save(s){localStorage.setItem(KEY,JSON.stringify(s));}
 var labels={shatter:'OBSIDIAANBREUK',implode:'IMPLOSIE',sink:'VERZINKING',split:'SPLIJTING',melt:'SMELTPUNT',dust:'STOFSTORM',cubes:'FRAGMENTATIE',sparks:'AMBERSTORM'};
 function sound(){if(!read().sound)return;try{var C=window.AudioContext||window.webkitAudioContext;if(!C)return;var c=new C(),o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.value=140;g.gain.value=.025;o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.12);o.onended=function(){c.close();};}catch(e){}}
 var current=null;
 function close(){if(!current)return;current.remove();current=null;}
 function overlay(board,move){
   close();var s=read();if(!move.captured||s.effects==='off'||(s.effects==='special'&&move.flags!=='e'&&!move.promotion))return null;
   var el=document.createElement('div');el.className='cinematic-hud';el.setAttribute('aria-live','polite');
   el.innerHTML='<div class="battle-scene" aria-hidden="true"><span class="battle-sword sword-left">⚔</span><span class="battle-impact">✦</span><span class="battle-sword sword-right">⚔</span><span class="battle-shards">✧ ✦ ✧</span></div><div class="cinematic-label"><span class="cinematic-kicker">MAT / CINEMATIC</span><strong>SLAG</strong></div><button type="button" class="cinematic-skip">Overslaan</button><div class="cinematic-progress"></div>';
   board.el.appendChild(el);current=el;
   var btn=el.querySelector('button');btn.addEventListener('click',function(){if(board.skipAnimation)board.skipAnimation();close();});
   requestAnimationFrame(function(){el.classList.add('visible');});return el;
 }
 MAT.cinematic={read:read,save:save,sound:sound,close:close,overlay:overlay,labels:labels};
})();
