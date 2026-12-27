// The home page: one lazy line across the page. It is a training loss curve, and it goes down eventually.
// The seven pages just lie around on it, and Nyx strolls from one to the next.
type Spot = { id: string; x: number; y: number };
type Layout = { path: string; spots: Spot[]; size: number };
type Point = [number, number];

// Every thing is drawn around the point where it stands on the line. "fill" is the colour, printed slightly off, like a cheap poster.
export const THINGS: Record<string, { fill: [string, string][]; line: string }> = {
  projects: { fill: [['paper', 'M-44 6V-62H58V6Z'], ['pink', 'M-19-54-24-106 39-112 44-60Z']], line: 'M-51 0V-68H51V0ZM-17-68V-44M17-68V-44M-25-68-30-118 33-124 38-70M-1-120 1-98' }, // two boxes
  research: { fill: [['paper', 'M-36 6-8-50V-80H18V-50L46 6Z'], ['sage', 'M-26-5-14-28H25L37-5Z']], line: 'M-44 0-15-58V-94M14-94V-58L43 0ZM-24-94H23M-26-34H26M-10-18a4 4 0 1 0 8 0a4 4 0 1 0-8 0M9-26a3 3 0 1 0 6 0a3 3 0 1 0-6 0M-4-112a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4-132a6 6 0 1 0 12 0a6 6 0 1 0-12 0' }, // a flask
  resume: { fill: [['denim', 'M-45-57Q-45-66-36-66H50Q59-66 59-57V-3Q59 6 50 6H-36Q-45 6-45-3Z']], line: 'M-52-63Q-52-72-43-72H43Q52-72 52-63V-9Q52 0 43 0H-43Q-52 0-52-9ZM-20-72V-86Q-20-94-12-94H12Q20-94 20-86V-72M-52-44H52M-8-50V-37H8V-50' }, // a suitcase
  contact: { fill: [['paper', 'M-28-50Q-28-80 1-80H40V-36H-28Z'], ['coral', 'M16-114H36V-102H16Z']], line: 'M0 0V-42M-36-42V-58Q-36-86-7-86H32V-42ZM-36-58Q-36-86-20-86-4-82-4-58V-42M16-86V-114H36V-102H16' }, // a mailbox
  writing: { fill: [['butter', 'M-18-5 20-115 46-106 8 4Z']], line: 'M-8 0-24-12 14-122 40-113 2-3ZM-24-12 2-3M7-102 33-93' }, // a pencil
  community: { fill: [['butter', 'M-24 4Q-48-34-14-72-10-52 2-48 0-72 18-92 50-52 34-8 30 2 20 4Z'], ['pink', 'M-10-8Q-14-26 0-38 14-26 8-10Z']], line: 'M-32-4Q-56-42-22-80-18-60-6-56-8-80 10-100 42-60 26-16M-40 0 36-14M-38-14 34 0M-10-14Q-16-32 0-44 16-30 8-16' }, // a fire
  socials: { fill: [['paper', 'M-46-60 6-134V8Z'], ['sage', 'M6-134 52-92 6 8Z']], line: 'M-52-66 0-140 46-98 0 0ZM-52-66 46-98M0-140V0' }, // a kite
};
const ORDER = ['projects', 'research', 'resume', 'contact', 'writing', 'community'];
// a loss curve: down fast, then slower, never quite smooth
const LOSS: Point[] = [[0, 0], [.045, .06], [.085, .19], [.11, .2], [.155, .34], [.19, .38], [.235, .53], [.28, .57], [.32, .69], [.39, .73], [.44, .82], [.53, .85], [.6, .92], [.71, .93], [.79, .985], [.89, .985], [1, 1]];

const smooth = (p: Point[]): string => p.slice(1).reduce((d, [x, y], i) => { const [a, b] = p[i]!, [pa, pb] = p[i - 1] ?? p[i]!, [na, nb] = p[i + 2] ?? [x, y]; return `${d}C${[a + (x - pa) / 6, b + (y - pb) / 6, x - (na - a) / 6, y - (nb - b) / 6, x, y].map((n) => n.toFixed(1)).join(' ')}`; }, `M${p[0]!.join(' ')}`);
const loss = (x: number, y: number, X: number, Y: number): Point[] => LOSS.map(([a, b]) => [x + (X - x) * a, y + (Y - y) * b]);

const wide = (w: number, h: number): boolean => w > 820 || (h < 480 && w > h); // a phone held sideways is a small laptop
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
  const at = (id: string, x: number, r: 0 | 1 | 2): Spot => ({ id, x: x * w, y: g[r] }), bend = (x: number, a: number, b: number, s: number): Point[] => [[x - s * 26, a], [x - s * 4, a + 10], [x, a + (b - a) * .4], [x - s * 3, b - 14], [x - s * 24, b]];
  return { size, spots: [at('projects', .42, 0), at('research', .77, 0), at('resume', .7, 1), at('contact', .3, 1), at('writing', .24, 2), at('community', .52, 2), { id: 'socials', x: w * .83, y: g[2] - 16 }],
    path: smooth([...loss(-6, from - 6, w * .26, g[0]), [w * .6, g[0] - 1], ...bend(w - edge, g[0], g[1], 1), [w * .5, g[1] + 1], ...bend(edge, g[1], g[2], -1), [w * .38, g[2] - 1], [w * .66, g[2]], [w * .79, g[2] + 1], [w * .83, g[2] - 16]]) };
}

export function draw(l: Layout): string {
  const thing = ({ id, x, y }: Spot, i: number) => { const t = THINGS[id]!; return `<g class="thing" data-for="${id}" style="--i:${i}" transform="translate(${x.toFixed(1)} ${y}) scale(${l.size.toFixed(3)})"><g>${t.fill.map(([c, d]) => `<path class="${c}" d="${d}"/>`).join('')}<path class="ink" d="${t.line}"/></g></g>`; };
  return `<path class="ink" id="way" pathLength="1" d="${l.path}"/>${l.spots.map(thing).join('')}`;
}

/** Puts the line on the page and keeps it there. Returns where Nyx is on her stroll. */
export function line(svg: SVGSVGElement, links: HTMLElement[], reduce: boolean, onPoint: (id: string | null) => void) {
  const hello = document.querySelector('.hello')!; let stops: Record<string, number> = {}, path: Point[] = [], here = 0, goal = 0, rest = 0, first = 0, hot: string | null = null;
  function place(): void {
    const w = innerWidth, h = innerHeight, l = layout(w, h, hello.getBoundingClientRect().bottom); if (!w || !h) return;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.innerHTML = draw(l); svg.style.setProperty('--size', String(l.size));
    for (const s of l.spots) { const a = links.find((x) => x.dataset['id'] === s.id)!, kite = s.id === 'socials' && wide(w, h); a.style.cssText = `left:${s.x.toFixed(1)}px;top:${(kite ? s.y - 104 * l.size : s.y + (s.id === 'socials' ? 16 : 0) + 8).toFixed(1)}px;--up:${(118 * l.size).toFixed(0)}px;--wide:${(112 * l.size).toFixed(0)}px`; a.classList.toggle('left', kite); }
    const way = svg.querySelector<SVGPathElement>('#way')!, long = way.getTotalLength(), n = 400; path = Array.from({ length: n + 1 }, (_, i) => { const p = way.getPointAtLength(long * i / n); return [p.x, p.y]; });
    const near = Math.round(98 * l.size / (long / n)); // she stops next to a thing, not on it
    stops = Object.fromEntries(l.spots.filter((s) => s.id !== 'socials').map((s) => [s.id, path.reduce((best, p, i) => (Math.hypot(p[0] - s.x, p[1] - s.y) < Math.hypot(path[best]![0] - s.x, path[best]![1] - s.y) ? i : best), 0) - near])); first = wide(w, h) ? Math.round(n * .2) : stops['projects']!; if (here < first || !here) here = goal = Math.max(first, wide(w, h) ? Math.round(n * .3) : first);
  }
  const point = (id: string | null): void => { if (id === hot) return; hot = id; for (const g of svg.querySelectorAll<SVGElement>('.thing')) g.classList.toggle('on', g.dataset['for'] === id); onPoint(id); if (id && stops[id]) { goal = stops[id]!; rest = 0; } };
  for (const a of links) { const id = a.dataset['id']!; a.addEventListener('pointerenter', () => point(id)); a.addEventListener('focus', () => point(id)); a.addEventListener('pointerleave', () => point(null)); a.addEventListener('blur', () => point(null)); }
  place(); new ResizeObserver(place).observe(hello); addEventListener('resize', place); void document.fonts?.ready.then(place);
  if (!reduce) { svg.classList.add('drawing'); setTimeout(() => svg.classList.remove('drawing'), 3200); }
  return {
    /** one step of 1/60 second. She is in no hurry: now and then she wanders off to the next thing. */
    stroll(): Point {
      if (Math.abs(goal - here) < .12) { here = goal; if (!reduce && ++rest > 540) { rest = 0; const all = Object.values(stops); goal = Math.max(first, all[Math.floor(Math.random() * all.length)]!); } }
      else here += Math.sign(goal - here) * Math.min(.13, Math.abs(goal - here));
      const i = Math.floor(here), a = path[i]!, b = path[Math.min(path.length - 1, i + 1)]!, k = here - i; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    },
  };
}
