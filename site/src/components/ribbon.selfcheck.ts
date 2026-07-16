// Self-check for the ribbon's load-bearing invariant.
//
// The tip-at-screen-centre design rests entirely on `p` being strictly monotonic:
// if it ever goes backwards, the binary search becomes multi-valued and the comet
// jumps. Run with:  npx tsx src/components/ribbon.selfcheck.ts
//
// Also asserts the coil keeps the tip's drift from screen centre bounded — that's
// the promise the whole geometry was chosen to make good on.

import assert from "node:assert/strict";
import { buildSamples, findTip, type Anchor } from "./InfinityRibbon";

const anchors: Anchor[] = [
  { p: -400, x: 500, loop: false },
  { p: 600, x: 500, loop: true },
  { p: 1800, x: 250, loop: false },
  { p: 3000, x: 760, loop: true },
  { p: 4200, x: 260, loop: false },
  { p: 5600, x: 380, loop: true },
  { p: 7000, x: 500, loop: false },
];

const samples = buildSamples(anchors, 1, 240);
assert.ok(samples.length > 500, `expected a dense polyline, got ${samples.length}`);

// 1. p is strictly monotonic — the invariant.
for (let i = 1; i < samples.length; i++) {
  assert.ok(
    samples[i].p > samples[i - 1].p,
    `p not monotonic at ${i}: ${samples[i - 1].p} -> ${samples[i].p}`
  );
}

// 2. Binary search round-trips: looking up a sample's own p returns that sample.
for (let i = 0; i < samples.length; i += 37) {
  assert.equal(findTip(samples, samples[i].p), i, `findTip did not round-trip at ${i}`);
}

// 3. Tip drift from screen centre stays bounded. Drift == geomY - p, and the coil
//    caps it at the lemniscate's half-height (a/(2*sqrt2) == 84.9 for a=240),
//    plus the baked grain. A flat (non-coiled) loop would blow through this.
const bound = 240 / (2 * Math.SQRT2) + 2 /* GRAIN */ + 1;
let worst = 0;
for (const s of samples) worst = Math.max(worst, Math.abs(s.y - s.p));
assert.ok(worst <= bound, `tip drift ${worst.toFixed(1)}px exceeds bound ${bound.toFixed(1)}px`);

// 4. No geometric discontinuities — this is what rules out the flat-∞ model, which
//    jumps ±band/2 at loop entry and exit.
let maxJump = 0;
for (let i = 1; i < samples.length; i++) {
  maxJump = Math.max(maxJump, Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y));
}
assert.ok(maxJump < 40, `geometric jump of ${maxJump.toFixed(1)}px — path is discontinuous`);

console.log(
  `ok — ${samples.length} samples, p monotonic, lookup round-trips, ` +
    `max tip drift ${worst.toFixed(1)}px (bound ${bound.toFixed(1)}), max step ${maxJump.toFixed(1)}px`
);
