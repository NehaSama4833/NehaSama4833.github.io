// The other pages on the line: Community, Socials, Security, and the bits of line on Contact and Writing.
import { smooth, thing, type Point, type Spot } from './line.ts';
import { beside, ledges, shelf, type Page, type Plan, type Shelf } from './shelf.ts';
import { OTHERS, PROJECTS, THINGS } from './things.ts';

export const esc = (t: string): string => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const SHIFT = ' transform="translate(6 5)"', BAKED = new Set(['fire', 'post', 'pencil']), wide = (w: number): boolean => w > 1180; // baked: their colours are out of place already
const put = (s: Spot, i: number, size: number): string => thing(s, i, size, OTHERS, BAKED.has(s.id) ? '' : SHIFT);
const drawn = (l: Shelf): string => `<path class="ink" data-way data-line pathLength="1" d="${l.path}"/>`;
const quiet = { tell: () => null }; // everything there is to say is on the page already

// ---- Things in a row, or on small steps on a phone, with their words next to them ----
export type Entry = { id: string; head: string; note?: string; text: string; to?: string };
const entry = ({ id, head, note, text, to }: Entry): string => { const inside = `<b>${head}</b>${note ? `<i>${note}</i>` : ''}<small>${text}</small>`; return to ? `<a class="item story" data-r="${id}" href="${to}">${inside}</a>` : `<div class="item story" data-r="${id}">${inside}</div>`; };
export const entries = (list: Entry[], signs: string[] = []): string => `<div id="shelf"><svg class="drawn" aria-hidden="true"></svg>${signs.map((x) => `<h3 class="sign">${x}</h3>`).join('')}${list.map(entry).join('')}</div>`;
// five next to each other on a wide screen, and the row is as high as the longest text
const FIVE = (ids: string[]) => (id: string, w: number): number => w * (.155 + .177 * (ids.indexOf(id) % 5)), col = (w: number): number => Math.round(w * .162);
const words: NonNullable<Page['words']> = (s, _l, w) => (wide(w) ? `left:${s.x.toFixed(1)}px;top:${s.y + 10}px;--col:${col(w)}px` : beside(s, w));
const longest = (ids: string[], w: number, tall: (id: string, wide: number) => number): number => Math.max(...ids.map((id) => tall(id, col(w)))) + 34;

// ---- Community: 1,600 people around one fire ----
export type Talk = { title: string; where: string; when: string; about?: string };
const GROUPS: Entry[] = [
  { id: 'flag', head: 'AWS Student Builder Group', note: 'leader', text: 'I started it from zero in February 2026. We got into action in April and do something every month.' },
  { id: 'cloud', head: 'Google Developer Groups on Campus', note: 'cloud lead', text: 'I run the cloud track for Google\'s developer community on campus.' },
  { id: 'camera', head: 'AMAR Media', note: 'social sector lead', text: 'A media team linked to the Salesian Sisters of Don Bosco. I lead the social sector work there.' },
  { id: 'bulb', head: 'ACM chapter', note: 'mentor', text: 'I mentor juniors in my college\'s ACM chapter.' },
  { id: 'plant', head: 'HerTechEra, AWS User Group Pune', note: 'volunteer', text: 'I volunteer with HerTechEra at the AWS User Group Pune.' },
];
export const talks = (list: Talk[]): Entry[] => [...list.slice(0, 3).map((t, i): Entry => ({ id: ['mic', 'board', 'mug'][i]!, head: esc(t.title), note: esc([t.where, t.when].filter(Boolean).join(', ')), text: esc(t.about ?? '') })), { id: 'post', head: 'Want me at your event?', note: 'MLOps, LLM serving, AI security', text: 'Pick one and invite me →', to: '/contact/' }];
export const together = (list: Talk[]): Entry[] => [...GROUPS, ...talks(list)];

/** One dot for each of us, sitting around the fire. The first one is me. */
export function crowd(x: number, y: number, inner: number, outer: number, many = 1600): { dots: Point[]; gap: number } {
  const dots: Point[] = []; let gap = Math.sqrt((Math.PI / 2) * (outer ** 2 - inner ** 2) / many), step = 0;
  const fill = (): void => { dots.length = 0; for (let k = 0; dots.length < many; k++) { const r = inner + k * gap, n = Math.floor((Math.PI * r) / gap); step = r; for (let i = 0; i <= n && dots.length < many; i++) { const a = Math.PI * (i / n); dots.push([x - Math.cos(a) * r, y - 5 - Math.sin(a) * r]); } } };
  fill(); while (step > outer) { gap *= .985; fill(); } return { dots, gap };
}
function people(x: number, y: number, inner: number, outer: number): string {
  const { dots, gap } = crowd(x, y, inner, outer), colours = ['paper', 'butter', 'pink', 'sage', 'denim'], [me, ...rest] = dots;
  return `<g class="crowd">${colours.map((c, k) => `<path class="dots ${c}" stroke-width="${(gap * .66).toFixed(1)}" d="${rest.filter((_, i) => (i * 7 + (i >> 3)) % 5 === k).map(([a, b]) => `M${a.toFixed(1)} ${b.toFixed(1)}h0`).join('')}"/>`).join('')}</g><circle class="me" cx="${me![0].toFixed(1)}" cy="${(me![1] - 1).toFixed(1)}" r="${Math.max(6, gap * .85).toFixed(1)}"/><text class="num" x="${(me![0] + 13).toFixed(1)}" y="${(me![1] - 7).toFixed(1)}">me</text>`;
}
const PLACE = .73, big = (w: number): number => Math.min(330, w * .235), small = (w: number): number => Math.min(250, w / 2 - 12);
export function communityPage(list: Entry[]): Page {
  const ids = list.map((e) => e.id), five = FIVE(ids), plan: Plan = { ...quiet, art: () => '', cols: () => 5, label: () => 0, groups: [{ name: '', ids: ['fire'] }, { name: 'Groups', ids: ids.slice(0, 5) }, { name: 'Talks', ids: ids.slice(5) }], where: (id, w) => (id === 'fire' ? w * PLACE : five(id, w)), end: ({ w }) => w + 6 };
  return {
    ...quiet, lay: (w, _h, tall) => (wide(w) ? shelf({ ...plan, ...((label) => ({ label: () => label, room: (r: number) => (r === 0 ? big(w) - 82 : r === 1 ? 52 - label : 0) }))(longest(ids, w, tall)) }, w, 0, { fire: w * PLACE - big(w) - 36 }) : ledges(ids, w, tall, { start: small(w) + 26 })),
    words,
    art: (l) => { const fire = l.spots.find((s) => s.id === 'fire'), w = fire ? fire.x / PLACE : 0, at: Spot = fire ?? { id: 'fire', x: l.wide! / 2, y: small(l.wide!) + 26 }, r = fire ? big(w) : small(l.wide!); return `${people(at.x, at.y, r * .24, r)}${drawn(l)}${put(at, 0, r / 330 * 1.05)}${l.spots.filter((s) => s.id !== 'fire').map((s, i) => put(s, i + 1, l.size)).join('')}`; },
  };
}

// ---- Security: what could go wrong, and what stops it ----
const wrong = (id: string, head: string, bad: string, good: string): Entry => ({ id, head, text: `<em>Could go wrong:</em> ${bad}.<br><em>What stops it:</em> ${good}.` });
export const THREATS: Entry[] = [
  wrong('browser', 'Your browser', 'a tampered library or an injected script', 'no CDN, pinned versions, strict CSP'),
  wrong('post', 'The contact chat', 'script injection through what you type', 'escaping, tested'),
  wrong('robot', 'Nyx, her own tiny LLM', 'prompt injection, or saying wrong things about me', 'she can only state what\'s on her fact sheet, and a test blocks the deploy if that breaks'),
  wrong('moon', 'The nightly data', 'hidden HTML in a repo description or feed, or broken data', 'escaping, a link allow-list, and a data contract that blocks the deploy'),
  wrong('medal', 'My reputation', 'a number on this site that isn\'t true', 'every result links to its repo, and 97 of the numbers get checked against it every night'),
];
export function securityPage(): Page {
  const ids = THREATS.map((t) => t.id), plan: Plan = { ...quiet, art: () => '', cols: () => 5, label: () => 0, where: FIVE(ids), groups: [{ name: '', ids }], end: ({ w }) => w + 6 };
  return { ...quiet, lay: (w, _h, tall) => (wide(w) ? ((label) => shelf({ ...plan, label: () => label }, w, label + 58 + 136))(longest(ids, w, tall)) : ledges(ids, w, tall)), words, art: (l) => drawn(l) + l.spots.map((s, i) => put(s, i, l.size)).join('') };
}

// ---- Socials: one kite for each place, and Nyx has to hold the strings ----
export type Kite = { id: string; name: string; who: string; what: string; to: string };
const SAILS: [string, string][] = [['paper', 'sage'], ['denim', 'paper'], ['pink', 'butter'], ['butter', 'paper'], ['paper', 'denim'], ['sage', 'pink']];
export const kiteHTML = (list: Kite[]): string => `<div id="shelf" class="sky"><svg class="drawn" aria-hidden="true"></svg>${list.map(({ id, name, who, what, to }) => `<a class="item kite" data-r="${id}" href="${esc(to)}"${to.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener"'}><b>${name}</b><i>${esc(who).replace('@gmail', '@<wbr>gmail')}</i><small>${esc(what)}</small></a>`).join('')}</div>`;
export function kitesPage(ids: string[]): Page {
  type Sky = Shelf & { hand: Point };
  return {
    ...quiet,
    lay(w, h): Sky {
      const flat = w > 760, size = flat ? Math.min(1.15, Math.max(.7, Math.min(w / 1500, h / 700))) : .62, n = ids.length, ground = flat ? Math.max(h - 62, 460) : 220 + 220 * Math.ceil(n / 2), middle = w / 2;
      const at = ids.map((_, i) => (flat ? [(.08 + .84 * i / (n - 1)) * w, (Math.min(i, n - 1 - i) % 2 ? .36 : .57) * ground + Math.max(0, 150 * size + 84 - .36 * ground)] : [(i % 2 ? .75 : .25) * w, 176 + 50 * (i % 2) + 220 * (i >> 1)]));
      const spots: Spot[] = ids.map((id, i) => ({ id, x: at[i]![0]!, y: Math.round(at[i]![1]!), nyx: middle })), path = smooth([[-6, ground + 1], [w * .2, ground - 1], [w * .45, ground], [w * .7, ground + 1], [w + 6, ground]]);
      return { path, open: '', road: path, spots, size, tall: ground + (flat ? 62 : 90), signs: [], nyx: 1.45, hand: [middle + 28 * size, ground - 52 * size] }; // her right hand
    },
    words: (s, l, w) => `left:${s.x.toFixed(1)}px;top:${(s.y - 146 * l.size).toFixed(1)}px;--col:${Math.round(w > 760 ? w * .15 : w * .46)}px;--down:${Math.round(150 * l.size)}px`,
    art(l) {
      const [x, y] = (l as Sky).hand, flat = l.wide! > 760;
      const string = (s: Spot, i: number): string => (flat ? `M${s.x.toFixed(1)} ${s.y}Q${((s.x + x) / 2).toFixed(1)} ${((s.y + y) / 2 + 34).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}` : `M${s.x.toFixed(1)} ${s.y}C${(l.wide! / 2 + (i - l.spots.length / 2) * 2).toFixed(1)} ${s.y + 26} ${(l.wide! / 2 + (i - l.spots.length / 2) * 2).toFixed(1)} ${s.y + 70} ${x.toFixed(1)} ${y.toFixed(1)}`);
      const kite = (s: Spot, i: number): string => thing(s, i, l.size, { [s.id]: { fill: [[SAILS[i % 6]![0], 'M-46-60 6-134V8Z'], [SAILS[i % 6]![1], 'M6-134 52-92 6 8Z']], line: THINGS['socials']!.line } });
      return `${l.spots.map((s, i) => `<path class="ink thin" d="${string(s, i)}"/>`).join('')}${drawn(l)}${l.spots.map(kite).join('')}`;
    },
  };
}

// ---- Contact: the mailbox. The letter stands on the line, right next to it ----
export const mailPage: Page = {
  ...quiet,
  lay(w, h) { const flat = w > 820, y = flat ? h - 66 : 128, size = flat ? Math.min(1.35, h / 520) : .95, x = flat ? w * .1 : w * .3, path = smooth([[-6, y - 1], [x - 70 * size, y + 1], [x + 70 * size, y], [w * .6, y + 1], [w + 6, y - 1]]); return { path, open: '', road: path, spots: [{ id: 'post', x, y, nyx: x + 104 * size }], size, tall: flat ? h : y + 12, signs: [] }; },
  art: (l) => drawn(l) + l.spots.map((s, i) => put(s, i, l.size)).join(''),
};
// ---- Writing: the pencil that writes the line ----
const CURL = [[-1.5, 0], [-.35, -.2], [.42, -.95], [.28, -1.75], [0, -1.95], [-.28, -1.75], [-.42, -.95], [.35, -.2], [1.5, 0]] as const;
export const pencilPage: Page = {
  ...quiet,
  lay(w) {
    const y = 122, size = w > 820 ? .95 : .7, end = w * (w > 820 ? .93 : .84), curls = Math.max(3, Math.round(w / 150)), from = w * .06, step = (end - 60 * size - from) / curls;
    const way: Point[] = [[-6, y], ...Array.from({ length: curls }, (_, i) => i).flatMap((i): Point[] => { const m = from + step * (i + .5), r = 26 * size * [1, .7, .85, .6, 1.1, .75, .9][i % 7]!; return CURL.map(([a, b]): Point => [m + a * Math.min(r * 1.5, step / 3.1), y + b * r]); }), [end, y - 4]];
    return { path: smooth(way), open: '', road: `M-6 ${y}H${end.toFixed(1)}`, spots: [{ id: 'pencil', x: end + 18 * size, y, nyx: w * .5 }], size, tall: y + 14, signs: [] };
  },
  art: (l) => `<path class="ink" data-line pathLength="1" d="${l.path}"/><path data-way fill="none" d="${l.road}"/>${l.spots.map((s, i) => put(s, i, l.size)).join('')}`,
};
/** a project's little drawing, to put in front of its question */
export const icon = (id: string): string => { const t = PROJECTS[id]!; return `<svg class="drawn icon" viewBox="-66 -124 132 134" aria-hidden="true"><g${SHIFT}>${t.fill.map(([c, d]) => `<path class="${c}" d="${d}"/>`).join('')}</g><path class="ink" d="${t.line}"/></svg>`; };
