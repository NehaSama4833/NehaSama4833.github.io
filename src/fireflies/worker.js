// The fireflies think here, so that the forest stays smooth.
import { Forest, caught, count, highest, readModel, watch } from './glow.js';
let model, run = 0;
onmessage = async ({ data }) => {
  if ('caught' in data) { caught.who = data.caught; return; }
  const me = ++run; if (!data.length) return;
  try {
    model ??= readModel(data.model); count.sums = 0; const forest = new Forest(model), t0 = performance.now(); let id = 1; postMessage({ ready: 1 });
    watch.done = (film) => postMessage({ film: film.slice() });
    for (let i = 0; i < data.length; i++) {
      watch.film = new Int32Array(102 * 15); watch.when = count.circles + 200 + (i * 7919) % 30000;      // one group of 32 circles per word gets filmed
      const steps = forest.read(id); let r = steps.next(); while (!r.done) r = steps.next();
      await new Promise((go) => setTimeout(go)); if (me !== run) return;                                 // did somebody press stop?
      id = highest(r.value); if (id === 1) break; postMessage({ word: id, sums: count.sums, time: (performance.now() - t0) / 1000 });
    }
    postMessage({ end: 1 });
  } catch (e) { postMessage({ error: String(e) }); }
};
