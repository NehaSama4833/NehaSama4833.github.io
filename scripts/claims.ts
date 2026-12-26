// Every result on this site, and the exact spot in my repos it comes from. The nightly pipeline opens each file on GitHub
// and checks that the number here is still the number there. If one isn't, nothing is deployed and the old site stays up.
//
//   npm run claims   checks all of them right now
import { pathToFileURL } from 'node:url';
import { RUNS } from '../src/catalog.ts';
import { NOTES } from '../src/notes.ts';
import { GH_USER, type Live } from './contract.ts';

export type Claim = {
  on: string;     // the project or study
  says: string;   // the numbers, exactly as they stand on the site
  file: string;   // where they come from, in that project's repo
  find: RegExp;   // everything in brackets is a number to compare
  after?: string; // only look below this line
  make?: (found: number[]) => number[]; // several runs become a range, a share becomes a percentage
};
const range = (v: number[]): number[] => [Math.min(...v), Math.max(...v)], percent = (v: number[]): number[] => v.map((x) => 100 * x), mean = (v: number[]): number[] => [v.reduce((a, b) => a + b, 0) / v.length];
const on = (name: string, file: string, list: [says: string, find: RegExp, make?: Claim['make'], after?: string][]): Claim[] => list.map(([says, find, make, after]) => ({ on: name, file, says, find, ...(make ? { make } : {}), ...(after ? { after } : {}) }));

export const CLAIMS: Claim[] = [
  ...on('plumbline', 'results/h1_demo_output.txt', [
    ['18.5 s', /^\| overload[^|]*\| closed-loop \| E2E (?:\|[^|]*){4}\| ([\d.]+)s/m],
    ['18.4 s', /^\| overload[^|]*\| open-loop \| E2E (?:\|[^|]*){3}\| ([\d.]+)s/m],
    ['1.3 s', /^\| overload[^|]*\| closed-loop \| E2E (?:\|[^|]*){3}\| ([\d.]+)s/m],
  ]),
  ...on('plumbline', 'results/guidellm_audit_table.txt', [['0.047 vs 0.046', /^\| light: constant 3 req\/s (?:\|[^|]*){3}\| ([\d.]+) \| ([\d.]+)/m]]),
  ...on('Routewise', 'results/experiment_zipf1.0.txt', [
    ['1.65 s', /^\| 5 \| round_robin (?:\|[^|]*){2}\| ([\d.]+)s/m], ['22.35 s', /^\| 5 \| prefix_greedy (?:\|[^|]*){2}\| ([\d.]+)s/m], ['1.09 s', /^\| 5 \| prefix_load_aware (?:\|[^|]*){2}\| ([\d.]+)s/m],
    ['~42%', /^\| 5 \| round_robin (?:\|[^|]*){3}\| (\d+)%/m], ['62–83%', /^\| \d \| prefix_\w+ (?:\|[^|]*){3}\| (\d+)%/gm, range], ['70 s', /^\| 5 \| prefix_greedy .*?\.\.([\d.]+)\)/m],
  ]),
  ...on('batchsim', 'results/experiment_table.txt', [
    ['1.6 s', /^0\.9 +static +[\d.]+ +([\d.]+)/m], ['0.019 s', /^0\.9 +continuous +[\d.]+ +([\d.]+)/m],
    ['1.00 at uniform', /cv 0\.00 .*ratio ([\d.]+)/], ['0.30 when', /cv 1\.00 .*ratio ([\d.]+)/],
  ]),
  ...on('faultline', 'results/experiment_table.txt', [
    ['84–89%', /^no_retry +success \[([\d.]+), ([\d.]+), ([\d.]+)\]/m, (v) => range(percent(v))], ['13–17%', /^(?:immediate_x4|backoff_x4) +success \[([\d.]+), ([\d.]+), ([\d.]+)\]/gm, (v) => range(percent(v))],
    ['84–89%', /^backoff_x4\+budget +success \[([\d.]+), ([\d.]+), ([\d.]+)\]/m, (v) => range(percent(v))], ['30% failure', /^http429 +([\d.]+)/m, (v) => [100 - 100 * v[0]!]], ['100% successful', /^garbage +([\d.]+)/m, percent],
  ]),
  ...on('scalesim', 'results/experiment_table.txt', [
    ...(['0.3 s', '6.7 s', '98.6 s', '406 s'] as const).map((says, i): [string, RegExp, undefined, string] => [says, new RegExp(`^util dw=300 +(?:\\S+ +){${[0, 2, 3, 4][i]}}([\\d.]+)/`, 'm'), undefined, '== ramp']),
    ['28 to 4 reversals', /^inflight dw=0 +(?:\S+ +){2}[\d.]+\/[\d.]+\/[\d.]+\/([\d.]+)[\s\S]*?^inflight dw=300 +(?:\S+ +){2}[\d.]+\/[\d.]+\/[\d.]+\/([\d.]+)/m, undefined, '== step'],
  ]),
  ...on('flowguard', 'results/report.md', [
    ['195', /^\| no guard (?:\|[^|]*){2}\| (\d+)\/195/m], ['30', /^\| per-task tool allowlist (?:\|[^|]*){2}\| (\d+)\/195/m], ['15', /^\| plan lock \(tool sequence\) (?:\|[^|]*){2}\| (\d+)\/195/m], ['5', /^\| information-flow control \(block\) (?:\|[^|]*){2}\| (\d+)\/195/m],
    ['190/195', /^\| information-flow control \(block\) (?:\|[^|]*){2}\| (\d+)\/(195)/m, ([got, all]) => [all! - got!, all!]], ['5 of 30', /^\| information-flow control \(block\) \| (\d+)\/(30)/m, ([done, all]) => [all! - done!, all!]],
    ['135/195', /^\| information-flow control \([^)]*approve-all user\) (?:\|[^|]*){2}\| (\d+)\/(195)/m],
  ]),
  ...on('promptsentinel', 'README.md', [['67%', /(\d+)% accuracy/], ['100%', /(\d+)% precision/], ['37%', /(\d+)% recall/], ['116 examples', /prompt-injections, (\d+) examples/]]),
  ...on('fuuin', 'results/scan_report.md', [['15/16', /^- fuuin v1: caught (\d+)\/(\d+)/m], ['16/16', /^- fuuin: caught (\d+)\/(\d+)/m], ['14/16', /^- picklescan: caught (\d+)\/(\d+)/m], ['0/10', /^- fuuin: .*flagged (\d+)\/(\d+) benign/m]]),
  ...on('regress', 'results/experiment_table.txt', [
    ...(['47%', '9.6%', '8.2%', '4.2%'] as const).map((says, i): [string, RegExp, Claim['make'], string] => [says, new RegExp(`^baseline +(?:[\\d.]+ +){${i}}([\\d.]+)`, 'm'), percent, 'FLAG RATE']),
    ['98% vs 43%', /^drop_class8 +([\d.]+) +([\d.]+) +([\d.]+)/m, ([noise, churn, cls]) => percent([Math.max(churn!, cls!), noise!]), 'AT AN EQUAL 5%'],
  ]),
  ...on('tsunagi', 'results/report.md', [
    ['99–100%', /^\| (?!duplicate_column|shift_|new_category)\w+ \| (?:top3|bottom3) \| (\d+)%/gm, range], ['98–99%', /^\| duplicate_column \| \w+ \| (\d+)%/gm, range], ['62%', /^\| shift_0\.5std \| top3 \| (\d+)%/m], ['36%', /^\| shift_0\.5std \| bottom3 \| (\d+)%/m],
    ['28.5%', /batch 50 = ([\d.]+)%/], ['0% at batch size 100', /batch (100) = ([\d.]+)%/, (v) => [v[1]!, v[0]!]], ['59 points', /^\| unit_x100 \| top3 (?:\|[^|]*){3}\| \+([\d.]+)/m, percent],
  ]),
  ...on('driftbench', 'results/experiment_table.txt', [['74%', /'ks_p<0\.05': ([\d.]+)/, percent]]),
  ...on('mihari', 'results/report.md', [
    ['5.1%', /^\| fixed horizon[^|]*\| ([\d.]+)%/m], ['21.5%', /^\| naive peeking[^|]*\| ([\d.]+)%/m], ['5.1%', /^\| constant boundary[^|]*\| ([\d.]+)%/m], ['0.6%', /^\| mixture SPRT[^|]*\| ([\d.]+)%/m],
    ['2.4 looks instead of 20', /^\| (?:constant boundary|fixed horizon)(?:[^|]*\|){3} [\d.]+% \(([\d.]+)\)/gm, (v) => [Math.min(...v), Math.max(...v)]],
  ]),
  ...on('yuragi-', 'results/report.md', [['2 of 1,797', /^\| bfloat16 \|[^|]*\| (\d+)/m, (v) => [v[0]!, 1797], '## tiny transformer'], ['1.5e-5', /^\| [12] \| \d+ \| ([\d.e+-]+) \|/gm, (v) => [Math.max(...v)]], ['none of the MLP', /^\| bfloat16 \|[^|]*\| (0) \|/m, () => []]]),
  ...on('kakunin-', 'results/report.md', [['1.4×', /^measured\/predicted: .*?median ([\d.]+)/m], ['2.16×', /Weights\+KV only .*median ([\d.]+)/], ['1.04–2.12×', /^measured\/predicted: min (\d+\.\d+), .*?max (\d+\.\d+)/m], ['5.38×', /Weights\+KV only .*max (\d+\.\d+)/], ['36/36', /real count in (\d+)\/(\d+) runs/], ['1.41×', /^\| 8 \| float32 \| 30 (?:\|[^|]*){2}\| ([\d.]+)/m]]),
  ...on('saigen', 'results/report.md', [['6 different results from 6 runs', /^\| E unseeded numpy shuffle, 6 runs \| (\d+) \| (\d+)/m, (v) => [v[1]!, v[0]!]], ['same seed · 5 processes 1', /^\| A same seed[^|]*\| (\d+) \| (\d+)/m], ['wide MLP · 1 vs 2 threads 2', /^\| B3 WIDE[^|]*\| \d+ \| (\d+)/m, (v) => [1, 2, v[0]!]], ['float32 vs float64 2', /^\| C float32 vs float64[^|]*\| \d+ \| (\d+)/m, (v) => [32, 64, v[0]!]]]),
  ...on('osen', 'results/report.md', [
    ...([['9%', '13-gram overlap'], ['35%', '8-gram overlap'], ['51%', '5-gram overlap'], ['61%', 'char-5gram cosine \\(nearest doc\\)']] as const).map(([says, row]): [string, RegExp] => [says, new RegExp(`^\\| ${row} (?:\\|[^|]*){3}\\| (\\d+)%`, 'm')]),
    ['91%', /^\| 13-gram overlap (?:\|[^|]*){3}\| (\d+)%/m, (v) => [100 - v[0]!]], ['24%', /^\| char-5gram[^|]*(?:\|[^|]*){6}\| (\d+)%/m],
  ]),
  ...on('mekiki', 'results/report.md', ([['1.2', 'no shift'], ['8.5', 'brightness'], ['9.2', 'pixel dropout'], ['28.6', 'gaussian noise'], ['32.5', 'rotation'], ['36.9', 'blur']] as const).map(([says, row]): [string, RegExp] => [says, new RegExp(`^\\| ${row} (?:\\|[^|]*){4}\\| ([\\d.]+)`, 'm')])),
  ...on('kioku', 'results/report.md', [
    ...([['4.1%', 20], ['5.7%', 16], ['16.1%', 12], ['46.9%', 8]] as const).map(([says, bits]): [string, RegExp, undefined, string] => [says, new RegExp(`^\\| LSH ${bits} bits \\|[^|]*\\| ([\\d.]+)%`, 'm'), undefined, '## jitter sigma = 2.0']),
    ['34–47%', /^\| LSH 8 bits \|[^|]*\| ([\d.]+)%/gm, range], ['66–90%', /^\| LSH (?:16|20) bits \| ([\d.]+)%/gm, range], ['1.3–5.7%', /^\| LSH (?:16|20) bits \|[^|]*\| ([\d.]+)%/gm, range], ['20,000 requests', /^(\d+) requests per stream/m],
  ]),
  ...on('sukima', 'results/report.md', [
    ...([['262', '1x1'], ['374', '1x2'], ['467', '4x1'], ['27', '4x2']] as const).map(([says, row]): [string, RegExp, Claim['make'], string] => [says, new RegExp(`^\\| ${row} \\| 16 \\| ([\\d.]+) / ([\\d.]+)`, 'm'), mean, '## transformer']),
    ['10 req/s (vs 480)', /^- concurrency 16: best throughput 2x1 \((\d+) req\/s\), worst 2x2 \((\d+)/m, (v) => [v[1]!, v[0]!], '## transformer'], ['494 vs 370', /^\| 1x2 \| 4 \| ([\d.]+) \/ ([\d.]+)[\s\S]*?^- concurrency 4: best throughput 2x1 \((\d+)/m, (v) => [v[2]!, (v[0]! + v[1]!) / 2], '## transformer'], ['2.5 seconds', /^\| 2x2 \| 16 (?:\|[^|]*){2}\| ([\d.]+)/m, (v) => [Math.floor(v[0]! / 100) / 10], '## transformer'],
  ]),
];

export const repoOf = (name: string): string => NOTES[name]?.repo ?? RUNS.find(([n]) => n === name)?.[4] ?? name;

// "62–83%" -> 62 and 83, "1.5e-5" -> 0.000015
const NUMBER = /\d[\d,]*(?:\.\d+)?(?:e-?\d+)?/g;
const same = (shown: string, real: number): boolean => { const plain = shown.replace(/,/g, ''); return plain.includes('e') ? Number(plain) === Number(real.toPrecision(2)) : Number(real.toFixed(plain.split('.')[1]?.length ?? 0)) === Number(plain); };

// null: the site and the file agree. Otherwise what's different.
export function check(claim: Claim, file: string): string | null {
  const from = claim.after ? file.indexOf(claim.after) : 0, text = from < 0 ? '' : file.slice(from), every = claim.find.flags.includes('g') ? [...text.matchAll(claim.find)] : [claim.find.exec(text)];
  const found = every.flatMap((m) => m?.slice(1) ?? []).map(Number), where = `${claim.on}: the site says "${claim.says}", ${claim.file}`;
  if (!found.length || found.some(Number.isNaN)) return `${where} doesn't have that number any more`;
  const real = claim.make ? claim.make(found) : found, shown = claim.says.match(NUMBER) ?? [];
  return shown.length === real.length && shown.every((s, i) => same(s, real[i]!)) ? null : `${where} says ${real.map((x) => Number(x.toPrecision(4))).join(' and ')}`;
}

// Opens every file once and checks everything. A repo that can't be reached is only skipped: no answer is not a wrong answer.
// GitHub turns requests away when too many come at once, so: four at a time, and up to three tries each.
export async function checkAll(read: (url: string) => Promise<string>, wait = 2000): Promise<Live['claims'] & { missing: string[] }> {
  const key = (c: Claim): string => `${repoOf(c.on)}/${c.file}`, files = new Map<string, string>(), missing: string[] = [], checked: Record<string, number> = {}, wrong: string[] = [];
  const paths = [...new Set(CLAIMS.map(key))];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let path = paths.shift(); path; path = paths.shift()) {
      for (let left = 2; left >= 0; left--) {
        try { files.set(path, await read(`https://raw.githubusercontent.com/${GH_USER}/${path.replace('/', '/HEAD/')}`)); break; } catch { if (left) await new Promise((r) => setTimeout(r, wait * (3 - left))); else missing.push(path); }
      }
    }
  }));
  for (const claim of CLAIMS) {
    const file = files.get(key(claim)), problem = file === undefined ? undefined : check(claim, file);
    if (problem) wrong.push(problem);
    else if (problem === null) checked[claim.on] = (checked[claim.on] ?? 0) + 1;
  }
  return { checked, wrong, missing: missing.sort() };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { checked, wrong, missing } = await checkAll(async (url) => { const r = await fetch(url, { signal: AbortSignal.timeout(15_000) }); if (!r.ok) throw new Error(String(r.status)); return r.text(); });
  console.log(`${Object.values(checked).reduce((a, b) => a + b, 0)} of ${CLAIMS.length} numbers on this site are true in ${Object.keys(checked).length} repos`);
  if (missing.length) console.log(`couldn't open:\n  ${missing.join('\n  ')}`);
  if (wrong.length) { console.log(`not true any more:\n  ${wrong.join('\n  ')}`); process.exitCode = 1; }
}
