import { defineConfig } from 'vite';

export default defineConfig({
  base: '/',
  build: {
    target: 'es2022',
    // Keep fonts as real files, not data: URLs, so the CSP can stay at font-src 'self'.
    assetsInlineLimit: 0,
    sourcemap: false,
    // GitHub Pages serves 404.html for addresses that don't exist.
    rolldownOptions: { input: ['index.html', '404.html'] },
    // three.js alone is ~450 kB minified; one bundle is fine for this site.
    chunkSizeWarningLimit: 800,
  },
});
