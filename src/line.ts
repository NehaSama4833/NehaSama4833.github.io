// The home page: one lazy line across the page. It is a training loss curve, and it goes down eventually.
// The seven pages just lie around on it, and Nyx strolls from one to the next.
import { playable } from './pull.ts';
import { THINGS, type Art } from './things.ts';
export type Spot = { id: string; x: number; y: number; nyx?: number }; // nyx: where she stands when she visits, if it isn't simply next to it
export type Layout = { path: string; spots: Spot[]; size: number };
export type Point = [number, number];

const ORDER = ['projects', 'research', 'resume', 'contact', 'writing', 'community'];
// a loss curve: down fast, then slower, never quite smooth
const LOSS: Point[] = [[0, 0], [.045, .06], [.085, .19], [.11, .2], [.155, .34], [.19, .38], [.235, .53], [.28, .57], [.32, .69], [.39, .73], [.44, .82], [.53, .85], [.6, .92], [.71, .93], [.79, .985], [.89, .985], [1, 1]];

export const smooth = (p: Point[]): string => p.slice(1).reduce((d, [x, y], i) => { const [a, b] = p[i]!, [pa, pb] = p[i - 1] ?? p[i]!, [na, nb] = p[i + 2] ?? [x, y]; return `${d}C${[a + (x - pa) / 6, b + (y - pb) / 6, x - (na - a) / 6, y - (nb - b) / 6, x, y].map((n) => n.toFixed(1)).join(' ')}`; }, `M${p[0]!.join(' ')}`);
export const loss = (x: number, y: number, X: number, Y: number): Point[] => LOSS.map(([a, b]) => [x + (X - x) * a, y + (Y - y) * b]);

const wide = (w: number, h: number): boolean => w > 820 || (h < 480 && w > h); // a phone held sideways is a small laptop
/** round the corner at x, from one row down to the next. s: 1 on the right, -1 on the left */
export const bend = (x: number, a: number, b: number, s: number): Point[] => [[x - s * 26, a], [x - s * 4, a + 10], [x, a + (b - a) * .4], [x - s * 3, b - 14], [x - s * 24, b]];
/** Where everything goes. top: where the words on the page end, only phones need to know. */
export function layout(w: number, h: number, top: number): Layout {
  if (wide(w, h)) {
    const size = Math.min(1.5, Math.max(w > 820 ? .6 : .46, Math.min(w / 1366, h / 768))), y = Math.round(h - 158 * size), xs = [.386, .495, .6, .707, .799, .895], end = w * .94;
    const ground: Point[] = xs.flatMap((x, i): Point[] => [[x * w - 60 * size, y + (i % 2 ? .8 : -.8)], [x * w + 60 * size, y]]);
    return { size, spots: [...ORDER.map((id, i) => ({ id, x: xs[i]! * w, y })), { id: 'socials', x: w * .92, y: y - 146 * size }],
      path: smooth([...loss(-6, h * .125, w * .325, y), ...ground, [end, y - 1], [w * .974, y - 24 * size], [w * .977, y - 62 * size], [w * .95, y - 96 * size], [w * .932, y - 122 * size], [w * .92, y - 146 * size]]) };
  }
  // a phone: the line comes back and forth, three rows of it
  const from = top + 14, row = (h - 74 - from) / 3, size = Math.min(.92, Math.max(.4, Math.min((row - 34) / 128, w / 440))), g = [0, 1, 2].map((r) => Math.round(from + row * (r + 1) - 30)) as [number, number, number], edge = 13;
  const at = (id: string, x: number, r: 0 | 1 | 2): Spot => ({ id, x: x * w, y: g[r] });
  return { size, spots: [at('projects', .42, 0), at('research', .77, 0), at('resume', .7, 1), at('contact', .3, 1), at('writing', .24, 2), at('community', .52, 2), { id: 'socials', x: w * .83, y: g[2] - 16 }],
    path: smooth([...loss(-6, from - 6, w * .26, g[0]), [w * .6, g[0] - 1], ...bend(w - edge, g[0], g[1], 1), [w * .5, g[1] + 1], ...bend(edge, g[1], g[2], -1), [w * .38, g[2] - 1], [w * .66, g[2]], [w * .79, g[2] + 1], [w * .83, g[2] - 16]]) };
}

/** One thing on the line. off: how far its colours slip out of their outlines. */
export function thing({ id, x, y }: Spot, i: number, size: number, art: Art = THINGS, off = ''): string {
  const t = art[id]!; return `<g class="thing" data-for="${id}" style="--i:${i}" transform="translate(${x.toFixed(1)} ${y}) scale(${size.toFixed(3)})"><g><g${off}>${t.fill.map(([c, d]) => `<path class="${c}" d="${d}"/>`).join('')}</g><path class="ink" d="${t.line}"/></g></g>`;
}
/** The line with the things on it. */
export const draw = (l: Layout, art?: Art, off?: string): string => `<path class="ink" data-way data-line pathLength="1" d="${l.path}"/>${l.spots.map((s, i) => thing(s, i, l.size, art, off)).join('')}`;

/** Nyx's walk along a line. She is in no hurry: now and then she wanders off to another thing. */
export function walk(reduce: boolean) {
  let path: Point[] = [], stops: Record<string, number> = {}, here = 0, goal = 0, rest = 0, first = 0, size = 1;
  const nearest = (s: Point): number => path.reduce((best, p, i) => (Math.hypot(p[0] - s[0], p[1] - s[1]) < Math.hypot(path[best]![0] - s[0], path[best]![1] - s[1]) ? i : best), 0);
  const set = (i: number): void => { goal = Math.max(first, i); rest = 0; };
  return {
    /** a new line, or the same one in a new size. from: she never walks further back than this, start: where she is at first (both are parts of the way) */
    lay(way: SVGPathElement, l: Layout, from: number, start: number, beside = 98, big = 1): void {
      const long = way.getTotalLength(), n = Math.round(long / 5); size = l.size * big; path = Array.from({ length: n + 1 }, (_, i) => { const p = way.getPointAtLength(long * i / n); return [p.x, p.y]; });
      stops = Object.fromEntries(l.spots.map((s) => [s.id, s.nyx === undefined ? nearest([s.x, s.y]) - Math.round(beside * l.size / 5) : nearest([s.nyx, s.y])])); // she stops next to a thing, not on it
      first = Math.round(n * from) || stops[l.spots[0]!.id]!; if (here < first || here > n) here = goal = Math.max(first, Math.round(n * start)); else goal = Math.min(goal, n);
    },
    /** near: she may take a short cut if it's far */
    to(id: string, near = false): void { const i = stops[id]; if (i === undefined) return; set(i); if (near && Math.abs(goal - here) > 70) here = goal - Math.sign(goal - here) * 30; },
    /** keeps her where people can see her */
    between(top: number, bottom: number): boolean { const ok = (i: number) => path[i]![1] > top && path[i]![1] < bottom, i = Object.values(stops).find((s) => s >= first && ok(s)); if (i !== undefined && !ok(Math.floor(here))) { set(i); here = goal; } return i !== undefined; },
    get size() { return size; },
    /** how much of the way is behind her, from 0 to 1 */
    get part() { return here / Math.max(1, path.length - 1); },
    /** one step of 1/60 second */
    step(): Point {
      if (Math.abs(goal - here) < .14) { here = goal; if (!reduce && ++rest > 540) { const all = Object.values(stops); set(all[Math.floor(Math.random() * all.length)]!); } }
      else here += Math.sign(goal - here) * .14;
      const i = Math.floor(here), a = path[i]!, b = path[i + 1] ?? a, k = here - i; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    },
  };
}

/** Puts the line on the home page and keeps it there. Returns Nyx's walk. She has to hold on when someone pulls the line. */
export function line(svg: SVGSVGElement, links: HTMLElement[], reduce: boolean, onPoint: (id: string | null) => void, said: Parameters<typeof playable>[3]) {
  const main = svg.closest('main')!, play = playable(svg, main, reduce, said), hello = document.querySelector('.hello')!, road = walk(reduce); let hot: string | null = null;
  function place(): void {
    const w = innerWidth, h = innerHeight, low = hello.getBoundingClientRect().bottom, l = layout(w, h, low); if (!w || !h) return; main.style.setProperty('--low', `${Math.round(low)}px`); main.style.setProperty('--ground', `${Math.round(l.spots[0]!.y)}px`);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.innerHTML = draw(l);
    for (const s of l.spots) { const a = links.find((x) => x.dataset['id'] === s.id)!, kite = s.id === 'socials' && wide(w, h); a.style.cssText = `left:${s.x.toFixed(1)}px;top:${(kite ? s.y - 104 * l.size : s.y + (s.id === 'socials' ? 16 : 0) + 8).toFixed(1)}px;--up:${(118 * l.size).toFixed(0)}px;--wide:${(112 * l.size).toFixed(0)}px`; a.classList.toggle('left', kite); }
    road.lay(svg.querySelector<SVGPathElement>('[data-way]')!, { ...l, spots: l.spots.filter((s) => s.id !== 'socials') }, wide(w, h) ? .2 : 0, wide(w, h) ? .3 : 0); play.lay(l.spots); // nobody walks up to a kite
  }
  const point = (id: string | null): void => { if (id === hot) return; hot = id; light(svg, id); onPoint(id); if (id) road.to(id); };
  hover(links, (a) => point(a?.dataset['id'] ?? null));
  place(); new ResizeObserver(place).observe(hello); addEventListener('resize', place); void document.fonts?.ready.then(place);
  if (!reduce) { svg.classList.add('drawing'); setTimeout(() => { svg.classList.remove('drawing'); if (!main.inert && !play.playing) play.pluck(wide(innerWidth, innerHeight) ? .2 : .06, 1.5); }, 3200); } // it hums once, so people see that it's a string
  return { get size() { return road.size; }, get playing() { return play.playing; }, step: (): Point => { const [x, y] = road.step(), [a, b] = play.off(road.part); return [x + a, y + b]; } };
}
/** the thing someone points at, or reaches with the keyboard */
export function hover(links: Iterable<HTMLElement>, on: (a: HTMLElement | null) => void): void { for (const a of links) for (const [e, x] of [['pointerenter', a], ['focus', a], ['pointerleave', null], ['blur', null]] as const) a.addEventListener(e, () => on(x)); }
export const light = (svg: Element, id: string | null): void => { for (const g of svg.querySelectorAll<SVGElement>('.thing')) g.classList.toggle('on', g.dataset['for'] === id); };
