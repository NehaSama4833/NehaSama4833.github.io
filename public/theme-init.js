// Runs before anything is drawn, so a saved night theme doesn't flash light first.
// It also hides the plain-text version of the page. If the site can't start (a very old browser, a broken connection), the plain text comes back.
(function(){
var root=document.documentElement;root.classList.add('js');
if(location.pathname!=='/'||location.hash.length>1)root.classList.add('deep'); // a link to one page: don't flash the home page first
try{if(localStorage.getItem('theme')==='dark')root.classList.add('dark')}catch(e){}
function plain(){if(!window.podReady)root.classList.remove('js')}
addEventListener('error',function(e){if(e.message||(e.target&&e.target.tagName==='SCRIPT'))plain()},true);
setTimeout(plain,12000);
})();
