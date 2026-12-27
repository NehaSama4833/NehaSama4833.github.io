import { pathToFileURL } from 'node:url';
import { type Plugin, defineConfig } from 'vite';
import { writePages } from './scripts/pages.ts';

// every page gets its own address and its own preview (see scripts/pages.ts)
let dist = 'dist';
const pages: Plugin = { name: 'pages', apply: 'build', configResolved: (c) => { dist = c.build.outDir; }, closeBundle: () => { console.log(`${writePages(pathToFileURL(`${dist}/`))} pages written`); } };

export default defineConfig({
  base: '/',
  plugins: [pages],
  build: {
    target: 'es2022',
    // Keep fonts as real files, not data: URLs, so the CSP can stay at font-src 'self'.
    assetsInlineLimit: 0,
    sourcemap: false,
    // GitHub Pages serves 404.html for addresses that don't exist.
    rolldownOptions: { input: ['index.html', '404.html', 'q/index.html'] },
    // three.js alone is ~450 kB minified; one bundle is fine for this site.
    chunkSizeWarningLimit: 800,
  },
});
