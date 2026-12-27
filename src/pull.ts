// The line on the home page is a string. Pull it anywhere, let go, and everything on it gets tossed.
// The number next to "loss" is real: the mean squared distance between the line and where it should be. It goes down eventually.
import { pace } from './pace.ts';
import type { Point } from './line.ts';

const TENSION = .34, HOME = .0007, DRAG = .0085, FALL = .034, FASTEST = 2.5, TICKS = 4; // for one of 4 ticks in 1/60 second
/** A string of n points that would rather be straight. All numbers are distances from where it rests. */
export function rope(n: number, calm = false) {
  const x = new Float64Array(n), y = new Float64Array(n), vx = new Float64Array(n), vy = new Float64Array(n), drag = calm ? .09 : DRAG; let held = -1; const grip: Point = [0, 0];
  return {
    x, y, vy,
    tick(hand: { at: number; x: number; y: number } | null): void {
      for (const [d, v] of [[x, vx], [y, vy]] as const) {
        for (let i = 1; i < n; i++) v[i] = (v[i]! + TENSION * (d[i - 1]! + (d[i + 1] ?? d[i]!) - 2 * d[i]!) - HOME * d[i]!) * (1 - (hand ? Math.max(drag, .035) : drag)); // the left end is nailed down, the right one belongs to a kite
        for (let i = 1; i < n; i++) d[i] = d[i]! + v[i]!;
      }
      if (!hand) { held = -1; return; } if (held !== hand.at) { held = hand.at; grip[0] = x[held]!; grip[1] = y[held]!; }
      grip[0] += (hand.x - grip[0]) * .2; grip[1] += (hand.y - grip[1]) * .2; x[held] = grip[0]; y[held] = grip[1]; vx[held] = vy[held] = 0;
    },
    /** a little push, like a finger on a guitar */
    pluck(at: number, by: number): void { for (let i = 1; i < n; i++) vy[i] = vy[i]! + by * Math.exp(-(((i - at) / 5) ** 2)); },
    /** the mean squared error, with 50 pixels as one */
    loss(): number { let sum = 0; for (let i = 0; i < n; i++) sum += x[i]! ** 2 + y[i]! ** 2; return sum / n / 2500; },
    still(): boolean { for (let i = 0; i < n; i++) if (Math.abs(x[i]!) + Math.abs(y[i]!) > .4 || Math.abs(vx[i]!) + Math.abs(vy[i]!) > .03) return false; return true; },
    stop(): void { for (const a of [x, y, vx, vy]) a.fill(0); },
  };
}
/** Something that lies on the line. It gets thrown up when the line snaps, and falls back down. */
export function rider(at: number, tied = false) {
  let y = 0, v = 0, x = 0, turn = 0, spin = 0;
  return {
    at, get x() { return x; }, get y() { return y; }, get turn() { return turn; },
    tick(r: ReturnType<typeof rope>): void {
      const a = Math.max(0, at - 2), b = Math.min(r.y.length - 1, at + 2), ground = r.y[at]!, speed = Math.max(-FASTEST, r.vy[at]!), slope = Math.atan2(r.y[b]! - r.y[a]!, (b - a) * 8) * 34;
      x += (r.x[at]! - x) * .06; if (tied) { y = ground; turn += (x * .16 - turn) * .03; return; } // a kite only swings
      v += FALL; y += v;
      if (y >= ground) { y = ground; if (v > speed) v = v - speed > .7 ? speed - (v - speed) * .3 : speed; spin = (slope - turn) * .05; } else if (Math.abs(spin) < .02) spin = (at % 2 ? 1 : -1) * Math.abs(v) * .06;
      turn = Math.max(-26, Math.min(26, turn + spin)) * (y < ground ? 1 : .985);
    },
    still: (): boolean => Math.abs(y) < .5 && Math.abs(v) < .08 && Math.abs(turn) < .5 && Math.abs(x) < .5,
  };
}

/** Makes the line playable. said: what Nyx has to say about it. */
export function playable(svg: SVGSVGElement, main: HTMLElement, reduce: boolean, said: (what: 'pull' | 'big' | 'calm') => void) {
  const steps = pace(), number = main.querySelector<HTMLElement>('.mse')!; let rest: Point[] = [], r = rope(2), things: { el: SVGElement; home: string; tail: string; body: ReturnType<typeof rider> }[] = [], way: SVGPathElement, smooth = '', on = false, worst = 0;
  let hand: { at: number; x: number; y: number; id: number; from: Point; moved: boolean; link: Element | null } | null = null, mouse: Point | null = null;
  const near = ([x, y]: Point): [at: number, far: number] => rest.reduce<[number, number]>((best, p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); return i && d < best[1] ? [i, d] : best; }, [1, Infinity]);
  function show(): void {
    way.setAttribute('d', `M${rest.map(([x, y], i) => `${(x + r.x[i]!).toFixed(1)} ${(y + r.y[i]!).toFixed(1)}`).join('L')}`);
    for (const { el, home, tail, body } of things) el.setAttribute('transform', `translate(${body.x.toFixed(1)} ${body.y.toFixed(1)}) ${home} rotate(${body.turn.toFixed(1)}) ${tail}`);
    const loss = r.loss(); worst = Math.max(worst, loss); number.textContent = loss.toFixed(2); if (worst > .04) main.classList.add('playing'); // not for a little hum
  }
  function frame(t: number): void {
    if (!on) return; const due = steps(t) * TICKS; for (let i = 0; i < due; i++) { r.tick(hand?.moved ? hand : null); for (const { body } of things) body.tick(r); }
    show(); if (!hand && r.still() && things.every(({ body }) => body.still())) { rested(); if (worst > .3) said('calm'); worst = 0; return; } requestAnimationFrame(frame);
  }
  function rested(): void { on = false; r.stop(); way.setAttribute('d', smooth); for (const { el, home, tail } of things) el.setAttribute('transform', `${home} ${tail}`); number.textContent = '0.00'; main.classList.remove('playing'); }
  function wake(): void { if (on) return; on = true; svg.classList.remove('drawing'); requestAnimationFrame(frame); }
  const pluck = (at: number, by: number): void => { r.pluck(at, by); wake(); };

  main.addEventListener('pointerdown', (e) => {
    const link = (e.target as Element).closest('.ctr'); if (e.button > 0 || hand || (!link && (e.target as Element).closest('a,button'))) return;
    const p: Point = [e.clientX, e.clientY], [at, far] = near(p); if (!link && far > (e.pointerType === 'mouse' ? 24 : 34)) return;
    hand = { at, x: 0, y: 0, id: e.pointerId, from: p, moved: false, link }; if (!link) main.classList.add('held');
  });
  addEventListener('pointermove', (e) => {
    const p: Point = [e.clientX, e.clientY], was = mouse; mouse = p; if (main.inert) return;
    if (hand && e.pointerId === hand.id) {
      const dx = p[0] - hand.from[0], dy = p[1] - hand.from[1], far = Math.hypot(dx, dy); if (!hand.moved && far < 7) return;
      if (!hand.moved) { hand.moved = true; main.classList.add('held'); said('pull'); }
      const give = 250 * (1 - Math.exp(-far / 250)) / (far || 1); hand.x = dx * give; hand.y = dy * give; wake(); return; // the further, the harder
    }
    if (e.pointerType !== 'mouse' || !main.contains(e.target as Node)) return; const [at, far] = near(p), free = !(e.target as Element).closest('a,button'); main.style.cursor = free && far < 24 ? 'grab' : '';
    if (free && was && !reduce && far < Math.min(90, Math.hypot(p[0] - was[0], p[1] - was[1]) + 2)) { const side = (q: Point) => { const a = rest[at - 1]!, b = rest[Math.min(rest.length - 1, at + 1)]!; return Math.sign((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])); }; if (side(was) !== side(p)) pluck(at, Math.max(-.5, Math.min(.5, (p[1] - was[1]) * .03 || .2))); } // brushing over it makes it hum
  }, { passive: true });
  const letGo = (e: PointerEvent): void => {
    if (!hand || e.pointerId !== hand.id) return; const { moved, link, at, x, y } = hand; hand = null; main.classList.remove('held');
    if (!moved) { if (!link) pluck(at, 1.1); return; }
    if (Math.hypot(x, y) > 90) said('big');
    if (link) { const no = (c: Event) => { c.preventDefault(); c.stopPropagation(); }; main.addEventListener('click', no, { capture: true, once: true }); setTimeout(() => main.removeEventListener('click', no, true), 60); } // that was a pull, not a click
  };
  addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo); main.addEventListener('dragstart', (e) => e.preventDefault());
  return {
    /** a new line, after the page changed size */
    lay(spots: { id: string; x: number; y: number }[]): void {
      way = svg.querySelector<SVGPathElement>('[data-way]')!; smooth = way.getAttribute('d')!; const long = way.getTotalLength(), n = Math.max(20, Math.round(long / 8)); rest = Array.from({ length: n }, (_, i) => { const p = way.getPointAtLength(long * i / (n - 1)); return [p.x, p.y]; }); hand = null;
      things = spots.map(({ id, x, y }) => { const el = svg.querySelector<SVGElement>(`[data-for="${id}"]`)!, [home, tail] = el.getAttribute('transform')!.split(' scale') as [string, string]; return { el, home, tail: `scale${tail}`, body: rider(near([x, y])[0], id === 'socials') }; });
      r = rope(n, reduce); if (on) rested();
    },
    pluck: (part: number, by: number): void => pluck(Math.round(part * (rest.length - 1)), by),
    /** how far the line is from its place, at a part of the way */
    off: (part: number): Point => { const i = Math.round(part * (rest.length - 1)); return on ? [r.x[i] ?? 0, r.y[i] ?? 0] : [0, 0]; },
    get playing() { return on; },
  };
}
