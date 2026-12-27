// Entry point. Vite bundles everything below into one script file,
// so the page needs no CDN and no inline scripts (see the CSP in index.html).

// Fonts, self-hosted (latin only, to keep the download small).
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/geist/latin-400.css';
import '@fontsource/geist/latin-500.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/caveat/latin-400.css';
import '@fontsource/caveat/latin-600.css';
import '@fontsource/caveat/latin-700.css';
import '@fontsource/kalam/latin-300.css';
import '@fontsource/kalam/latin-400.css';

import '@fontsource-variable/funnel-display/wght.css';

import './styles/site.css';
import './styles/home.css';
import './app.js';

// The site is up, so the plain-text version of the page isn't needed (see public/theme-init.js).
(window as Window & { podReady?: boolean }).podReady = true;
document.documentElement.classList.add('js');
