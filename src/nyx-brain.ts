// Nyx's brain, running in the visitor's browser: a small transformer in plain TypeScript, no libraries.
// It is trained in nyx/ (Python) and arrives as one file, nyx/brain.bin.
//
// How she answers:  question -> pick a topic -> read that topic's lines on the fact sheet -> write the answer.
// What keeps her honest:
//   1. She can only say a digit if it follows the same words on the fact sheet.
//   2. Every sentence must be word for word from the fact sheet, or one she was taught in nyx/lessons.txt.
//   3. She can't say the same sentence twice, and a question about two things gets the main fact about each.
//   4. If an answer fails any of that, visitors get the fact-sheet lines themselves instead (or a fixed line, for small talk).
//
// A question that needs thinking:  question -> pick a kind of step -> pick what it is about -> nyx-steps.ts works it out.
// She only makes the plan. The sums are done by code, from the fact sheet, and every step is shown.
import { TOTAL, type Check, type Places, type Sum, type Worked, count, find, fit, kind, sum, until, zone } from './nyx-steps.ts';
import { type Cards, fits, read as readGpu } from './nyx-gpu.ts';

type Topic = { id: string; label: string; go: string | null; facts: [string, string][]; clock?: boolean; tech?: boolean; must?: (number | string | (number | string)[])[]; not?: string; plain?: string; says?: string[]; her?: string[]; own?: string[]; sum?: Sum; args?: Record<string, string> };
// says: everything she may answer on a topic without facts. her: the ones among them that are about Neha, for "i love her work" but not for "i love you nyx". own: sentences she was taught for this topic, next to its facts. plain: what she says if there's nothing to work out
type Header = {
  shape: { vocab: number; dim: number; layers: number; heads: number; hidden: number; context: number };
  unsure: number; special: string[]; chars: string[]; merges: [string, string][]; topics: Topic[];
  tech: Record<string, string[]>; places?: Places; gpus?: Cards; said: string[]; gone?: string; tensors: { name: string; shape: number[]; at: number }[];
};
type Matrix = { rows: number; cols: number; data: Float32Array };
type Layer = { norm1: Float32Array; qkv: Matrix; out: Matrix; norm2: Float32Array; up: Matrix; down: Matrix };

export type Guess = { id: string; label: string; go: string | null; sure: number };
export type Reply = {
  topic: string | null;            // null: she wasn't sure enough to pick one
  text: string;
  topics: Guess[];                 // what she answered about, or her best guesses when she isn't sure
  links: { label: string; url: string }[];
  source: 'nyx' | 'sheet' | 'ask' | 'steps'; // her own words, the fact sheet word for word, a question back, or worked out step by step
  steps?: string[];                // how it was worked out
  checks?: Check[];                // a job, one requirement at a time
  read?: string[];                 // the lines that went into the sums
  letter?: string;                 // how a letter to Neha about this job could start
  rule?: boolean;                  // it was a rule that saw a job in this message, not her brain
  tokens: number;
  ms: number;
};
export type Look = { pieces: string[]; topics: Guess[]; needs: number; read: string[]; reply: Reply };
export type Options = {
  earlier?: string | null; now?: Date; random?: () => number;
  recent?: string[];  // what she just said, so she doesn't tell the same joke twice in a row
  raw?: boolean;      // what comes out with all her safety checks off, to watch her learn (src/nyx-ages.ts)
};

export const GONE = "That's not on my sheet. Neha would know."; // when a fact she learned about has been taken off the sheet
const LOOKS_LIKE_LINK = /https?:\/\/\S+/g;
const LONGEST = 6000, JOB_WORDS = /\b(intern|internship|role|responsibilities|requirements?|required|qualifications?|hiring|position|candidate|stipend|salary|apply|skills|duration|eligibility|looking for|about us|about the job|job description)\b/g;
const ABOUT = new Set(['do:until', 'do:count', 'do:sum']); // these need to know what they are about
// Rounds some numbers to 2^bits steps between their lowest and highest, like a smaller KV cache would (nyx/cache.ts tries it out).
export function squeeze(v: Float32Array, at: number, n: number, bits: number): void {
  let low = Infinity, high = -Infinity;
  for (let i = at; i < at + n; i++) { low = Math.min(low, v[i]!); high = Math.max(high, v[i]!); }
  const step = (high - low) / (2 ** bits - 1) || 1;
  for (let i = at; i < at + n; i++) v[i] = low + Math.round((v[i]! - low) / step) * step;
}

const COMMON = new Set('the you your and for are can could what who how why when where have has that this not but with about one know tell say get will would nyx neha her she like just'.split(' '));
const pickOne = (lines: string[], random: () => number): string => lines[Math.floor(random() * lines.length)] ?? lines[0]!;
const TWO_THINGS = /\w (and|plus|also|&|\+) \w|\w ?[,;?] \w/;
const PIECES = / ?[A-Za-z]+| ?[0-9]| ?[^\sA-Za-z0-9]|\s/gu;

// Same steps as clean() in nyx/data.py. Keep the two in step.
export function clean(question: string): string {
  const plain = question.toLowerCase().normalize('NFKD').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');
  const q = [...plain].map((ch) => (ch >= ' ' && ch <= '~' ? ch : /\p{M}/u.test(ch) ? '' : ' ')).join('').replace(/\s+/g, ' ').trim();
  return q.length <= 160 ? q : `${q.slice(0, 50)} ${q.slice(-109)}`; // in a long message the question is usually at the end
}

export function readSheet(text: string): [string, string][] {
  const lines: [string, string][] = [];
  let heading = '';
  for (const raw of text.split(/\r?\n/)) {
    if (raw.startsWith('## ')) heading = raw.slice(3).trim();
    else if (raw.startsWith('- ') && heading) lines.push([heading, raw.slice(2).trim()]);
  }
  return lines;
}

export const sentences = (line: string): string[] => line.split(/(?<=[.?!]) (?=[A-Z"])/);

const bag = (line: string) => new Set(line.toLowerCase().replace(LOOKS_LIKE_LINK, ' ').replace(/<link>/g, ' ').match(/[a-z]{2,}/g) ?? []);

// Neha can edit the fact sheet without training again: a changed line is recognised by how many words it still shares.
export function findFact(fact: [string, string], sheet: [string, string][]): string | null {
  const own = ['Her newest article is ', 'Read her newest article: '].find((s) => fact[1].startsWith(s)); // these change with every article (newest.ts)
  if (own) return sheet.find(([, line]) => line.startsWith(own))?.[1] ?? null;
  const same = sheet.find(([, line]) => line.replace(LOOKS_LIKE_LINK, '<link>') === fact[1]);
  if (same) return same[1];
  const want = bag(fact[1]);
  let best: string | null = null, score = 0.5;
  for (const [heading, line] of sheet) {
    if (heading !== fact[0]) continue;
    const have = bag(line);
    const both = [...want].filter((w) => have.has(w)).length;
    const close = both / (want.size + have.size - both || 1);
    if (close >= score) { best = line; score = close; }
  }
  return best;
}

export class Nyx {
  readonly header: Header;
  readonly topics: Topic[];
  cache = { keys: 32, values: 32 }; // bits per number in her short-term memory
  private readonly sheet: [string, string][];
  private readonly facts: (string | null)[][];
  private readonly embed: Matrix;
  private readonly layers: Layer[];
  private readonly norm: Float32Array;
  private readonly cos: Float32Array;
  private readonly sin: Float32Array;
  private readonly list: string[];
  private readonly textId = new Map<string, number>();
  private readonly rank = new Map<string, number>();
  private readonly special: Record<string, number> = {};
  private readonly firstText: number;
  private readonly digit: boolean[];

  constructor(file: ArrayBuffer, sheet: string) {
    const size = new DataView(file).getUint32(0, true);
    this.header = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))) as Header;
    const { shape, tensors, topics, special, chars, merges } = this.header;
    this.topics = topics;
    this.sheet = readSheet(sheet);
    this.facts = topics.map((t) => t.facts.map((f) => findFact(f, this.sheet)));

    const start = 4 + size;
    const load = (name: string): Matrix => {
      const t = tensors.find((x) => x.name === name);
      if (!t) throw new Error(`brain.bin has no ${name}`);
      const [rows = 0, cols = 1] = t.shape;
      if (t.shape.length === 1) return { rows, cols, data: new Float32Array(file, start + t.at, rows) };
      const scale = new Float32Array(file, start + t.at, rows), small = new Int8Array(file, start + t.at + rows * 4, rows * cols);
      const data = new Float32Array(rows * cols);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) data[r * cols + c] = small[r * cols + c]! * scale[r]!;
      return { rows, cols, data };
    };
    this.embed = load('embed.weight');
    this.norm = load('norm.weight').data;
    this.layers = Array.from({ length: shape.layers }, (_, i) => ({
      norm1: load(`blocks.${i}.norm1.weight`).data, qkv: load(`blocks.${i}.qkv.weight`), out: load(`blocks.${i}.out.weight`),
      norm2: load(`blocks.${i}.norm2.weight`).data, up: load(`blocks.${i}.up.weight`), down: load(`blocks.${i}.down.weight`),
    }));

    const half = shape.dim / shape.heads / 2;
    this.cos = new Float32Array(shape.context * half);
    this.sin = new Float32Array(shape.context * half);
    for (let t = 0; t < shape.context; t++) for (let i = 0; i < half; i++) {
      const angle = t * 10000 ** (-i / half);
      this.cos[t * half + i] = Math.cos(angle);
      this.sin[t * half + i] = Math.sin(angle);
    }

    this.firstText = special.length + topics.length;
    this.list = [...special, ...topics.map((t) => `[${t.id}]`), ...chars, ...merges.map(([a, b]) => a + b)];
    special.forEach((s, i) => { this.special[s] = i; });
    this.list.forEach((s, i) => { if (i >= this.firstText && !this.textId.has(s)) this.textId.set(s, i); });
    merges.forEach(([a, b], i) => this.rank.set(`${a}\n${b}`, i));
    this.digit = this.list.map((s, i) => i >= this.firstText && /[0-9]/.test(s));
  }

  encode(text: string): number[] {
    const out: number[] = [];
    text.split('<link>').forEach((part, i) => {
      if (i) out.push(this.special['<link>']!);
      for (const piece of part.match(PIECES) ?? []) {
        const parts = [...piece];
        for (;;) {
          let best = Infinity, at = -1;
          for (let j = 0; j + 1 < parts.length; j++) {
            const r = this.rank.get(`${parts[j]}\n${parts[j + 1]}`) ?? Infinity;
            if (r < best) { best = r; at = j; }
          }
          if (at < 0) break;
          const a = parts[at]!, b = parts[at + 1]!;
          for (let j = 0; j + 1 < parts.length; j++) if (parts[j] === a && parts[j + 1] === b) parts.splice(j, 2, a + b);
        }
        for (const p of parts) out.push(this.textId.get(p) ?? this.special['<unk>']!);
      }
    });
    return out;
  }

  // One word at a time, remembering what came before.
  private thought() {
    const { dim, heads, hidden, context } = this.header.shape;
    const size = dim / heads, half = size / 2, root = 1 / Math.sqrt(size);
    const keys = this.layers.map(() => new Float32Array(context * dim)), values = this.layers.map(() => new Float32Array(context * dim));
    const x = new Float32Array(dim), n = new Float32Array(dim), qkv = new Float32Array(3 * dim), mix = new Float32Array(dim);
    const wide = new Float32Array(2 * hidden), gated = new Float32Array(hidden), back = new Float32Array(dim), weight = new Float32Array(context);
    const { cos, sin, embed, layers, norm, cache } = this;
    let t = 0;

    const turn = (v: Float32Array, at: number) => {
      for (let i = 0; i < half; i++) {
        const c = cos[t * half + i]!, s = sin[t * half + i]!, a = v[at + i]!, b = v[at + half + i]!;
        v[at + i] = a * c - b * s;
        v[at + half + i] = a * s + b * c;
      }
    };

    return {
      get length() { return t; },
      push(id: number): void {
        if (t >= context) throw new Error('that is longer than Nyx can think');
        for (let i = 0; i < dim; i++) x[i] = embed.data[id * dim + i]!;
        layers.forEach((layer, l) => {
          const K = keys[l]!, V = values[l]!;
          normalise(x, layer.norm1, n);
          times(layer.qkv, n, qkv);
          for (let h = 0; h < heads; h++) { turn(qkv, h * size); turn(qkv, dim + h * size); }
          K.set(qkv.subarray(dim, 2 * dim), t * dim);
          V.set(qkv.subarray(2 * dim), t * dim);
          if (cache.keys < 32) for (let h = 0; h < heads; h++) squeeze(K, t * dim + h * size, size, cache.keys);
          if (cache.values < 32) for (let h = 0; h < heads; h++) squeeze(V, t * dim + h * size, size, cache.values);
          mix.fill(0);
          for (let h = 0; h < heads; h++) {
            const at = h * size;
            let top = -Infinity, sum = 0;
            for (let j = 0; j <= t; j++) {
              let dot = 0;
              for (let i = 0, k = j * dim + at; i < size; i++, k++) dot += qkv[at + i]! * K[k]!;
              weight[j] = dot * root;
              if (weight[j]! > top) top = weight[j]!;
            }
            for (let j = 0; j <= t; j++) sum += weight[j] = Math.exp(weight[j]! - top);
            for (let j = 0; j <= t; j++) {
              const w = weight[j]! / sum;
              for (let i = 0, k = j * dim + at; i < size; i++, k++) mix[at + i] = mix[at + i]! + w * V[k]!;
            }
          }
          times(layer.out, mix, back);
          for (let i = 0; i < dim; i++) x[i] = x[i]! + back[i]!;
          normalise(x, layer.norm2, n);
          times(layer.up, n, wide);
          for (let i = 0; i < hidden; i++) { const g = wide[i]!; gated[i] = (g / (1 + Math.exp(-g))) * wide[hidden + i]!; }
          times(layer.down, gated, back);
          for (let i = 0; i < dim; i++) x[i] = x[i]! + back[i]!;
        });
        t++;
      },
      // How much she likes each possible next word, from..to.
      scores(from = 0, to = embed.rows): Float32Array {
        normalise(x, norm, n);
        const out = new Float32Array(to - from);
        for (let r = from; r < to; r++) out[r - from] = dotRow(embed, r, n);
        return out;
      },
    };
  }

  // For the tests: the raw scores after a list of tokens.
  scoresAfter(ids: number[]): Float32Array {
    const mind = this.thought();
    ids.forEach((id) => mind.push(id));
    return mind.scores();
  }

  // The two things code works out for her: the time in India, and whether a tool is on Neha's list.
  private workedOut(topic: Topic, question: string, now: Date): string {
    if (topic.clock) {
      const [h = '0', m = '00'] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: false }).format(now).split(':');
      return `It's ${Number(h) % 24}:${m} for her right now.`;
    }
    if (topic.tech) {
      const stack = (this.sheet.find(([, l]) => l.startsWith('Her stack: '))?.[1] ?? '').slice(11).replace(/\.$/, '').replace(/ and /g, ', ').toLowerCase().split(', ');
      const text = ` ${question.replace(/[?!,;:]/g, ' ').replace(/\.(?=\s|$)/g, ' ')} `, found: [number, string][] = [];
      const known = new Map(Object.entries(this.header.tech));
      for (const name of stack) if (name && ![...known.keys()].some((k) => k.toLowerCase() === name)) known.set(name, [name]);
      let rest = text;
      for (const [alias, name] of [...known].flatMap(([n, all]) => all.map((a): [string, string] => [a, n])).sort((a, b) => b[0].length - a[0].length)) {
        const at = rest.indexOf(` ${alias} `);
        if (at >= 0) { found.push([at, name]); rest = rest.slice(0, at + 1) + '\0'.repeat(alias.length) + rest.slice(at + 1 + alias.length); }
      }
      return [...new Set(found.sort((a, b) => a[0] - b[0]).map(([, n]) => n))].slice(0, 2).map((n) => (stack.includes(n.toLowerCase()) ? `${n} is on her list.` : `${n} isn't on her list.`)).join(' ');
    }
    return '';
  }

  ask(question: string, { earlier = null, now = new Date(), recent = [], raw = false, random = raw ? () => 0.5 : Math.random }: Options = {}): Reply {
    const began = performance.now(), s = this.special, mind = this.thought(), text = clean(question);
    const feed = (ids: number[]) => ids.forEach((id) => mind.push(id));
    const lo = this.header.special.length, count = this.topics.length;
    const guess = (i: number, sure: number): Guess => { const { id, label, go } = this.topics[i]!; return { id, label, go, sure }; };
    const done = (r: Pick<Reply, 'topic' | 'text' | 'topics' | 'source' | 'steps' | 'checks' | 'read' | 'letter' | 'rule'>, links: Reply['links'] = []): Reply => ({ ...r, links, tokens: mind.length, ms: performance.now() - began });

    // 1. pick a topic
    const foreign = this.topics.findIndex((t) => t.id === 'hindi');
    if (!/[a-z0-9]/.test(text) && /\p{L}/u.test(question)) return done({ topic: 'hindi', text: this.topics[foreign]!.says![0]!, topics: [guess(foreign, 1)], source: 'nyx' }); // a script she can't read
    const before = this.topics.findIndex((t) => t.id === earlier), words = [s['<q>']!, ...this.encode(text).slice(0, 72), s['<look>']!];
    // "cgpa and email" stands on its own, so what came before would only distract her
    feed(before >= 0 && !(TWO_THINGS.test(text) && this.asksTwoThings(words)) ? [s['<prev>']!, lo + before, ...words] : words);
    const odds = softmax(mind.scores(lo, lo + count));
    const order = [...odds.keys()].sort((a, b) => odds[b]! - odds[a]!);
    const first = order[0]!;
    const skill = this.topics[first]!.id, sure = odds[first]! >= this.header.unsure, job = text ? this.jobIn(question, skill, sure, earlier, now) : null;
    if (job) {
      const fit = this.topics.findIndex((t) => t.id === 'do:fit');
      return done({ topic: 'do:fit', text: job.text, topics: [guess(fit, odds[fit]!)], source: 'steps', steps: job.steps, read: job.read, checks: job.checks!, ...(job.letter ? { letter: job.letter } : {}), rule: true });
    }
    const gpu = this.topics.findIndex((t) => t.id === 'do:gpu'), asked = gpu >= 0 && question.length < 250 ? readGpu(question, this.header.gpus!) : null;
    if (asked?.memory && (asked.billions ?? 0) >= 0.1 && !(sure && skill === 'do:gpu')) { // "7b on 8 gb" can only mean one thing
      const worked = this.workOut('do:gpu', [], question, now)!;
      return done({ topic: 'do:gpu', text: worked.text, topics: [guess(gpu, odds[gpu]!)], source: 'steps', steps: worked.steps, read: [], rule: true });
    }
    if (text && sure && skill.startsWith('do:')) {
      const own = first, about: number[] = [], wrong = this.topics[own]!.not;
      if (wrong && new RegExp(`\\b(?:${wrong})`, 'i').test(text)) { const i = this.topics.findIndex((t) => t.id === 'unknown'); return done({ topic: 'unknown', text: this.header.gone ?? GONE, topics: [guess(i, odds[own]!)], source: 'nyx', rule: true }); }
      feed([lo + own]);
      while (ABOUT.has(skill) && about.length < 2) { // what the step is about: one thing, or two to put side by side
        const next = mind.scores(0, lo + count);
        let best = -1;
        this.topics.forEach((t, i) => { if (!t.id.startsWith('do:') && !about.includes(i) && (best < 0 || next[lo + i]! > next[lo + best]!)) best = i; });
        if (about.length && next[lo + best]! < next[s['<facts>']!]!) break;
        about.push(best);
        feed([lo + best]);
      }
      const topics = [guess(own, odds[own]!), ...about.map((i) => guess(i, odds[i]!))], topic = this.topics[about[0] ?? own]!.id;
      const worked = this.workOut(skill, about, question, now);
      if (worked) return done({ topic, text: worked.text, topics, source: 'steps', steps: worked.steps, read: worked.read, ...(worked.checks ? { checks: worked.checks } : {}), ...(worked.letter ? { letter: worked.letter } : {}) });
      const facts = about.flatMap((i) => this.facts[i]!).filter((l) => l && !/https?:/.test(l)).join(' '); // nothing to work out: then just what the sheet says about it
      return done({ topic, text: facts || this.topics[own]!.plain || (this.header.gone ?? GONE), topics: about.length ? topics.slice(1) : topics, source: facts ? 'sheet' : 'nyx' });
    }
    if (!text || (!sure && !raw)) {
      const likely = order.filter((i) => this.topics[i]!.facts.length && (this.topics[i]!.go || this.header.gone)).slice(0, 3).map((i) => guess(i, odds[i]!));
      return done({ topic: null, text: "I'm not sure I got that. Did you mean one of these?", topics: likely, source: 'ask' });
    }
    const chosen = [first];
    feed([lo + first]);
    const more = this.second(mind.scores(0, lo + count), first) ?? (TWO_THINGS.test(text) ? this.otherHalf(text, first) : null);
    if (more !== null) { chosen.push(more); feed([lo + more]); }

    // 2. read the fact sheet
    const found = chosen.map((i) => ({ facts: this.facts[i]!.filter((l) => l !== null), extra: this.workedOut(this.topics[i]!, text, now) }));
    const lines = found.flatMap(({ facts, extra }) => (extra ? [extra, ...facts] : facts));
    const missing = chosen.some((i) => this.facts[i]!.includes(null));
    const plain = lines.map((l) => l.replace(LOOKS_LIKE_LINK, '<link>'));
    const read = plain.flatMap((l) => [s['<f>']!, ...this.encode(l)]);
    const about = chosen.map((i) => guess(i, odds[i]!)), topic = this.topics[first]!.id;
    const links = lines.flatMap((l) => [...l.matchAll(LOOKS_LIKE_LINK)].map(([url]) => ({ label: nameLink(url), url })));
    const quote = () => found.flatMap(({ facts, extra }) => [extra, ...facts]).filter((l) => l && !/https?:/.test(l)).join(' ') || pickOne(this.topics[first]!.says ?? [this.header.gone ?? GONE], random);
    if (missing) return done({ topic, text: quote(), topics: about, source: 'sheet' }, links);
    // some questions have one right answer, and she isn't allowed to miss it: "is my chat used to train you?"
    const rules = (this.topics[first]!.must ?? []).flat(), rule = raw || chosen.length > 1 ? -1 : rules.findIndex((words, i) => i % 2 && new RegExp(`\\b(?:${words})`, 'i').test(text)); // which fact, its words, which fact, its words...
    const needed = rule > 0 ? this.facts[first]![rules[rule - 1] as number] : null;
    if (needed) return done({ topic, text: needed, topics: about, source: 'sheet' }, links);
    if (read.includes(s['<unk>']!)) return done({ topic, text: quote(), topics: about, source: 'sheet' }, links); // a letter she can't read
    feed([s['<facts>']!, ...read, s['<say>']!]);

    // 3. write the answer, one piece at a time
    // (whether a tool is on the list was worked out by code, so that sentence is put in for her and she carries on from there)
    const said = found.flatMap(({ extra }, i) => (extra && this.topics[chosen[i]!]!.tech ? this.encode(extra) : []));
    feed(said);
    let finished = false;
    while (said.length < (raw ? 60 : 130) && mind.length < this.header.shape.context) {
      const like = mind.scores();
      for (let i = 0; i < this.firstText; i++) if (i !== s['<end>']) like[i] = -Infinity;
      for (let i = this.firstText; i < like.length; i++) if (!raw && this.digit[i] && !this.follows(read, said, i)) like[i] = -Infinity;
      const id = choose(like, said.length ? 0.3 : 0.8, random);
      if (id === s['<end>']) { finished = true; break; }
      said.push(id);
      feed([id]);
    }
    const answer = said.map((i) => this.list[i]).join('').trim();
    if (raw) return done({ topic, text: answer, topics: about, source: 'nyx' });
    // small talk: only this topic's own lines, so nobody who says "yo" gets the message for someone who is hurting,
    // and a compliment or an insult is answered by whoever it was for
    const { says, her } = this.topics[first]!, forHer = /\b(?:she|her|hers|neha)\b/i.test(text);
    const mine = chosen.length === 1 ? says?.filter((l) => !her || her.includes(l) === forHer) : undefined, unsaid = mine?.filter((l) => !recent.includes(l));
    const small = unsaid?.length ? unsaid : mine;
    // "what's your favourite food" gets the line about food: one that shares a word with the question that few of the others have
    const hints = (text.match(/[a-z]{3,}/g) ?? []).filter((w) => !COMMON.has(w)).map((w) => new RegExp(`\\b${w}`, 'i')).filter((w) => (mine ?? []).filter((l) => w.test(l)).length * 3 <= (mine?.length ?? 0)), close = small?.filter((l) => hints.some((w) => w.test(l)));
    if (small) return done({ topic, text: close?.length ? pickOne(close, random) : small.includes(answer) ? answer : pickOne(small, random), topics: about, source: 'nyx' }, links);
    if (!finished || !this.honest(answer, plain, chosen) || !complete(answer, found.map(({ facts }) => facts))) return done({ topic, text: quote(), topics: about, source: 'sheet' }, links);
    return done({ topic, text: answer, topics: about, source: 'nyx' }, links);
  }

  // Several tools in one message, or a long text full of job words: that's a job to check, even if she would have picked something close to it.
  private jobIn(question: string, picked: string, sure: boolean, earlier: string | null, now: Date): Worked | null {
    if ((picked === 'do:fit' && sure) || !this.topics.some((t) => t.id === 'do:fit')) return null; // she saw it herself, or never learned to
    const tools = find(question.slice(0, LONGEST), this.header.tech).length, ad = question.length > 250 && new Set(question.toLowerCase().match(JOB_WORDS)).size > 1, more = earlier === 'do:fit' && picked === 'skills' && tools > 0;
    const job = ad || more || (picked === 'do:fit' ? tools > 1 : tools >= (picked === 'skills' || !sure ? 3 : 2) && (!sure || ['skills', 'internships', 'hire', 'collab'].includes(picked)));
    const worked = job ? this.workOut('do:fit', [], question, now) : null;
    if (!worked || (!tools && worked.checks!.length < 3)) return null; // a long letter to Neha is not a job ad
    return { ...worked, steps: [ad ? "long and full of job words: that's a job ad" : more ? 'still about that job' : `${tools} tools in one message: that's a job to check`, ...worked.steps] };
  }

  private workOut(skill: string, about: number[], question: string, now: Date): Worked | null {
    const read = (i: number) => this.facts[i]!.filter((l): l is string => l !== null), own = this.topics.findIndex((t) => t.id === skill);
    const mine = read(own), line = (has: RegExp) => mine.find((l) => has.test(l)) ?? null, places = this.header.places ?? {};
    if (skill === 'do:fit') {
      const used = new Map(this.sheet.flatMap(([, l]) => { const m = /^(.+?) shows up in (.+?)\.?$/.exec(l); return m ? [[m[1]!, m[2]!] as [string, string]] : []; }));
      return fit(question.slice(0, LONGEST), now, { stack: line(/^Her stack: /), window: line(/\d+ to \d+ month/), student: line(/\bstudent\b/), cgpa: line(/\bCGPA is /), classOf: /class of (\d{4})/.exec(mine.join(' '))?.[1] ?? null, used, tools: this.header.tech, places });
    }
    if (skill === 'do:gpu') return fits(question.slice(0, LONGEST), this.header.gpus ?? {});
    if (skill === 'do:zone') return zone(question, places, now, line(/time zone/i));
    if (skill === 'do:until') return until(about.map((i) => ({ name: this.topics[own]!.args?.[this.topics[i]!.id] ?? this.topics[i]!.label, lines: read(i) })), question, now);
    if (skill === 'do:sum') return sum(about.flatMap((i) => { const { label, sum: numbers } = this.topics[i]!, fact = read(i)[0]; return numbers && fact ? [{ name: label, line: fact, sum: numbers }] : []; }));
    // "how many projects in total" is about all of them, unless one kind is named: "how many security projects in total"
    const words = question.toLowerCase().split(/[^a-z]+/), named = about.some((i) => this.topics[i]!.label.toLowerCase().split(' ').some((w) => w !== 'projects' && words.includes(w)));
    const all = this.topics[about[0]!]?.id === 'projects' || (TOTAL.test(question) && !named), kinds = (all ? mine : about.flatMap(read)).filter((l) => kind(l));
    return count(kinds, Number(/(\d+) projects/.exec(line(/\d+ projects/) ?? '')?.[1] ?? 0) || null, question);
  }

  // For her notebook: the same answer, with the steps in between.
  look(question: string, options: Options = {}): Look {
    const mind = this.thought(), lo = this.header.special.length, ids = this.encode(clean(question)).slice(0, 72);
    [this.special['<q>']!, ...ids, this.special['<look>']!].forEach((id) => mind.push(id));
    const odds = softmax(mind.scores(lo, lo + this.topics.length)), reply = this.ask(question, options);
    const topics = [...odds.keys()].sort((a, b) => odds[b]! - odds[a]!).slice(0, 4).map((i) => { const { id, label, go } = this.topics[i]!; return { id, label, go, sure: odds[i]! }; });
    const read = reply.read ?? (reply.topic ? reply.topics.flatMap((t) => this.facts[this.topics.findIndex((x) => x.id === t.id)]!.filter((l) => l !== null)) : []);
    return { pieces: ids.map((i) => this.list[i]!), topics, needs: this.header.unsure, read, reply };
  }

  // After her first topic she can pick another one, or go straight to the facts.
  private second(next: Float32Array, first: number): number | null {
    const lo = this.header.special.length;
    let more = this.special['<facts>']!;
    for (let i = lo; i < lo + this.topics.length; i++) if (next[i]! > next[more]! && !this.topics[i - lo]!.id.startsWith('do:')) more = i;
    return more >= lo && more !== lo + first ? more - lo : null;
  }

  // "when does she graduate and which college": if she only saw one half, she reads each half on its own
  private otherHalf(text: string, first: number): number | null {
    const halves = text.split(/\s*(?:[,;?&+]|\band\b|\bplus\b|\balso\b)\s*/).filter(Boolean), lo = this.header.special.length, count = this.topics.length;
    if (halves.length !== 2) return null;
    const picks = halves.map((half) => {
      const mind = this.thought();
      [this.special['<q>']!, ...this.encode(half).slice(0, 40), this.special['<look>']!].forEach((id) => mind.push(id));
      const odds = softmax(mind.scores(lo, lo + count)), best = odds.indexOf(Math.max(...odds));
      return odds[best]! >= 0.9 && this.topics[best]!.facts.length && !this.topics[best]!.id.startsWith('do:') ? best : -1;
    });
    const other = picks.find((i) => i !== first) ?? -1;
    return picks.includes(first) && other >= 0 ? other : null;
  }

  private asksTwoThings(words: number[]): boolean {
    const mind = this.thought(), lo = this.header.special.length, count = this.topics.length;
    words.forEach((id) => mind.push(id));
    const odds = softmax(mind.scores(lo, lo + count));
    let first = 0;
    odds.forEach((p, i) => { if (p > odds[first]!) first = i; });
    if (odds[first]! < this.header.unsure) return false;
    mind.push(lo + first);
    return this.second(mind.scores(0, lo + count), first) !== null;
  }

  // Rule 1 at the top of this file: a digit is only allowed right after the same two pieces that come before it on the fact sheet.
  private follows(facts: number[], said: number[], id: number): boolean {
    const same = (x: number | undefined, y: number | undefined) => y === undefined || (x !== undefined && this.list[x]!.trimStart() === this.list[y]!.trimStart());
    return facts.some((f, i) => f === id && same(facts[i - 1], said.at(-1)) && same(facts[i - 2], said.at(-2)));
  }

  // Rule 2.
  honest(answer: string, facts: string[], chosen: number[]): boolean {
    const own = chosen.flatMap((i) => this.topics[i]!.own ?? this.topics[i]!.says?.flatMap(sentences) ?? []);
    const allowed = [...facts.flatMap(sentences), ...this.header.said, ...own].sort((a, b) => b.length - a.length);
    let rest = answer;
    while (rest) {
      const next = allowed.find((s) => rest === s || rest.startsWith(`${s} `));
      if (!next) return false;
      rest = rest.slice(next.length + 1);
    }
    return answer !== '';
  }
}

// Rule 3: never the same sentence twice, and when someone asks two things at once, the main fact about each:
// how that topic starts on the sheet. Her email address, not just "she replies within a day".
function complete(answer: string, asked: string[][]): boolean {
  const told = sentences(answer);
  if (new Set(told).size < told.length) return false;
  return asked.length < 2 || asked.every((facts) => !facts.length || told.includes(sentences(facts[0]!.replace(LOOKS_LIKE_LINK, '<link>'))[0]!));
}

function choose(scores: Float32Array, warmth: number, random: () => number): number {
  const p = softmax(scores.map((v) => v / warmth));
  let best = 0;
  for (let i = 1; i < p.length; i++) if (p[i]! > p[best]!) best = i;
  // only ever pick something she likes nearly as much as her favourite
  let total = 0;
  const near: number[] = [];
  for (let i = 0; i < p.length; i++) if (p[i]! >= p[best]! * 0.25) { near.push(i); total += p[i]!; }
  let r = random() * total;
  for (const i of near) if ((r -= p[i]!) <= 0) return i;
  return best;
}

function softmax(v: Float32Array): Float32Array {
  let top = -Infinity, sum = 0;
  for (const n of v) if (n > top) top = n;
  const out = v.map((n) => Math.exp(n - top));
  for (const n of out) sum += n;
  return out.map((n) => n / sum);
}

function normalise(x: Float32Array, weight: Float32Array, out: Float32Array): void {
  let sum = 0;
  for (let i = 0; i < x.length; i++) sum += x[i]! * x[i]!;
  const k = 1 / Math.sqrt(sum / x.length + 1e-6);
  for (let i = 0; i < x.length; i++) out[i] = x[i]! * k * weight[i]!;
}

function dotRow(m: Matrix, row: number, v: Float32Array): number {
  const { cols, data } = m, whole = cols - (cols % 4);
  let k = row * cols, i = 0, a = 0, b = 0, c = 0, d = 0;
  for (; i < whole; i += 4, k += 4) {
    a += data[k]! * v[i]!;
    b += data[k + 1]! * v[i + 1]!;
    c += data[k + 2]! * v[i + 2]!;
    d += data[k + 3]! * v[i + 3]!;
  }
  for (; i < cols; i++, k++) a += data[k]! * v[i]!;
  return a + b + c + d;
}

function times(m: Matrix, v: Float32Array, out: Float32Array): void {
  for (let r = 0; r < m.rows; r++) out[r] = dotRow(m, r, v);
}

function nameLink(url: string): string {
  if (/resume\.pdf$/i.test(url)) return 'Résumé (PDF)';
  if (/medium\.com\/(@[^/]+\/)?[^@/][^/]+/.test(url)) return 'Read it';
  const host = new URL(url).hostname.replace(/^www\./, '');
  return { 'github.com': 'GitHub', 'linkedin.com': 'LinkedIn', 'x.com': 'X', 'medium.com': 'Medium', 'dev.to': 'dev.to', 'builder.aws.com': 'Builder Center', 'app.cal.com': 'Pick a time', 'sessionize.com': 'Sessionize' }[host] ?? host;
}
