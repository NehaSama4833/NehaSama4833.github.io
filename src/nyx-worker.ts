// Runs Nyx's brain on its own thread, so her thinking never makes the page stutter.
import brainFile from '../nyx/brain.bin?url';
import sheet from '../nyx/fact-sheet.md?raw';
import { Nyx } from './nyx-brain.ts';

const nyx = fetch(brainFile).then(async (r) => {
  if (!r.ok) throw new Error(`brain: ${r.status}`);
  return new Nyx(await r.arrayBuffer(), sheet);
});

onmessage = async ({ data }: MessageEvent<{ question: string; earlier: string | null }>) => {
  try { postMessage({ reply: (await nyx).ask(data.question, { earlier: data.earlier }) }); } catch { postMessage({ reply: null }); }
};
