// The Résumé page: the line is a staircase. It climbs from the diploma to today, and the last step is dotted, because it hasn't happened yet.
import { SCHOOL, TIMELINE, month, type Step } from './career.ts';
import { bend, smooth, thing, type Point, type Spot } from './line.ts';
import type { Page, Shelf } from './shelf.ts';
import { STEPS } from './things.ts';

type Stop = Pick<Step, 'art' | 'what' | 'more' | 'to'> & { when: string };
/** The steps to show, newest first. real: which open source work GitHub still shows */
export const steps = (real: string[]): Stop[] => [...TIMELINE.filter((s) => s.kind !== 'open source' || real.includes(s.to!)).map((s) => ({ ...s, when: month(s.when) })), SCHOOL];

const n = (x: number): string => x.toFixed(1);
/** A wide screen: up we go, from the left to the right. The first corner stays free for the words. */
export function stairs(ids: string[], w: number, h: number): Shelf {
  const up = [...ids].reverse(), left = w * .016, col = (w - left * 2) / up.length, size = Math.min(1.1, (col - 38) / 112), under = 142, rise = Math.max(27, Math.min(56, (h - 44 - under - 122 * size) / (up.length - 1))), low = Math.max(h - 44, under + 122 * size + rise * (up.length - 1)) - under;
  const y = (i: number) => Math.round(low - i * rise), spots: Spot[] = up.map((id, i) => ({ id, x: left + col * (i + .5) + col * .1, y: y(i), nyx: left + col * i + col * .15 })), r = 9;
  const climb = (from: number, to: number): string => { let d = ''; for (let i = from; i < to; i++) { const x = left + col * (i + 1); d += `H${n(x - r)}Q${n(x)} ${y(i)} ${n(x)} ${y(i) - r}V${y(i + 1) + r}Q${n(x)} ${y(i + 1)} ${n(x + r)} ${y(i + 1)}`; } return d; };
  const last = up.length - 1, turn = left + col * last, path = `M-6 ${y(0)}${climb(0, last - 1)}H${n(turn - r)}`, open = `M${n(turn - r)} ${y(last - 1)}${climb(last - 1, last)}H${w + 6}`;
  return { path, open, road: path + open.replace(/^M[\d.]+ [\d.]+/, ''), spots, size, tall: low + under, signs: [] };
}
/** A phone: a narrow flight of steps on the left, the newest one on top, and the words next to it. */
export function ledges(ids: string[], w: number, tall: (id: string, wide: number) => number): Shelf {
  let at = 88; const col = Math.round(Math.min(440, w - 160)), rows = ids.map((id) => { const y = at; at += Math.max(112, tall(id, col) + 20); return y; }); // long words push the next step down
  const size = .64, a = 12, b = 132, y = (i: number) => rows[i]!, spots: Spot[] = ids.map((id, i) => ({ id, x: 90, y: y(i), nyx: 34 }));
  const way = (from: number, to: number): Point[] => Array.from({ length: to - from }, (_, k) => k + from).flatMap((i): Point[] => [...(i ? bend(i % 2 ? b : a, y(i - 1), y(i), i % 2 ? 1 : -1) : [[-6, y(0)]] as Point[]), ...((i % 2 ? [[96, y(i)], [44, y(i)]] : [[44, y(i)], [96, y(i)]]) as Point[])]);
  const all = way(0, ids.length), first = way(0, 1); all.push([ids.length % 2 ? b : -6, y(ids.length - 1)]);
  return { path: smooth(all.slice(first.length + 1)), open: smooth(all.slice(0, first.length + 2)), road: smooth(all), spots, size, tall: y(ids.length - 1) + 40 + (w > 700 ? 40 : 0), signs: [] };
}
export function cvPage(list: Stop[]): Page {
  const ids = list.map((s) => s.art), wide = (w: number) => w > 1180;
  return {
    lay: (w, h, tall) => (wide(w) ? stairs(ids, w, h) : ledges(ids, w, tall)),
    words: (s, l, w) => (wide(w) ? `left:${n(s.x - w * .968 / ids.length * .1)}px;top:${s.y + 8}px;--up:${Math.round(116 * l.size)}px;--col:${Math.round(w * .968 / ids.length - 4)}px` : `left:148px;top:${s.y - 78}px;--col:${Math.round(Math.min(440, w - 160))}px`),
    art: (l) => `<path class="ink" data-line pathLength="1" d="${l.path}"/><path class="ink open" d="${l.open}"/><path data-way fill="none" d="${l.road}"/>${l.spots.map((s, i) => thing(s, i, l.size, STEPS, ' transform="translate(6 5)"')).join('')}`,
    tell: (id) => { const s = list.find((x) => x.art === id)!; return `${s.when}: ${s.more}.`; },
  };
}
const out = (to: string): string => (to.startsWith('/') ? '' : ' target="_blank" rel="noopener"');
export const stepItem = ({ art, when, what, more, to }: Stop): string => { const text = `<i>${when}</i><b>${what.replace('promptsentinel', 'prompt&shy;sentinel')}</b><small>${more}</small>`; return to ? `<a class="item stair" data-r="${art}" href="${to}"${out(to)}>${text}</a>` : `<div class="item stair" data-r="${art}">${text}</div>`; };
