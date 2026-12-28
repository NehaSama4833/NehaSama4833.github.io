// How small can Nyx's short-term memory (her KV cache) get before her answers change?
//
//   node nyx/cache.ts            takes the exams she never studied with 8 bits per number, 6, 5 ... 1, compares every answer with the 32-bit one, and writes nyx/cache.json
//   node nyx/cache.ts 2/32 32/2  only the keys get smaller, or only the values, and nothing is written
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { correct, EXAM_DAY, open, paper } from './gate.ts';

const sizes = (arg: string) => { const [keys = 32, values = keys] = arg.split('/').map(Number); return { keys, values }; };
const questions = (['fresh', 'steps', 'self'] as const).flatMap(paper), one = process.argv.indexOf('--one');

if (one > 0) { // one size: the plan, the words and whether it was right, for every question
  const nyx = open(readFileSync(new URL('brain.bin', import.meta.url)));
  nyx.cache = sizes(process.argv[one + 1]!);
  console.log(JSON.stringify(questions.map((q) => {
    const reply = nyx.ask(q.q, { earlier: q.earlier, now: EXAM_DAY, random: () => 0.5 }); // no luck involved: the same dice every time
    return { plan: reply.topic ? reply.topics.map((t) => t.id).join(' ') : 'asks back', text: reply.text, right: Boolean(reply.topic) && correct(reply, q) };
  })));
} else {
  type Answer = { plan: string; text: string; right: boolean };
  const own = process.argv.slice(2), args = ['32', ...(own.length ? own : ['8', '6', '5', '4', '3', '2', '1'])], answers: Answer[][] = [], waiting = [...args.keys()], me = fileURLToPath(import.meta.url);
  const sit = (arg: string) => new Promise<Answer[]>((done, fail) => { execFile(process.execPath, [me, '--one', arg], { maxBuffer: 1e8 }, (e, out) => (e ? fail(e) : done(JSON.parse(out) as Answer[]))); });
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, async () => { for (let i = waiting.shift(); i !== undefined; i = waiting.shift()) answers[i] = await sit(args[i]!); }));
  const { shape } = open(readFileSync(new URL('brain.bin', import.meta.url))).header, size = shape.dim / shape.heads;
  const bytes = (bits: number) => shape.layers * shape.heads * (bits === 32 ? size * 4 : (size * bits) / 8 + 8); // for one token: the numbers, plus the lowest one and the step for each head
  const percent = (yes: number) => +((100 * yes) / questions.length).toFixed(1);
  const results = args.map((bits, i) => ({
    bits, bytes: bytes(sizes(bits).keys) + bytes(sizes(bits).values), questions: questions.length,
    right: percent(answers[i]!.filter((a) => a.right).length),
    otherTopic: percent(answers[i]!.filter((a, j) => a.plan !== answers[0]![j]!.plan).length),
    otherWords: percent(answers[i]!.filter((a, j) => a.text !== answers[0]![j]!.text).length),
  }));
  console.table(results);
  if (!own.length) writeFileSync(new URL('cache.json', import.meta.url), `[\n${results.map((r) => ` ${JSON.stringify({ ...r, bits: Number(r.bits) })}`).join(',\n')}\n]\n`);
}
