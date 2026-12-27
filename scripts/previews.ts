// Makes the picture people see when someone shares a page of this site: one card per project, study and section.
//
//   npm run previews              all of them
//   npm run previews plumbline    only the ones with "plumbline" in their name
//
// Run it after changing a result or adding a project. It needs Chrome or Edge, like the résumé script.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BRIEFS, PROJ, RUNS } from '../src/catalog.ts';
import { thing } from '../src/line.ts';
import { NOTES } from '../src/notes.ts';
import { PAGES, type Page } from '../src/pages.ts';
import { bars } from '../src/research.ts';
import { slug } from '../src/route.ts';
import { PROJECTS, RUNNING, THINGS, type Art } from '../src/things.ts';
import { chrome } from './resume.ts';

const here = (p: string): string => fileURLToPath(new URL(p, import.meta.url)), need = createRequire(import.meta.url);
const FONT = `@font-face{font-family:Loose;font-weight:300 800;src:url(data:font/woff2;base64,${readFileSync(need.resolve('@fontsource-variable/funnel-display/files/funnel-display-latin-wght-normal.woff2')).toString('base64')})}`;
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// the same line as on the site, and the thing the page is about stands on it
const GROUND = 520, CSS = `${FONT}*{box-sizing:border-box}html,body{margin:0;width:1200px;height:630px;overflow:hidden}body{position:relative;background:#b9d4ec;color:#1a1c22;font:400 34px/1.28 Loose}h1,p{margin:0}h1{font-weight:600;line-height:.95;letter-spacing:-.05em;text-wrap:balance}.words{position:absolute;left:64px;top:56px}.words p{margin-top:20px;text-wrap:pretty}.words .q{font-size:42px;line-height:1.14;letter-spacing:-.02em}.words .soft{color:#40495a;font-size:30px}.by{position:absolute;left:64px;bottom:30px;font-size:30px}.by b{font-weight:600;letter-spacing:-.03em;margin-right:18px}svg{position:absolute;inset:0}.ink{fill:none;stroke:#1a1c22;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}.open{stroke-dasharray:.1 14}.paper{fill:#fffdf7}.butter{fill:#f7df8e}.pink{fill:#f1bccb}.sage{fill:#9fcbab}.denim{fill:#6d9ad0}.coral{fill:#ec8468}text{font:600 30px Loose;text-anchor:middle}`;
const SHIFT = ' transform="translate(6 5)"', stand = (art: Art, id: string, x: number, size: number, off = SHIFT): string => thing({ id, x, y: GROUND }, 0, size, art, off);
const scene = (inside: string, open = false): string => `<svg width="1200" height="630"><path class="ink${open ? ' open' : ''}" d="M-10 ${GROUND + 1}C300 ${GROUND - 3} 700 ${GROUND + 3} 1210 ${GROUND - 1}"/>${inside}</svg>`;
const big = (s: string, most: number, room: number): number => Math.min(most, Math.round(room / (s.length * .55)));

function card({ view, item, title, description }: Page): string {
  if (view === 'projects' && item) {
    const n = NOTES[item]!, finding = PROJ.flatMap(({ items }) => items).find(([x]) => x === item)?.[2] ?? 'Built like an MLOps system, tested like one, and secured like one.', name = n.title;
    return `<body>${scene(stand(PROJECTS, item, 985, 2.55))}<div class="words" style="width:760px"><h1 style="font-size:${big(name, 118, 760)}px">${esc(name)}</h1><p class="q">${n.q}</p><p class="soft">${esc(finding)}</p></div>`;
  }
  if (view === 'research' && item) {
    const b = BRIEFS[item]!, [, status, , finding] = RUNS.find(([x]) => x === item)!, open = status === 'run', all = bars(item, 940, GROUND, 2.1), max = Math.max(...all.map((x) => x.value));
    const chart = `${all.map((x) => (x.value ? `<path class="${x.main ? (x.value < max / 4 ? 'coral' : 'butter') : 'paper'}" transform="translate(7 7)" d="M${x.left} ${GROUND}V${x.top}H${x.right}V${GROUND}Z"/>` : '')).join('')}${all.map((x) => (x.value ? `<path class="ink" d="M${x.left} ${GROUND}V${x.top}H${x.right}V${GROUND}"/>` : '')).join('')}${all.filter((x) => x.main || x.value === max).map((x) => `<text x="${(x.left + x.right) / 2}" y="${x.top - 14}">${x.words}</text>`).join('')}`;
    return `<body>${scene(open ? stand(RUNNING, item, 985, 2.4) : chart, open)}<div class="words" style="width:${b.q.length > 70 ? 640 : 610}px"><h1 style="font-size:${b.q.length > 70 ? 50 : 60}px;line-height:1.02;letter-spacing:-.035em">${esc(b.q)}</h1><p class="soft">${slug(item)}: ${esc(open ? 'still running. No numbers until I trust them.' : finding)}</p></div>`;
  }
  const name = title.split(' · ')[0] ?? '', art = view === 'security' ? stand(PROJECTS, 'promptsentinel', 985, 2.6) : stand(THINGS, view!, 985, 2.6, '');
  return `<body>${scene(art)}<div class="words" style="width:780px"><h1 style="font-size:${big(name, 168, 780)}px">${esc(name.toLowerCase())}</h1><p>${esc(description)}</p></div>`;
}
const sign = '<p class="by"><b>neha sharma</b>nehavoc.dev</p>';

const nameOf = ({ view, item }: Page): string => [view, item && slug(item)].filter(Boolean).join('-');
// What each card was made from. If a result changes and its card doesn't, a test says so.
export const made = (page: Page): string => createHash('sha256').update(card(page)).digest('hex').slice(0, 12);
export const MADE = here('previews/made.json');

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const wanted = process.argv[2]?.toLowerCase() ?? '', out = here('../public/previews/'), temp = mkdtempSync(join(tmpdir(), 'cards-')), log = existsSync(MADE) ? JSON.parse(readFileSync(MADE, 'utf8')) as Record<string, string> : {};
  mkdirSync(out, { recursive: true });
  const browser = spawn(chrome(), ['--headless', '--disable-gpu', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), '--hide-scrollbars', '--disable-background-networking', '--disable-component-update', '--remote-debugging-port=0', `--user-data-dir=${join(temp, 'profile')}`, '--window-size=1200,630', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  try {
    // one browser for all cards, told what to do over its own debugging connection
    const port = await new Promise<string>((ok) => browser.stderr.on('data', (d: Buffer) => { const m = /ws:\/\/[^:]+:(\d+)/.exec(String(d)); if (m) ok(m[1]!); }));
    const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json() as { type: string; webSocketDebuggerUrl: string }[];
    const line = new WebSocket(tabs.find((t) => t.type === 'page')!.webSocketDebuggerUrl), waiting = new Map<number | string, (x: { data: string }) => void>();
    await new Promise((ok) => line.addEventListener('open', ok));
    line.addEventListener('message', ({ data }) => { const m = JSON.parse(String(data)) as { id?: number; method?: string; result: { data: string } }; const key = m.id ?? m.method!; waiting.get(key)?.(m.result); waiting.delete(key); });
    let id = 0;
    const tell = (method: string, params: object = {}) => new Promise<{ data: string }>((ok) => { waiting.set(++id, ok); line.send(JSON.stringify({ id, method, params })); });
    await tell('Page.enable');
    await tell('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
    for (const page of PAGES.filter((p) => p.view && nameOf(p).includes(wanted))) {
      const name = nameOf(page), file = join(temp, `${name}.html`), loaded = new Promise((ok) => waiting.set('Page.loadEventFired', ok));
      writeFileSync(file, `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head>${card(page)}${sign}</body></html>`);
      await tell('Page.navigate', { url: pathToFileURL(file).href });
      await loaded;
      await tell('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => new Promise((ok) => setTimeout(ok, 60)))', awaitPromise: true });
      const { data } = await tell('Page.captureScreenshot', { format: 'jpeg', quality: 86, clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } });
      writeFileSync(join(out, `${name}.jpg`), Buffer.from(data, 'base64'));
      log[name] = made(page);
      console.log(`${name}.jpg ${Math.round(data.length * 0.75 / 1024)} KB`);
    }
    line.close();
    writeFileSync(MADE, `${JSON.stringify(Object.fromEntries(Object.entries(log).sort()), null, 1)}\n`);
  } finally {
    browser.kill();
    await new Promise((ok) => browser.once('exit', ok));
    rmSync(temp, { recursive: true, force: true, maxRetries: 9, retryDelay: 200 });
  }
}
