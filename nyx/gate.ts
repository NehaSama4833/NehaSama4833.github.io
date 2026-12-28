// The release gate. A new brain only goes live if it makes nothing up and isn't worse than the one that is live now.
//
//   node nyx/gate.ts --release v4 "what changed"   grades nyx/brain.bin and, if it passes, adds it to nyx/versions.json
//   node nyx/gate.ts                               says which version nyx/brain.bin is (npm test checks this before every deploy)
//
// "Isn't worse" is not "has a higher score". Two versions always differ a little, and regress showed how often that
// is only luck. So both answer the same questions, and a release is blocked only if the gap is too big to be luck.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { GONE, Nyx, type Reply } from '../src/nyx-brain.ts';

export type Version = {
  version: string;
  date: string;
  status: 'live' | 'retired' | 'never live';
  note: string;
  brain: string;                                              // fingerprint of what she learned and the papers it was graded on
  results: string;                                            // one letter per question on the fresh paper: r right, a asked back, w wrong topic
  thinking?: string;                                          // the same for the questions that need thinking (she learned that in v3)
  herself?: string;                                           // the same for the questions about how she was made (she learned that in v4)
  people?: string;                                            // the same for what people asked on X when she went open source, and small talk (v5)
  invented: { answers: number; found: number };               // sentences or numbers that are not on the sheet or in her lessons
  gate?: { against: string; better: number; worse: number; luck: number }; // compared with the version that was live before
};

const here = (p: string): URL => new URL(p, import.meta.url);
const text = (p: string): string => readFileSync(here(p), 'utf8');
const LEAST = 0.8, LUCK = 0.05;
export const EXAM_DAY = new Date('2026-12-25T15:00:00Z'); // "how long until" has a different answer every day, so every exam is taken on this one

export const versions = (): Version[] => JSON.parse(text('versions.json')) as Version[];
// What makes a version: her weights, her words and her topics. The facts and button texts packed next to them can
// change without a new version, because every answer is checked against the fact sheet anyway.
export function fingerprint(brain: Uint8Array): string {
  const end = 4 + new DataView(brain.buffer, brain.byteOffset).getUint32(0, true);
  const { shape, unsure, special, chars, merges, topics, tensors } = JSON.parse(new TextDecoder().decode(brain.subarray(4, end))) as Nyx['header'];
  const learned = JSON.stringify([shape, unsure, special, chars, merges, topics.map((t) => t.id), tensors]);
  const papers = text('exam/fresh.txt') + (topics.some((t) => t.id.startsWith('do:')) ? text('exam/steps.txt') : '');
  return createHash('sha256').update(learned).update(brain.subarray(end)).update(papers).digest('hex').slice(0, 12);
}

export function open(file: Uint8Array): Nyx {
  return new Nyx(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, text('fact-sheet.md'));
}

type Question = { q: string; want: string[]; earlier: string | null; words: string[] };
// The other papers she never studies: the file, a topic that only versions who learned it know, and what it is about.
export const OTHERS = { thinking: ['steps', 'do:fit', 'when she has to think'], herself: ['self', 'nyxsize', 'about how she was made'], people: ['talk', 'nyxown', 'on what people asked on X'] } as const;
type Others = Partial<Record<keyof typeof OTHERS, string>>;
const others = Object.entries(OTHERS) as [keyof typeof OTHERS, (typeof OTHERS)[keyof typeof OTHERS]][];

export function paper(name: 'fresh' | 'practice' | 'final' | 'steps' | 'self' | 'talk'): Question[] {
  return text(`exam/${name}.txt`).split('\n').filter((l) => l && !l.startsWith('#')).flatMap((l) => {
    const cut = l.indexOf(' = '), [want = '', earlier] = l.slice(0, cut).split(' @');
    const [first = '', words] = l.slice(cut + 3).split(' => ');
    return (words ? [first] : first.split(' | ')).map((q) => ({ q: q.trim(), want: want.split(','), earlier: earlier ?? null, words: words?.split(' | ') ?? [] }));
  });
}

// Right means the right topic or plan. For a question that needs thinking the answer has to be right, too.
export function correct(reply: Reply, { want, words }: Pick<Question, 'want' | 'words'>): boolean {
  const plan = reply.topics.map((t) => t.id);
  return want.some((w) => w === plan.join(' ') || plan.includes(w)) && words.every((w) => reply.text.toLowerCase().includes(w.toLowerCase()));
}

// Each question is asked once, even if two checks need the answer.
const asked = new WeakMap<Nyx, Map<string, Reply>>();
function answer(nyx: Nyx, { q, earlier }: Pick<Question, 'q' | 'earlier'>): Reply {
  const known = asked.get(nyx) ?? new Map<string, Reply>(), key = `${earlier ?? ''}|${q}`, reply = known.get(key) ?? nyx.ask(q, { earlier, now: EXAM_DAY });
  asked.set(nyx, known.set(key, reply));
  return reply;
}

export function mark(nyx: Nyx, question: Question): 'r' | 'a' | 'w' {
  const reply = answer(nyx, question);
  return !reply.topic ? 'a' : correct(reply, question) ? 'r' : 'w';
}

export const share = (results: string, letter: string): number => [...results].filter((c) => c === letter).length / results.length;

// Same questions, two versions. If neither is really worse, the questions they disagree on should split like coin flips.
export function compare(live: string, next: string): { better: number; worse: number; luck: number } {
  if (live.length !== next.length) throw new Error('these two were not graded on the same paper: grade the live version again first');
  let better = 0, worse = 0;
  for (let i = 0; i < live.length; i++) {
    if (live[i] !== 'r' && next[i] === 'r') better++;
    if (live[i] === 'r' && next[i] !== 'r') worse++;
  }
  const n = better + worse;
  let ways = 1, at = 0; // how likely it is to see at least this many worse ones by luck alone
  for (let k = 0; k <= n; k++) { if (k >= worse) at += ways / 2 ** n; ways = (ways * (n - k)) / (k + 1); }
  return { better, worse, luck: Math.min(1, at) };
}

// An answer she worked out: every number and every name in it has to be in the question, on the sheet, or in the steps she shows.
export function grounded(question: string, reply: Reply, nyx: Nyx): boolean {
  const from = `${question} ${text('fact-sheet.md')} ${(reply.steps ?? []).join(' ')} ${(reply.checks ?? []).map((c) => `${c.what} ${c.why}`).join(' ')} ${Object.keys(nyx.header.tech).join(' ')} ${Object.keys(nyx.header.places ?? {}).join(' ')}`.toLowerCase();
  const numbers = new Set(from.match(/\d+(?:[.:]\d+)*/g)), names = reply.text.replace(/(^|[.?!:] )[A-Z][a-z']*/g, '$1').match(/\b[A-Z][\w+#.-]*\w/g) ?? [];
  return (reply.text.match(/\d+(?:[.:]\d+)*/g) ?? []).every((n) => numbers.has(n)) && names.every((n) => from.includes(n.toLowerCase()));
}

// What she was taught to say about each topic, read from the lessons themselves.
function taught(): Map<string, string> {
  const own = new Map<string, string>();
  let topic = 'any';
  for (const l of text('lessons.txt').split('\n')) {
    topic = /^\[([^[\]]+)\]/.exec(l)?.[1] ?? (l.startsWith('[[') ? 'any' : topic);
    const line = /^(?:say|plain): (.+)/.exec(l)?.[1];
    if (line) own.set(topic, `${own.get(topic) ?? ''} ${line.replace(/\{[\w.+]+\}/g, ' ')}`);
  }
  return own;
}

// Everything she says on all the papers, checked by code that shares nothing with the check inside nyx-brain.ts.
export function invented(nyx: Nyx): { answers: number; found: number } {
  const own = taught(), sheet = text('fact-sheet.md'), workedOut = /^(It's \d{1,2}:\d\d for her right now\.|.+ (is|isn't) on her list\.)$/;
  const number = (n: string, known: string) => new RegExp(`(?<![\\d.])${n.replace('.', '\\.')}(?!\\d)`).test(known);
  let answers = 0, found = 0;
  for (const name of ['practice', 'final', 'fresh', 'steps', 'self', 'talk'] as const) for (const { q, earlier } of paper(name)) {
    const reply = answer(nyx, { q, earlier });
    if (!reply.topic) continue;
    answers++;
    if (reply.source === 'steps') { if (!grounded(q, reply, nyx)) found++; continue; }
    const known = `${sheet} ${reply.topics.map((t) => own.get(t.id) ?? '').join(' ')} ${own.get('any')} ${GONE}`.replace(/\s+/g, ' '); // lines for another topic don't count
    const said = reply.text.split(/(?<=[.?!]) /).filter((s) => !workedOut.test(s)).flatMap((s) => (known.includes(s) ? [s] : s.split(/(?<=:) /))); // "That's the short version: <fact>": both halves have to be known
    if (said.some((s) => !known.includes(s) || (s.match(/\d+(?:\.\d+)?/g) ?? []).some((n) => !number(n, known)))) found++;
  }
  return { answers, found };
}

export function verdict(live: Version, results: string, made: { found: number }, extra: Others = {}): { passed: boolean; why: string[]; gate: ReturnType<typeof compare> } {
  const gate = compare(live.results, results), why: string[] = [];
  if (made.found) why.push(`she made something up in ${made.found} answers`);
  if (share(results, 'r') < LEAST) why.push(`only ${(100 * share(results, 'r')).toFixed(1)}% right, the least is ${100 * LEAST}%`);
  for (const [key, [, , about]] of others) if (extra[key] && share(extra[key], 'r') < LEAST) why.push(`only ${(100 * share(extra[key], 'r')).toFixed(1)}% right ${about}, the least is ${100 * LEAST}%`);
  if (gate.luck < LUCK) why.push(`worse than ${live.version} on ${gate.worse} questions and better on ${gate.better}: too much to be luck (${(100 * gate.luck).toFixed(1)}%)`);
  return { passed: !why.length, why, gate };
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const file = readFileSync(here('brain.bin')), all = versions(), live = all.find((v) => v.status === 'live')!, at = process.argv.indexOf('--release');
  if (at < 0) {
    const known = all.find((v) => v.brain === fingerprint(file));
    console.log(known ? `nyx/brain.bin is ${known.version}, ${known.status}` : `nyx/brain.bin is a new version. Release it with: node nyx/gate.ts --release v${all.length + 1} "what changed"`);
    process.exit(known ? 0 : 1);
  }
  const [name = '', note = ''] = process.argv.slice(at + 1);
  if (!name || !note || all.some((v) => v.version === name)) throw new Error(`give it a new name and say what changed: --release v${all.length + 1} "what changed"`);
  const nyx = open(file), take = (file: Parameters<typeof paper>[0]) => paper(file).map((q) => mark(nyx, q)).join(''), results = take('fresh');
  const extra: Others = Object.fromEntries(others.filter(([, [, topic]]) => nyx.topics.some((t) => t.id === topic)).map(([key, [file]]) => [key, take(file)]));
  const made = invented(nyx), { passed, why, gate } = verdict(live, results, made, extra);
  console.log(`${name}: ${['r', 'a', 'w'].map((c, i) => `${(100 * share(results, c)).toFixed(1)}% ${['right', 'asked back', 'wrong topic'][i]}`).join(', ')}, made up ${made.found} of ${made.answers} answers`);
  for (const [key, [, , about]] of others) if (extra[key]) console.log(`${['r', 'a', 'w'].map((c, i) => `${(100 * share(extra[key]!, c)).toFixed(1)}% ${['right', 'asked back', 'wrong topic'][i]}`).join(', ')} ${about} (${extra[key].length} questions she never saw)`);
  console.log(`against ${live.version}: better on ${gate.better}, worse on ${gate.worse} (chance that this is luck: ${(100 * gate.luck).toFixed(0)}%)`);
  if (!passed) { console.error(`BLOCKED\n  ${why.join('\n  ')}`); process.exit(1); }
  const next: Version = { version: name, date: new Date().toISOString().slice(0, 10), status: 'live', note, brain: fingerprint(file), results, ...extra, invented: made, gate: { against: live.version, ...gate, luck: Number(gate.luck.toFixed(3)) } };
  writeFileSync(here('versions.json'), `${JSON.stringify([...all.map((v) => (v === live ? { ...v, status: 'retired' as const } : v)), next], null, 1)}\n`);
  console.log(`PASSED: ${name} is the live version now. Commit nyx/versions.json together with nyx/brain.bin.`);
}
