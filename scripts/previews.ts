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
import { NOTES } from '../src/notes.ts';
import { PAGES, type Page } from '../src/pages.ts';
import { slug } from '../src/route.ts';
import { chrome } from './resume.ts';

const here = (p: string): string => fileURLToPath(new URL(p, import.meta.url)), need = createRequire(import.meta.url);
const font = (family: string, file: string, weight = 400, style = 'normal'): string => `@font-face{font-family:"${family}";font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${readFileSync(need.resolve(`@fontsource/${file}`)).toString('base64')})}`;
const FONTS = [font('Display', 'geist/files/geist-latin-500-normal.woff2'), font('Hand', 'caveat/files/caveat-latin-700-normal.woff2', 700), font('Hand', 'caveat/files/caveat-latin-500-normal.woff2', 500), font('Mono', 'jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2')].join('');
const NYX = `data:image/png;base64,${readFileSync(here('previews/nyx.png')).toString('base64')}`, ROUGH = readFileSync(need.resolve('roughjs/bundled/rough.js'), 'utf8');
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const sign = '<p class="by">neha<em>voc</em><span>.dev</span></p>';

type Bar = [label: string, value: number, text: string, main: boolean];
const CSS = `${FONTS}*{box-sizing:border-box}html,body{margin:0;width:1200px;height:630px;overflow:hidden}body{position:relative;color:#15173a}p,h1,h2,h3{margin:0}.by{position:absolute;left:78px;bottom:40px;font:400 38px/1 Display;letter-spacing:-.04em;color:#161d45}.by em{font:700 50px/1 Hand;letter-spacing:0;color:#d33a2c}.by span{color:#5a5f80}.nyx{position:absolute;right:52px;bottom:-104px;height:340px}svg{display:block;overflow:visible}
.paper{padding:30px 60px 0 78px;background:repeating-linear-gradient(#fffdf6 0 45px,#d9def2 45px 46.5px);color:#1f2a6b}.paper::before{content:"";position:absolute;left:52px;top:0;bottom:0;border-left:3px solid #f0a79b}.paper h1{font:700 90px/1.05 Hand;white-space:nowrap}.paper h1 small{font:500 42px Hand;color:#d33a2c;margin-left:22px}
.paper h2{margin-top:6px;font:700 56px/1.14 Hand}.paper h2 span{background:linear-gradient(transparent 38%,#ffe27a 38% 92%,transparent 92%);padding:0 8px;margin-left:-8px;box-decoration-break:clone;-webkit-box-decoration-break:clone}.paper h3{margin:18px 0 12px;font:700 38px/1 Hand;color:#d33a2c}.paper .say{margin-top:22px;width:840px;font:500 45px/1.14 Hand}
.study{padding:52px 72px 0 78px;background:#fff;color:#161d45}.study::before{content:"";position:absolute;left:46px;top:0;bottom:0;border-left:3px solid #e9a09a}.home h1{font:400 150px/.88 Display;letter-spacing:-.06em}.home .hi{font:400 44px/1 Display;letter-spacing:-.03em;margin-bottom:12px}.home .lead{margin-top:30px;width:760px;font:400 36px/1.35 Display;letter-spacing:-.02em}.home .lead b{position:relative;font-weight:400;white-space:nowrap}.home .lead svg{position:absolute;left:-14px;top:-9px;width:calc(100% + 28px);height:calc(100% + 18px);overflow:visible}.home .lead path{fill:none;stroke:#d33a2c;stroke-width:4;vector-effect:non-scaling-stroke}.study .k{font:500 24px Mono;color:#5b5a7a}.study .k b{color:#15173a;font-weight:500}.study h2{margin-top:14px;font:400 53px/1.08 Display;letter-spacing:-.03em}.study .find{margin:14px 0 18px;font:400 44px/1.05 Display;letter-spacing:-.03em;color:#d33a2c}.study .big{margin-top:66px;font:400 132px/1 Display;letter-spacing:-.02em}.study .txt{margin-top:20px;width:800px;font:400 37px/1.3 Display}`;

// drawn by hand, like in the notebooks
const bars = (list: Bar[], left: number, width: number, hand: boolean): string => {
  const most = Math.max(...list.map((b) => b[1])) || 1, step = hand ? 56 : 45;
  return `<svg id="bars" width="1060" height="${list.length * step}"></svg><script>{const svg=document.getElementById('bars'),rc=rough.svg(svg),T=(x,y,t,a,s,f,c)=>{const e=document.createElementNS('http://www.w3.org/2000/svg','text');e.setAttribute('x',x);e.setAttribute('y',y);e.setAttribute('text-anchor',a);e.setAttribute('style','font:'+s+'px '+f+';fill:'+c);e.textContent=t;svg.append(e)};
${JSON.stringify(list)}.forEach(([label,value,text,main],i)=>{const y=i*${step},w=Math.max(6,value/${most}*${width});${hand
    ? `T(${left - 16},y+29,label,'end','500 38','Hand','#1f2a6b');svg.append(rc.rectangle(${left},y,w,38,{fill:main?'#ff8a6e':'#b9a3ff',fillStyle:'hachure',hachureGap:6,stroke:'#1f2a6b',strokeWidth:2,roughness:1.3,seed:i+3}));T(${left}+w+16,y+30,text,'start','700 42','Hand',main?'#d33a2c':'#1f2a6b')`
    : `T(${left - 16},y+22,label,'end','500 20','Mono','#5b5a7a');const r=document.createElementNS('http://www.w3.org/2000/svg','rect');for(const[k,v]of Object.entries({x:${left},y,width:w,height:30,rx:8,fill:main?'#d33a2c':'#b9c1e4'}))r.setAttribute(k,v);svg.append(r);T(${left}+w+14,y+23,text,'start','500 23','Mono',main?'#d93a18':'#15173a')`}})}</script>`;
};
const cut = (s: string, n: number): string => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function card({ view, item, title, description }: Page): string {
  if (view === 'projects' && item) {
    const n = NOTES[item]!, finding = PROJ.flatMap(({ items }) => items).find(([x]) => x === item)?.[2];
    // three bars fit under a long question, four under a short one, and the one that matters is always there
    const all = (n.bars ?? []).map(([label, value, text], i): Bar => [label, value, text, i === n.hi]), fits = n.q.length > 46 ? 3 : 4, main = all.findIndex((b) => b[3]), list = main < fits ? all.slice(0, fits) : [...all.slice(0, fits - 1), all[main]!], left = 34 + Math.max(0, ...list.map((b) => b[0].length)) * 15;
    return `<body class="paper"><h1>${esc(n.title)}<small>${esc(n.kanji)}</small></h1><h2><span>${n.q}</span></h2>${list.length && n.res ? `<h3>${esc(n.res)}</h3>${bars(list, left, 720 - left, true)}` : `<p class="say">${esc(finding ?? 'Built like an MLOps system, tested like one, and secured like one.')}</p>`}`;
  }
  if (view === 'research' && item) {
    const b = BRIEFS[item]!, [, status, , finding] = RUNS.find(([x]) => x === item)!, some = (b.bars ?? []).slice(-4).map(([label, value, main]): Bar => [cut(label, 27), value, `${value}${b.u}`, !!main]), list = b.q.length > 84 ? some.slice(-3) : some;
    return `<body class="study"><p class="k"><b>${slug(item)}</b> · ${status === 'run' ? 'still running' : 'a small study'}</p><h2>${esc(b.q)}</h2><p class="find">${esc(list.length ? finding : 'No numbers until I trust them.')}</p>${list.length ? bars(list, 26 + Math.max(...list.map((x) => x[0].length)) * 12, 330, false) : ''}`;
  }
  const [name = ''] = title.split(' · ');
  if (!view) return '<body class="study home"><p class="hi">Hi, I\'m</p><h1>Neha<br>Sharma</h1><p class="lead">I build ML systems, <b>break them on purpose<svg viewBox="0 0 300 60" preserveAspectRatio="none"><path d="M150 5C70 1 6 12 5 31s70 26 150 25 141-9 140-28S226 3 128 8"/></svg></b> and write down what happened.</p>';
  return `<body class="study"><p class="big">${esc(name)}</p><p class="txt">${esc(description)}</p>`;
}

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
    for (const page of PAGES.filter((p) => (nameOf(p) || 'og').includes(wanted))) {
      const name = nameOf(page) || 'og', file = join(temp, `${name}.html`), loaded = new Promise((ok) => waiting.set('Page.loadEventFired', ok));
      writeFileSync(file, `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style><script>${ROUGH}</script></head>${card(page)}${sign}<img class="nyx" src="${NYX}" alt=""></body></html>`);
      await tell('Page.navigate', { url: pathToFileURL(file).href });
      await loaded;
      await tell('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => new Promise((ok) => setTimeout(ok, 60)))', awaitPromise: true });
      const { data } = await tell('Page.captureScreenshot', { format: 'jpeg', quality: 86, clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } });
      writeFileSync(page.view ? join(out, `${name}.jpg`) : here('../public/og.jpg'), Buffer.from(data, 'base64')); // the start page's own card keeps its old address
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
