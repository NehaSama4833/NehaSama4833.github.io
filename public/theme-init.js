// Runs before paint so a saved night theme doesn't flash light first.
try{if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark')}catch{}
