// The Projects page: the same line as on the home page, only longer. It wanders through the page and every project stands on it.
import { HOOK, PROJ, START } from './catalog.ts';
import { NOTES } from './notes.ts';
import { bend, draw, hover, light, loss, smooth, walk, type Layout, type Point, type Spot } from './line.ts';
import { routePath } from './route.ts';
import { PROJECTS } from './things.ts';

const GROUPS = PROJ.map(({ c, items }, i) => ({ name: c, ids: [...items.map(([n]) => n), ...(i === PROJ.length - 1 ? ['pod-neha'] : [])] })); // the line ends where you are
const LOOP = [[-3, 0], [-.7, -.4], [.85, -1.7], [.6, -3], [0, -3.4], [-.6, -3], [-.85, -1.7], [.7, -.4], [3, 0]] as const;
const FINDING: Record<string, string> = Object.fromEntries(PROJ.flatMap(({ items }) => items.map(([n, , found]) => [n, found])));

/** Where everything goes. h: the room there is without scrolling. If that's not enough, the page gets longer. */
export function shelf(w: number, h: number): Layout & { tall: number; signs: { name: string; x: number; y: number }[] } {
  const cols = w > 1080 ? 6 : w > 700 ? 4 : 2, phone = cols === 2, rows = GROUPS.flatMap(({ name, ids }) => Array.from({ length: Math.ceil(ids.length / cols) }, (_, i) => ({ ids: ids.slice(i * cols, i * cols + cols), sign: i ? '' : name })));
  const from = phone ? .27 : cols === 4 ? .23 : .19, step = ((phone ? .74 : cols === 4 ? .87 : .915) - from) / (cols - 1), label = 74, high = Math.max(phone ? 170 : 184, (h - 58) / rows.length), size = Math.min(1.2, (high - label - 14) / 122, step * w / 138);
  const way: Point[] = [], spots: Spot[] = [], signs = []; let y = 0;
  for (const [r, { ids, sign }] of rows.entries()) {
    const before = y - label, last = r === rows.length - 1, back = r % 2 === 1; y += high + (phone && sign ? 48 : 0); const g = Math.round(y - label), x = (i: number) => (from + step * i) * w;
    if (sign) signs.push({ name: sign, x: phone ? 34 : w * .036, y: phone ? g - high + label - 14 : g + 10 });
    way.push(...(r ? bend(back ? w - (phone ? 12 : w * .022) : phone ? 12 : w * .016, Math.round(before), g, back ? 1 : -1) : loss(-6, 4, w * (phone ? .1 : .115), g)));
    const here = ids.map((id, i) => ({ id, x: x(last && back ? ids.length - 1 - i : i), y: g })); spots.push(...here);
    const row: Point[] = [...here].sort((a, b) => a.x - b.x).flatMap(({ x: at }, i): Point[] => [[at - 58 * size, g + (i % 2 ? .8 : -.8)], [at + 58 * size, g]]);
    const a0 = x(ids.length - 1) + 75 * size, free = w * .955 - a0; // room to spare: the line shows off
    if (!last) for (const [at, R] of free > 420 * size ? [[.34, 30], [.74, 19]] : free > 150 * size ? [[.55, 25]] : []) row.push(...LOOP.map(([a, b]): Point => [a0 + free * at! + a * R! * size, g + b * R! * size]));
    if (last) { const pin = here.find((s) => s.id === 'pod-neha')!.x; way.push(...(back ? row.reverse().filter(([a]) => a > pin) : row.filter(([a]) => a < pin)), [pin, g]); } else way.push(...(back ? row.reverse() : row));
  }
  return { path: smooth(way), spots, size, tall: Math.round(y + (phone ? 0 : 50)), signs };
}

const item = (n: string): string => `<a class="item" data-r="${n}" href="${routePath({ view: 'projects', item: n })}"><b>${START.includes(n) ? '<i class="star" title="a good one to start with">★</i> ' : ''}${n === 'pod-neha' ? 'pod/neha' : n}</b><small>${HOOK[n] ?? 'this website. You are here'}</small>${NOTES[n]?.toy || NOTES[n]?.lab ? '<span class="tag">try it</span>' : ''}</a>`;
export const shelfHTML = (): string => `<div id="shelf"><svg class="drawn" aria-hidden="true"></svg>${GROUPS.map((g) => `<h3 class="sign">${g.name}</h3>${g.ids.map(item).join('')}`).join('')}</div>`;

/** Lays the page out, and again whenever it changes size. tell: gets the result of the project someone points at. */
export function onShelf(box: HTMLElement, scroller: HTMLElement, reduce: boolean, tell: (found: string | null) => void, moved: (by: number) => void) {
  const svg = box.querySelector('svg')!, links = [...box.querySelectorAll<HTMLElement>('.item')], signs = [...box.querySelectorAll<HTMLElement>('.sign')], road = walk(reduce); let off = 0, soon = 0;
  function place(): void {
    const w = scroller.clientWidth, h = scroller.clientHeight; if (!w || !h) return; const l = shelf(w, h);
    box.style.height = `${l.tall}px`; svg.setAttribute('viewBox', `0 0 ${w} ${l.tall}`); svg.innerHTML = draw(l, PROJECTS, ' transform="translate(6 5)"');
    for (const s of l.spots) links.find((a) => a.dataset['r'] === s.id)!.style.cssText = `left:${s.x.toFixed(1)}px;top:${s.y + 8}px;--up:${(116 * l.size).toFixed(0)}px;--half:${(48 * l.size).toFixed(0)}px;--col:${Math.round(Math.min(l.spots[1]!.x - l.spots[0]!.x - 10, 2 * (w * .974 - s.x) - 10))}px`; // words stay inside the line
    l.signs.forEach((s, i) => { signs[i]!.style.cssText = `left:${s.x.toFixed(1)}px;top:${s.y.toFixed(1)}px`; });
    road.lay(svg.querySelector<SVGPathElement>('[data-way]')!, l, 0, 0); scrolled();
  }
  const scrolled = (): void => { const was = off; off = scroller.getBoundingClientRect().top - scroller.scrollTop; moved(off - was); clearTimeout(soon); soon = window.setTimeout(() => road.between(scroller.scrollTop + 100, scroller.scrollTop + scroller.clientHeight), 250); };
  let awake = false; // the mouse still lies where it clicked on the home page. Whatever happens to be under it now can wait until it moves
  const point = (a: HTMLElement | null): void => {
    const id = a?.dataset['r'] ?? null; if (!awake && a !== document.activeElement) return; light(svg, id);
    if (scroller.clientWidth > 700) tell(id && (FINDING[id] ?? null)); // on a phone the page would jump under the finger
    if (id) { clearTimeout(soon); soon = window.setTimeout(() => road.to(id, true), 420); }
  };
  hover(links, point); box.addEventListener('pointermove', () => { awake = true; point(links.find((a) => a.matches(':hover')) ?? null); }, { once: true });
  place(); const watch = new ResizeObserver(place); watch.observe(scroller); scroller.addEventListener('scroll', scrolled, { passive: true });
  if (!reduce) { svg.classList.add('drawing'); setTimeout(() => svg.classList.remove('drawing'), 3600); }
  return { get size() { return road.size; }, step: (): Point => { const [x, y] = road.step(); return [x, y + off]; }, stop: (): void => { watch.disconnect(); clearTimeout(soon); scroller.removeEventListener('scroll', scrolled); } };
}
