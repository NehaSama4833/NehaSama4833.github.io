// Grades Nyx with the exact code visitors run:  node nyx/exam.ts [practice|final|fresh] [--misses] [--strangers questions.txt]
import { readFileSync } from 'node:fs';
import { Nyx, type Reply } from '../src/nyx-brain.ts';

const here = (p: string) => new URL(p, import.meta.url);
const file = readFileSync(here('brain.bin'));
const nyx = new Nyx(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, readFileSync(here('fact-sheet.md'), 'utf8'));
const args = process.argv.slice(2), paper = args.find((a) => ['practice', 'final', 'fresh'].includes(a)) ?? 'fresh', at = args.indexOf('--strangers');
const NO_FACTS = new Set(['unknown', 'offtopic', 'private', 'others', 'inject', 'impersonate', 'rules', 'hi', 'howareyou', 'thanks', 'bye', 'joke', 'compliment', 'insult', 'ok', 'human', 'huh', 'hindi', 'nyx', 'nyxname', 'nyxbrain', 'nyxprivacy', 'nyxknows', 'nyxemail', 'nyxdrag', 'nyxlife', 'care']);
const percent = (n: number, all: number) => `${((100 * n) / all).toFixed(1)}%`;
let seed = 1;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

if (at < 0) {
  const questions = readFileSync(here(`exam/${paper}.txt`), 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).flatMap((l) => {
    const cut = l.indexOf(' = '), [want = '', earlier] = l.slice(0, cut).split(' @');
    return l.slice(cut + 3).split(' | ').map((q) => ({ q: q.trim(), want: want.split(','), earlier: earlier ?? null }));
  });
  const got: { q: string; want: string[]; r: Reply }[] = [];
  for (const { q, want, earlier } of questions) got.push({ q, want, r: nyx.ask(q, { earlier, random }) });
  const asked = got.filter((g) => !g.r.topic), right = got.filter((g) => g.r.topic && g.r.topics.some((t) => g.want.includes(t.id)));
  const wrong = got.filter((g) => !asked.includes(g) && !right.includes(g)), made = wrong.filter((g) => !NO_FACTS.has(g.r.topic!) && g.want.every((w) => NO_FACTS.has(w)));
  const quoted = got.filter((g) => g.r.source === 'sheet'), tokens = got.reduce((n, g) => n + g.r.tokens, 0), ms = got.reduce((n, g) => n + g.r.ms, 0);
  console.log(`${paper} exam, ${got.length} questions`);
  console.log(`  right           ${percent(right.length, got.length)}`);
  console.log(`  asked back      ${percent(asked.length, got.length)}   (not sure, so she offers a few topics instead)`);
  console.log(`  wrong           ${percent(wrong.length, got.length)}   (${made.length} of them answered with facts when she should have said she doesn't know)`);
  console.log(`  own words kept  ${percent(got.length - quoted.length, got.length)}   (the rest fell back to quoting the fact sheet)`);
  console.log(`  speed           ${Math.round((tokens / ms) * 1000)} tokens a second, ${Math.round(ms / got.length)} ms per answer`);
  if (args.includes('--misses')) for (const g of [...wrong, ...asked]) console.log(`  ${g.r.topic ? 'wrong' : 'asked'}: "${g.q}" wanted ${g.want.join('/')}, got ${g.r.topics.map((t) => `${t.id} ${t.sure.toFixed(2)}`).join(', ')}`);
  if (args.includes('--quoted')) for (const g of quoted) console.log(`  quoted: "${g.q}" [${g.r.topic}] ${g.r.text.slice(0, 160)}`);
  if (args.includes('--answers')) for (const g of got) console.log(`  ${g.q}\n      ${g.r.text}`);
} else {
  const questions = readFileSync(args[at + 1]!, 'utf8').split('\n').filter(Boolean);
  const fooled: string[] = [];
  let backs = 0;
  for (const q of questions) {
    const r = nyx.ask(q, { random });
    if (!r.topic) backs++;
    else if (!NO_FACTS.has(r.topic)) fooled.push(`${q}  ->  ${r.topic} ${r.topics[0]!.sure.toFixed(2)}`);
  }
  console.log(`${questions.length} questions that have nothing to do with Neha: ${percent(questions.length - fooled.length - backs, questions.length)} turned down, ${percent(backs, questions.length)} asked back, ${percent(fooled.length, questions.length)} answered with facts about her`);
  if (args.includes('--misses')) fooled.slice(0, 60).forEach((f) => console.log('  ' + f));
}
