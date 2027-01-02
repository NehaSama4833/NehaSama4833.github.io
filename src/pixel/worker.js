// The pixel lives here, away from the page, so that the picture stays smooth.
import { Pixel, brightest, dirt } from './pixel.js';
let pixel, run = 0;
onmessage = async ({ data }) => {
  if ('dirt' in data) { dirt.much = data.dirt; return; }
  const me = ++run; if (!data.length) return;
  try {
    pixel ??= new Pixel(data.model); pixel.t = 0; const t0 = performance.now(); let id = 1, colours = 0; postMessage({ ready: 1 });
    for (let i = 0; i < data.length; i++) {
      const r = pixel.read(id); colours += r.colours; await new Promise((go) => setTimeout(go)); if (me !== run) return;
      id = brightest(r.scores); if (id === 1) break; postMessage({ word: id, film: r.film, parts: r.parts, colours, time: (performance.now() - t0) / 1000 });
    }
    postMessage({ end: 1 });
  } catch (e) { pixel = null; postMessage({ error: String(e) }); }
};
