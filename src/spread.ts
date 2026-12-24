// Nudges overlapping project bubbles apart, so every name on the graph can be read and clicked.
// Bubbles that already have room stay exactly where the layout put them.

export type Bubble = { x: number; y: number; w: number; h: number; fixed?: boolean }; // x and y are the centre

const clamp = (v: number, low: number, high: number): number => Math.max(low, Math.min(high, v));

export function spread(bubbles: Bubble[], width: number, height: number, gap = 8): Bubble[] {
  const out = bubbles.map((b) => ({ ...b }));
  for (let round = 0; round < 80; round++) {
    let touching = false;
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const a = out[i], b = out[j];
      const dx = (a.w + b.w) / 2 + gap - Math.abs(a.x - b.x);
      const dy = (a.h + b.h) / 2 + gap - Math.abs(a.y - b.y);
      if (dx <= 0 || dy <= 0 || (a.fixed && b.fixed)) continue;
      touching = true;
      // the shorter way out, shared between the two unless one of them has to stay put
      const axis = dx < dy ? 'x' : 'y', push = Math.min(dx, dy) * (a[axis] <= b[axis] ? 1 : -1);
      if (!a.fixed) a[axis] -= b.fixed ? push : push / 2;
      if (!b.fixed) b[axis] += a.fixed ? push : push / 2;
    }
    if (!touching) break;
    for (const b of out) if (!b.fixed) {
      b.x = clamp(b.x, b.w / 2, width - b.w / 2);
      b.y = clamp(b.y, b.h / 2, height - b.h / 2);
    }
  }
  return out;
}
