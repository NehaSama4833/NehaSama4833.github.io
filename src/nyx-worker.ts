// Runs Nyx's brain on its own thread, so her thinking never makes the page stutter.
import brainFile from '../nyx/brain.bin?url';
import sheet from '../nyx/fact-sheet.md?raw';
import { Nyx } from './nyx-brain.ts';
import { type OpenSource, stillTrue } from './open-source.ts';

const now = Object.values(import.meta.glob<OpenSource>('./data/live.json', { eager: true, import: 'openSource' }))[0];

const nyx = fetch(brainFile).then(async (r) => {
  if (!r.ok) throw new Error(`brain: ${r.status}`);
  return new Nyx(await r.arrayBuffer(), stillTrue(sheet, now));
});
nyx.catch(() => {}); // no connection: whoever asks first gets told below

onmessage = async ({ data }: MessageEvent<{ question: string; earlier?: string | null; look?: boolean }>) => {
  try {
    const brain = await nyx;
    postMessage(data.look ? { look: brain.look(data.question) } : { reply: brain.ask(data.question, { earlier: data.earlier ?? null }) });
  } catch { postMessage({ reply: null }); }
};
