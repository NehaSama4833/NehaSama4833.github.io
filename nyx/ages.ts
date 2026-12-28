// The younger Nyxes for the slider in her notebook: grades each one on the exam nobody studies for, and writes nyx/ages.json.
//
//   python nyx/train.py --keep 0,0.5,1,2 ...      keeps her as she was after those minutes
//   python nyx/export.py nyx/build 0.65 after-2.pt      packs one of them
//   node nyx/ages.ts
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { mark, open, paper, share } from './gate.ts';

const here = new URL('ages/', import.meta.url), exam = paper('fresh');
const ages = readdirSync(here).filter((f) => f.endsWith('.bin')).map((f) => Number(f.slice(0, -4))).sort((a, b) => a - b).map((minutes) => {
  const nyx = open(readFileSync(new URL(`${minutes}.bin`, here)));
  return { minutes, right: +(100 * share(exam.map((q) => mark(nyx, q)).join(''), 'r')).toFixed(1) };
});
writeFileSync(new URL('../ages.json', here), JSON.stringify(ages, null, 1) + '\n');
console.log(ages);
