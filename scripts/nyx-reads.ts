// Runs every night after the ingest: did Nyx really get my newest article? If not, nothing is deployed and the old site stays up.
//   node scripts/nyx-reads.ts
import { readFileSync } from 'node:fs';
import { Nyx } from '../src/nyx-brain.ts';
import { newestOf, titleOf, withNewest } from '../src/newest.ts';
import type { Live } from './contract.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url)), { articles } = (JSON.parse(read('src/data/live.json').toString()) as Live).medium, newest = newestOf(articles);
const bytes = read('nyx/brain.bin'), nyx = new Nyx(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, withNewest(read('nyx/fact-sheet.md').toString(), articles));
for (const question of ["what's her newest article", 'her latest post']) {
  const { text, links } = nyx.ask(question);
  if (newest ? !text.includes(titleOf(newest)) || !links.some((l) => l.url === newest.url) : text.includes('newest article is')) throw new Error(`asked "${question}", Nyx said: ${text}`);
}
console.log(newest ? `nyx has read "${newest.title}"` : 'no articles tonight, and nyx does not make one up');
