// Picks where Nyx stands while a section is open: off the buttons, over as little text as possible.

export type Box = { left: number; top: number; right: number; bottom: number };
export type Spot = { x: number; y: number };

const BUTTON_WEIGHT = 100; // covering a button is this much worse than covering the same area of text

const overlap = (a: Box, b: Box): number =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

// spots are centre points, best-liked first: an earlier one wins a tie.
// If even the best one hides more than `most` of her own size, there is no good place and the answer is null: she parks in the corner.
export function pickSpot(spots: Spot[], width: number, height: number, buttons: Box[], text: Box[], most = Infinity): Spot | null {
  let best: Spot | null = null, lowest = Infinity;
  for (const s of spots) {
    const nyx = { left: s.x - width / 2, right: s.x + width / 2, top: s.y - height / 2, bottom: s.y + height / 2 };
    const covered = (boxes: Box[]) => boxes.reduce((sum, b) => sum + overlap(nyx, b), 0);
    const cost = covered(buttons) * BUTTON_WEIGHT + covered(text);
    if (cost < lowest) { best = s; lowest = cost; }
  }
  return lowest > most * width * height ? null : best;
}
