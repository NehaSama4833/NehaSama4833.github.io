// Runs Nyx's brain on its own thread, so her thinking never makes the page stutter.
import brainFile from '../nyx/brain.bin?url';
import sheet from '../nyx/fact-sheet.md?raw';
import { Nyx, type Options } from './nyx-brain.ts';
import { type Article, withNewest } from './newest.ts';
import { type OpenSource, stillTrue } from './open-source.ts';

const now = Object.values(import.meta.glob<OpenSource>('./data/live.json', { eager: true, import: 'openSource' }))[0], medium = Object.values(import.meta.glob<{ articles: Article[] }>('./data/live.json', { eager: true, import: 'medium' }))[0];
const younger = import.meta.glob<string>('../nyx/ages/*.bin', { eager: true, query: '?url', import: 'default' }); // Nyx after 1 minute, 2 minutes... (nyx-ages.ts)

const brains = new Map<string, Promise<Nyx>>();
function wake(file: string): Promise<Nyx> {
  const nyx = brains.get(file) ?? fetch(file).then(async (r) => {
    if (!r.ok) throw new Error(`brain: ${r.status}`);
    return new Nyx(await r.arrayBuffer(), withNewest(stillTrue(sheet, now), medium?.articles));
  });
  nyx.catch(() => brains.delete(file)); // no connection: whoever asks gets told below, and can try again
  brains.set(file, nyx);
  return nyx;
}
if (self.name !== 'ages') void wake(brainFile); // the slider only loads the ones people pick

onmessage = async ({ data: { question, look, age, n, ...options } }: MessageEvent<{ question: string; look?: boolean; age?: string; n?: number } & Options>) => {
  try {
    const brain = await wake((age && younger[`../nyx/ages/${age}.bin`]) || brainFile);
    postMessage(look ? { n, look: brain.look(question, options) } : { reply: brain.ask(question, options) });
  } catch { postMessage({ reply: null }); }
};
