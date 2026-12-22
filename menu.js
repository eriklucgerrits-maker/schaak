/* MAT 0.4.1: persistent mobile navigation and version history. */
(function(){'use strict';
 var nav=null, timer=0;
 function route(){return (location.hash||'#/login').replace(/^#\/?/,'').split('/')[0];}
 function render(){
   var r=route();if(r==='login'||!document.querySelector('#view')){if(nav)nav.hidden=true;document.body.classList.remove('mat-has-nav');return;}
   if(!nav){nav=document.createElement('nav');nav.id='mat-bottom-nav';nav.setAttribute('aria-label','Hoofdmenu');nav.innerHTML=
     '<a href="#/home" data-route="home"><span class="mn-icon">⌂</span><span>Home</span></a>'+
     '<a href="#/new" data-route="new"><span class="mn-icon">＋</span><span>Uitdagen</span></a>'+
     '<a href="#/profile" data-route="profile"><span class="mn-icon">♙</span><span>Profiel</span></a>'+
     '<button type="button" id="mat-version-menu"><span class="mn-icon">ⓘ</span><span>Versies</span></button>';
     document.body.appendChild(nav);
     nav.querySelector('#mat-version-menu').addEventListener('click',function(){
       if(window.MAT&&MAT.act&&MAT.act['prof.versions']) MAT.act['prof.versions']();
       else location.hash='#/profile';
     });
   }
   nav.hidden=false;document.body.classList.add('mat-has-nav');
   nav.querySelectorAll('[data-route]').forEach(function(a){var active=a.getAttribute('data-route')===r;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 }
 window.addEventListener('hashchange',render);window.addEventListener('DOMContentLoaded',function(){render();});
 timer=setInterval(render,2500); // keeps state aligned with programmatic navigation
})();
