// The words on the home page and Nyx move in steps of 1/60 second. This says how many steps are due,
// so they go at the same speed on every screen: 60 Hz, 120 Hz, or an old laptop that only manages 10 pictures a second.
export function pace(most = 12): (now: number) => number {
  let last = 0, owed = 0;
  return (now) => {
    const ms = now - last;
    last = now;
    if (ms > 14 && ms < 20) { owed = 0; return 1; } // an ordinary screen: one step per picture, small hiccups don't matter
    owed = Math.min(most, owed + Math.max(0, ms) * 0.06);
    const steps = Math.floor(owed + 1e-6);
    owed -= steps;
    return steps;
  };
}
