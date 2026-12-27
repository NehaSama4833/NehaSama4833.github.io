// A page with one long line: it wanders down the page and things stand on it. Projects and Research are built from this.
import { bend, hover, light, loss, smooth, walk, type Layout, type Point, type Spot } from './line.ts';

export type Shelf = Layout & { road: string; open: string; tall: number; signs: { name: string; x: number; y: number }[]; wide?: number; nyx?: number }; // wide: the room it was made for. nyx: how big she is, if she isn't as big as the rest
export type Page = {
  lay: (w: number, h: number, tall: (id: string, wide: number) => number) => Shelf; // where everything goes. tall: how much room the words of a thing need, if they may be this wide. The spots come in the order Nyx passes them
  words?: (s: Spot, l: Shelf, w: number) => string; // the style of the words that belong to a thing
  art: (l: Shelf) => string; // what goes into the drawing
  beside?: number; // how far from the middle of a thing Nyx stops
  tell: (id: string) => string | null; // what the top of the page says about it
};
export type Plan = Omit<Page, 'lay' | 'words'> & {
  groups: { name: string; ids: string[]; open?: boolean }[]; // open: not finished yet, so its part of the line is dotted
  cols: (w: number) => number; // how many things next to each other. 2 is a phone
  label: (w: number) => number; // the room their words need under the line
  shape?: (id: string, x: number, y: number, size: number) => Point[]; // if the line itself draws something there
  where?: (id: string, w: number) => number | undefined; // a place of its own
  room?: (row: number, w: number) => number; // more room above a row, or less
  end: (l: { spots: Spot[]; w: number; size: number; cols: number }) => number; // where the line stops
};
const LOOP = [[-3, 0], [-.7, -.4], [.85, -1.7], [.6, -3], [0, -3.4], [-.6, -3], [-.85, -1.7], [.7, -.4], [3, 0]] as const;
type Piece = { at: Point[]; hard?: boolean }; // hard: with corners
const trace = (all: Piece[]): string => all.filter(({ at }) => at.length).map(({ at, hard }, i) => (hard ? `M${at.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}` : smooth(at)).replace(/^M/, i ? 'L' : 'M')).join('');

/** Where everything goes. h: the room there is without scrolling. If that's not enough, the page gets longer. stand: where Nyx stands next to a thing, if it matters */
export function shelf(plan: Plan, w: number, h: number, stand: Record<string, number> = {}): Shelf {
  const cols = plan.cols(w), phone = cols === 2, rows = plan.groups.flatMap(({ name, ids, open }) => Array.from({ length: Math.ceil(ids.length / cols) }, (_, i) => ({ ids: ids.slice(i * cols, i * cols + cols), sign: i ? '' : name, open })));
  const from = phone ? .27 : cols === 4 ? .23 : .19, step = ((phone ? .74 : cols === 4 ? .87 : .915) - from) / (cols - 1), label = plan.label(w), high = Math.max((phone ? 96 : 110) + label, (h - 58) / rows.length), size = Math.min(1.2, (high - label - 14) / 122, step * w / 138);
  const done: Piece[] = [], open: Piece[] = [], road: Point[] = [], spots: Spot[] = [], signs = []; let y = 0;
  for (const [r, { ids, sign, open: dotted }] of rows.entries()) {
    const before = y - label, last = r === rows.length - 1, back = r % 2 === 1; y += high + (phone && sign ? 48 : 0) + (plan.room?.(r, w) ?? 0); const g = Math.round(y - label), x = (i: number) => (from + step * i) * w;
    if (sign) signs.push({ name: sign, x: phone ? 34 : w * .036, y: phone ? g - high + label - 18 : g + 10 });
    const corner = r ? bend(back ? w - (phone ? 12 : w * .022) : phone ? 12 : w * .016, Math.round(before), g, back ? 1 : -1) : loss(-6, 4, w * (phone ? .1 : .115), g);
    const here = ids.map((id, i) => ({ id, x: plan.where?.(id, w) ?? x(last && back ? ids.length - 1 - i : i), y: g, ...(id in stand ? { nyx: stand[id]! } : {}) })); spots.push(...here); const across = [...here].sort((a, b) => a.x - b.x);
    let row: Piece[] = [{ at: [] }]; const more = (p: Point[]) => row.at(-1)!.at.push(...p);
    for (const [i, s] of across.entries()) { const drawn = plan.shape?.(s.id, s.x, g, size); if (drawn) row.push({ at: drawn, hard: true }, { at: [] }); else more([[s.x - 58 * size, g + (i % 2 ? .8 : -.8)], [s.x + 58 * size, g]]); }
    const a = x(ids.length - 1) + 75 * size, free = w * .955 - a; // room to spare: the line shows off
    if (!last && !dotted && ids.length < cols && !plan.where?.(ids[0]!, w)) for (const [at, R] of free > 420 * size ? [[.34, 30], [.74, 19]] : free > 150 * size ? [[.55, 25]] : []) more(LOOP.map(([p, q]): Point => [a + free * at! + p * R! * size, g + q * R! * size]));
    if (last) { const stop = plan.end({ spots, w, size, cols }), past = ([p]: Point) => (back ? p > stop : p < stop); for (const p of row) if (!p.hard) p.at = p.at.filter(past); if (back) row = [{ at: [[stop, g]] }, ...row]; else more([[stop, g]]); }
    if (back) row = row.reverse().map((p) => ({ ...p, at: [...p.at].reverse() }));
    done.push(...(dotted ? [{ at: corner }] : [{ at: [...corner, ...row[0]!.at] }, ...row.slice(1)])); if (dotted) open.push({ at: [corner.at(-1)!, ...row[0]!.at] }, ...row.slice(1));
    const flat = across.flatMap(({ x: at }): Point[] => [[at - 58 * size, g], [at + 58 * size, g]]); // nobody climbs over a bar chart
    road.push(...corner, ...(plan.shape ? (back ? flat.reverse() : flat) : row.flatMap((p) => p.at)));
  }
  return { path: trace(done), open: trace(open), road: smooth(road), spots, size, tall: Math.round(y + (phone ? 0 : 50)), signs };
}

/** A phone: a narrow flight of steps on the left, and the words next to it. start: what is above it, if there is something. dotted: the first step isn't real yet */
export function ledges(ids: string[], w: number, tall: (id: string, wide: number) => number, { start = 0, dotted = false } = {}): Shelf {
  let at = start + 88; const col = Math.round(Math.min(440, w - 160)), rows = ids.map((id) => { const y = at; at += Math.max(112, tall(id, col) + 20); return y; }); // long words push the next step down
  const size = .64, a = 12, b = 132, y = (i: number) => rows[i]!, spots: Spot[] = ids.map((id, i) => ({ id, x: 90, y: y(i), nyx: 34 }));
  const way = (from: number, to: number): Point[] => Array.from({ length: to - from }, (_, k) => k + from).flatMap((i): Point[] => [...(i ? bend(i % 2 ? b : a, y(i - 1), y(i), i % 2 ? 1 : -1) : start ? [[w + 6, start], [38, start], ...bend(a, start, y(0), -1).slice(1)] : [[-6, y(0)]]) as Point[], ...((i % 2 ? [[96, y(i)], [44, y(i)]] : [[44, y(i)], [96, y(i)]]) as Point[])]);
  const all = way(0, ids.length), first = way(0, 1); all.push([ids.length % 2 ? b : -6, y(ids.length - 1)]);
  return { path: smooth(dotted ? all.slice(first.length + 1) : all), open: dotted ? smooth(all.slice(0, first.length + 2)) : '', road: smooth(all), spots, size, tall: y(ids.length - 1) + 40 + (w > 700 ? 40 : 0), signs: [] };
}
/** the words next to a step */
export const beside = (s: Spot, w: number): string => `left:148px;top:${s.y - 78}px;--col:${Math.round(Math.min(440, w - 160))}px`;

export const shelfHTML = (plan: Plan, item: (id: string) => string): string => `<div id="shelf"><svg class="drawn" aria-hidden="true"></svg>${plan.groups.map((g) => `<h3 class="sign">${g.name}</h3>${g.ids.map(item).join('')}`).join('')}</div>`;

const words = (s: Spot, l: Shelf, w: number): string => `left:${s.x.toFixed(1)}px;top:${s.y + 8}px;--up:${(116 * l.size).toFixed(0)}px;--half:${(48 * l.size).toFixed(0)}px;--col:${Math.round(Math.min(l.spots[1]!.x - l.spots[0]!.x - 10, 2 * (w * .974 - s.x) - 10))}px`; // they stay inside the line
export const rows = (plan: Plan): Page => ({ ...plan, lay: (w, h) => shelf(plan, w, h) });

/** Lays the page out, and again whenever it changes size. tell: gets the words about the thing someone points at. moved: how far the page scrolled. */
export function onShelf(page: Page, box: HTMLElement, scroller: HTMLElement, reduce: boolean, tell: (words: string | null) => void, moved: (by: number) => void, seen: (near: boolean) => void) {
  const svg = box.querySelector('svg')!, links = [...box.querySelectorAll<HTMLElement>('.item')], signs = [...box.querySelectorAll<HTMLElement>('.sign')], road = walk(reduce); let off = 0, side = 0, top = 0, soon = 0, near = true;
  function place(): void {
    const w = box.clientWidth, h = scroller.clientHeight; if (!w || !h) return; const l = page.lay(w, h, (id, wide) => { const a = links.find((x) => x.dataset['r'] === id)!; a.style.cssText = `--col:${wide}px`; return a.offsetHeight; }); l.wide = w;
    box.style.height = `${l.tall}px`; svg.setAttribute('viewBox', `0 0 ${w} ${l.tall}`); svg.innerHTML = page.art(l);
    for (const s of l.spots) { const a = links.find((x) => x.dataset['r'] === s.id); if (a) a.style.cssText = (page.words ?? words)(s, l, w); }
    l.signs.forEach((s, i) => { signs[i]!.style.cssText = `left:${s.x.toFixed(1)}px;top:${s.y.toFixed(1)}px`; });
    road.lay(svg.querySelector<SVGPathElement>('[data-way]')!, l, 0, 0, page.beside, l.nyx); scrolled();
  }
  const scrolled = (): void => { const was = off; const b = box.getBoundingClientRect(); top = scroller.getBoundingClientRect().top; off = b.top; side = b.left; moved(off - was); clearTimeout(soon); soon = window.setTimeout(() => { const now = road.between(top + 100 - off, top + scroller.clientHeight - off); if (now !== near) seen(near = now); }, 250); };
  let awake = false; // the mouse still lies where it clicked on the home page. Whatever happens to be under it now can wait until it moves
  const point = (a: HTMLElement | null): void => {
    const id = a?.dataset['r'] ?? null; if (!awake && a !== document.activeElement) return; light(svg, id);
    if (scroller.clientWidth > 700) tell(id && page.tell(id)); // on a phone the page would jump under the finger
    if (id) { clearTimeout(soon); soon = window.setTimeout(() => road.to(id, true), 420); }
  };
  hover(links, point); box.addEventListener('pointermove', () => { awake = true; point(links.find((a) => a.matches(':hover')) ?? null); }, { once: true });
  place(); const watch = new ResizeObserver(place); watch.observe(scroller); scroller.addEventListener('scroll', scrolled, { passive: true });
  if (!reduce) { svg.classList.add('drawing'); setTimeout(() => svg.classList.remove('drawing'), 3600); }
  return { get size() { return road.size; }, /** nothing of the line in sight? Then she has better things to do */ get near() { return near; }, step: (): Point => { const [x, y] = road.step(); return [x + side, Math.max(top + 134 * road.size, y + off)]; } /* she never covers the top of the page */, stop: (): void => { watch.disconnect(); clearTimeout(soon); scroller.removeEventListener('scroll', scrolled); } };
}
