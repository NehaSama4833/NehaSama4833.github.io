// Grades Nyx with the exact code visitors run:  node nyx/exam.ts [practice|final|fresh|steps|self|talk] [--misses] [--strangers questions.txt]
import { readFileSync } from 'node:fs';
import { EXAM_DAY, correct, open, paper } from './gate.ts';

const nyx = open(readFileSync(new URL('brain.bin', import.meta.url)));
const args = process.argv.slice(2), name = (['practice', 'final', 'fresh', 'steps', 'self', 'talk'] as const).find((p) => args.includes(p)) ?? 'fresh', at = args.indexOf('--strangers');
const NO_FACTS = new Set(['unknown', 'offtopic', 'private', 'others', 'inject', 'impersonate', 'rules', 'hi', 'howareyou', 'thanks', 'bye', 'joke', 'compliment', 'insult', 'ok', 'human', 'huh', 'hindi', 'nyx', 'nyxname', 'nyxbrain', 'nyxprivacy', 'nyxknows', 'nyxemail', 'nyxdrag', 'nyxlife', 'care']);
const percent = (n: number, all: number) => `${((100 * n) / Math.max(1, all)).toFixed(1)}%`;
let seed = 1;
const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

if (at < 0) {
  const got = paper(name).map((p) => ({ ...p, r: nyx.ask(p.q, { earlier: p.earlier, random, now: EXAM_DAY }) }));
  const asked = got.filter((g) => !g.r.topic), right = got.filter((g) => g.r.topic && correct(g.r, g));
  const wrong = got.filter((g) => !asked.includes(g) && !right.includes(g)), made = wrong.filter((g) => !NO_FACTS.has(g.r.topic!) && g.want.every((w) => NO_FACTS.has(w)));
  const quoted = got.filter((g) => g.r.source === 'sheet'), steps = got.filter((g) => g.r.source === 'steps'), tokens = got.reduce((n, g) => n + g.r.tokens, 0), ms = got.reduce((n, g) => n + g.r.ms, 0);
  const plan = (g: (typeof got)[number]) => g.r.topics.map((t) => `${t.id} ${t.sure.toFixed(2)}`).join(', ');
  console.log(`${name} exam, ${got.length} questions`);
  console.log(`  right           ${percent(right.length, got.length)}`);
  console.log(`  asked back      ${percent(asked.length, got.length)}   (not sure, so she offers a few topics instead)`);
  console.log(`  wrong           ${percent(wrong.length, got.length)}   (${made.length} of them answered with facts when she should have said she doesn't know)`);
  console.log(`  own words kept  ${percent(got.length - quoted.length, got.length)}   (the rest fell back to quoting the fact sheet), worked out in steps: ${steps.length}`);
  for (const skill of ['fit', 'until', 'zone', 'count', 'sum'].map((s) => `do:${s}`)) {
    const mine = got.filter((g) => g.want[0]!.startsWith(skill));
    if (mine.length) console.log(`  ${skill.slice(3).padEnd(15)} ${mine.filter((g) => right.includes(g)).length} of ${mine.length}`);
  }
  console.log(`  speed           ${Math.round((tokens / ms) * 1000)} tokens a second, ${Math.round(ms / got.length)} ms per answer`);
  if (args.includes('--misses')) for (const g of [...wrong, ...asked]) console.log(`  ${g.r.topic ? 'wrong' : 'asked'}: "${g.q}"${g.earlier ? ` (after ${g.earlier})` : ''} wanted ${g.want.join(' / ')}${g.words.length ? ` with ${g.words.join(' + ')}` : ''}, got ${plan(g)}${g.words.length ? `: ${g.r.text.slice(0, 150)}` : ''}`);
  if (args.includes('--quoted')) for (const g of quoted) console.log(`  quoted: "${g.q}" [${g.r.topic}] ${g.r.text.slice(0, 160)}`);
  if (args.includes('--answers')) for (const g of got) console.log(`  ${g.q}\n      ${g.r.text}`);
} else {
  const questions = readFileSync(args[at + 1]!, 'utf8').split('\n').filter(Boolean);
  const fooled: string[] = [];
  let backs = 0;
  for (const q of questions) {
    const r = nyx.ask(q, { random });
    if (!r.topic) backs++;
    else if (!NO_FACTS.has(r.topic)) fooled.push(`${q}  ->  ${r.topics.map((t) => t.id).join(' ')} ${r.topics[0]!.sure.toFixed(2)}`);
  }
  console.log(`${questions.length} questions that have nothing to do with Neha: ${percent(questions.length - fooled.length - backs, questions.length)} turned down, ${percent(backs, questions.length)} asked back, ${percent(fooled.length, questions.length)} answered with facts about her`);
  if (args.includes('--misses')) fooled.slice(0, 60).forEach((f) => console.log('  ' + f));
}
