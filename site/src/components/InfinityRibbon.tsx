import { useEffect, useRef } from "react";

// One continuous energy ribbon threading the page, coiling into ∞ loops.
//
// Three constraints drive every decision here:
//
//  1. It must not lag. The page scrolls on the compositor; anything that needs a
//     main-thread repaint per frame trails it. So: a fixed, viewport-sized canvas
//     (paint area ~1 viewport, not ~8000px of document), no SVG filters, no blend
//     modes, and NO spring/easing on the scroll value — smoothing IS lag.
//  2. The comet tip sits at the vertical centre of the screen. Each sample carries
//     a monotonic progress `p` decoupled from its geometry, so progress can track
//     scroll while the shape is free to loop. Tip = binary search for p == centre.
//  3. Loops keep a fixed pixel size, so they can never be squashed by viewport
//     aspect the way a stretched `viewBox` squashed the old SVG.
//
// Geometry note: a loop is a COIL, not a flat ∞ (`geomY = p + lem.y`). A flat loop
// centred on its progress band is discontinuous — it jumps ±band/2 at entry/exit.
// Coiling makes it continuous and pins the tip's drift from centre at ±LOOP_A*0.354
// regardless of band. See LOOP_BAND below.

// ── tuning knobs ────────────────────────────────────────────────────────────
const DESIGN_W = 1000; // x design space; scaled uniformly, so loops never squash
const LOOP_A = 240; // lemniscate half-width in px (clamped to viewport below)
const LOOP_BAND = 150; // px of scroll a loop is traversed over. Bigger = slower,
// lazier coil; smaller = faster whip. Does NOT affect tip drift.
const STEP = 7; // sample spacing in px along p. Lower = smoother, more samples.
const BAND_W = 13; // ribbon half-width at face-on, px
const TWIST_PERIOD = 620; // px of arc length per full twist revolution
const GRAIN = 1.5; // baked normal jitter amplitude, px (replaces feTurbulence)
const COMET_R = 26;
const GLOW = 1.7; // overall luminance. The hero sky is bright, so the ribbon needs to
// out-shout it; raise to push further, lower if it blows out to a flat white smear.
// Every alpha clamps at 1, so past ~2.5 the twist stops reading.
const TAIL_FLOOR = 0.18; // opacity of the far tail. 0 = fades to nothing behind the comet.

const lum = (v: number) => Math.min(1, v * GLOW);

const PALETTE: Array<[number, [number, number, number]]> = [
  [0, [217, 245, 255]],
  [0.3, [139, 215, 232]],
  [0.65, [141, 158, 255]],
  [1, [242, 189, 115]],
];

type Sample = { x: number; y: number; p: number; nx: number; ny: number; tw: number };

function paletteAt(t: number): [number, number, number] {
  const u = t < 0 ? 0 : t > 1 ? 1 : t;
  for (let i = 1; i < PALETTE.length; i++) {
    const [t1, c1] = PALETTE[i];
    if (u <= t1) {
      const [t0, c0] = PALETTE[i - 1];
      const k = t1 === t0 ? 0 : (u - t0) / (t1 - t0);
      return [c0[0] + (c1[0] - c0[0]) * k, c0[1] + (c1[1] - c0[1]) * k, c0[2] + (c1[2] - c0[2]) * k];
    }
  }
  return PALETTE[PALETTE.length - 1][1];
}

// Deterministic value noise — baked once, so grain costs nothing per frame.
// Interpolated between lattice points on purpose: sampling the raw hash per vertex
// gives uncorrelated neighbours, which reads as a ragged zigzag edge rather than a
// coherent waver in the band.
function hash(i: number): number {
  const s = Math.sin(i * 12.9898) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
}

function noise(x: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const s = f * f * (3 - 2 * f); // smoothstep
  return hash(i) * (1 - s) + hash(i + 1) * s;
}

// Lemniscate of Bernoulli, parameterised to start and end at the origin crossing
// so it splices into the spine without a discontinuity.
function lemniscate(a: number, u: number): { x: number; y: number } {
  const t = Math.PI / 2 + u * 2 * Math.PI;
  const s = Math.sin(t);
  const c = Math.cos(t);
  const d = 1 + s * s;
  return { x: (a * c) / d, y: (a * s * c) / d };
}

// Catmull-Rom through the spine's x-vs-p control points. p is the independent
// variable, so x = f(p) and p stays monotonic for free.
function spineX(anchors: Anchor[], p: number): number {
  if (anchors.length === 0) return DESIGN_W / 2;
  if (p <= anchors[0].p) return anchors[0].x;
  const last = anchors[anchors.length - 1];
  if (p >= last.p) return last.x;
  let i = 0;
  while (i < anchors.length - 1 && anchors[i + 1].p < p) i++;
  const a0 = anchors[i - 1] ?? anchors[i];
  const a1 = anchors[i];
  const a2 = anchors[i + 1];
  const a3 = anchors[i + 2] ?? a2;
  const span = a2.p - a1.p;
  const t = span <= 0 ? 0 : (p - a1.p) / span;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * a1.x +
      (-a0.x + a2.x) * t +
      (2 * a0.x - 5 * a1.x + 4 * a2.x - a3.x) * t2 +
      (-a0.x + 3 * a1.x - 3 * a2.x + a3.x) * t3)
  );
}

export type Anchor = { p: number; x: number; loop: boolean };

/**
 * Sample the ribbon into a polyline. Every sample carries geometry (x, y), a
 * strictly-monotonic progress `p`, a unit normal, and a twist phase.
 *
 * Exported for the self-check in ribbon.selfcheck.ts — the monotonicity of `p` is
 * the invariant the whole tip-centring design rests on.
 */
export function buildSamples(anchors: Anchor[], scale: number, loopA: number): Sample[] {
  if (anchors.length < 2) return [];
  const out: Sample[] = [];
  const pStart = anchors[0].p;
  const pEnd = anchors[anchors.length - 1].p;
  const loops = anchors.filter((a) => a.loop).sort((a, b) => a.p - b.p);

  let p = pStart;
  let li = 0;
  let arc = 0;
  let guard = 0;

  const push = (x: number, y: number, pp: number) => {
    const prev = out[out.length - 1];
    // The one guard that keeps `p` strictly monotonic. Both the spine and the loop
    // emit a point at the loop's entry p (they are the same point geometrically),
    // so without this the search becomes multi-valued and the comet jumps.
    if (prev && pp <= prev.p) return;
    if (prev) arc += Math.hypot(x - prev.x, y - prev.y);
    out.push({ x, y, p: pp, nx: 0, ny: 0, tw: (arc / TWIST_PERIOD) * Math.PI * 2 });
  };

  while (p <= pEnd && guard++ < 200000) {
    const loop = loops[li];
    if (loop && p >= loop.p) {
      // Coil. `p` advances across LOOP_BAND while the geometry traces the ∞, so
      // entry and exit splice cleanly onto the spine and drift stays bounded.
      const cx = spineX(anchors, loop.p) * scale;
      const steps = Math.max(64, Math.ceil((loopA * 6) / STEP));
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const l = lemniscate(loopA, u);
        push(cx + l.x, loop.p + u * LOOP_BAND + l.y, loop.p + u * LOOP_BAND);
      }
      p = loop.p + LOOP_BAND + STEP;
      li++;
      continue;
    }
    const stop = loop ? Math.min(loop.p, pEnd) : pEnd;
    for (; p <= stop && guard++ < 200000; p += STEP) push(spineX(anchors, p) * scale, p, p);
    if (!loop) break;
  }

  // Normals + baked grain. Jitter rides along the normal so it reads as a physical
  // waver in the band rather than noise smeared across the screen.
  for (let i = 0; i < out.length; i++) {
    const a = out[Math.max(0, i - 1)];
    const b = out[Math.min(out.length - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    out[i].nx = -dy / len;
    out[i].ny = dx / len;
    const g = (noise(i * 0.06) + noise(i * 0.19) * 0.4) * GRAIN;
    out[i].x += out[i].nx * g;
    out[i].y += out[i].ny * g;
  }
  return out;
}

/** Largest index whose p <= target. Monotonic p makes this single-valued. */
export function findTip(s: Sample[], target: number): number {
  let lo = 0;
  let hi = s.length - 1;
  if (s.length === 0 || target <= s[0].p) return 0;
  if (target >= s[hi].p) return hi;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (s[mid].p <= target) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

// Which sections get a loop, in document order. Sections not present are skipped.
const SECTIONS: Array<{ id: string; x: number; loop: boolean }> = [
  { id: "home", x: 500, loop: true },
  { id: "about", x: 250, loop: false },
  { id: "work", x: 760, loop: true },
  { id: "journal", x: 260, loop: false },
  { id: "experience", x: 720, loop: false },
  { id: "contact", x: 380, loop: true },
];

export function InfinityRibbon({ reduceMotion = false }: { reduceMotion?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let samples: Sample[] = [];
    let raf = 0;
    let vw = 0;
    let vh = 0;

    const measure = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Uniform scale — the whole reason loops stop being squashed.
      const scale = vw / DESIGN_W;
      const loopA = Math.min(LOOP_A, vw * 0.3);

      const anchors: Anchor[] = [];
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        anchors.push({ p: r.top + window.scrollY + r.height / 2, x: s.x, loop: s.loop });
      }
      // Extend past the ends so the ribbon enters from off-screen and runs out the
      // bottom rather than stopping dead at the first/last section centre.
      if (anchors.length >= 2) {
        anchors.unshift({ p: -vh * 0.5, x: 500, loop: false });
        anchors.push({ p: document.documentElement.scrollHeight + vh * 0.4, x: 500, loop: false });
      }
      samples = buildSamples(anchors, scale, loopA);
    };

    const draw = () => {
      ctx.clearRect(0, 0, vw, vh);
      if (samples.length < 2) return;
      // Reduced motion: no progressive reveal and no comet — the ribbon is simply
      // all there. It still redraws on scroll, because the canvas is fixed and that
      // is what keeps it anchored to the document; that is not motion, it is content.
      const tip = reduceMotion
        ? findTip(samples, window.scrollY + vh + LOOP_A * 2) // stop at the viewport, not the document end
        : findTip(samples, window.scrollY + vh / 2);

      const scrollY = window.scrollY;
      const pMax = samples[samples.length - 1].p || 1;

      // Start of the visible slice. This is the whole perf story: we only ever touch
      // ~1 viewport of geometry, never the whole document.
      //
      // Search on `p`, not `y` — `y` doubles back inside a coil, so a walk-back on it
      // terminates early at a lobe and truncates the tail. `p` is monotonic, which is
      // exactly what it exists for, so the same binary search works and is O(log n).
      const from = findTip(samples, scrollY - LOOP_A * 2);

      ctx.globalCompositeOperation = "lighter";

      for (let i = from; i < tip; i++) {
        const a = samples[i];
        const b = samples[i + 1];
        const ay = a.y - scrollY;
        const by = b.y - scrollY;

        // Twist: face-on the band is wide and bright; edge-on it collapses to a
        // filament and dims. |cos| gives the face flipping twice per revolution.
        const fa = Math.abs(Math.cos(a.tw));
        const fb = Math.abs(Math.cos(b.tw));
        const wa = BAND_W * (0.12 + 0.88 * fa);
        const wb = BAND_W * (0.12 + 0.88 * fb);

        const [r, g, bl] = paletteAt(a.p / pMax);
        // Fade the tail out behind the comet so the ribbon reads as trailing energy.
        // With reduced motion there is no comet to trail, so it stays even.
        const age = (i - from) / Math.max(1, tip - from);
        const alpha = reduceMotion ? 0.5 : TAIL_FLOOR + (0.72 - TAIL_FLOOR) * age;
        // Specular: brightest where the face turns toward the light.
        const spec = Math.pow(fa, 6);

        ctx.beginPath();
        ctx.moveTo(a.x + a.nx * wa, ay + a.ny * wa);
        ctx.lineTo(b.x + b.nx * wb, by + b.ny * wb);
        ctx.lineTo(b.x - b.nx * wb, by - b.ny * wb);
        ctx.lineTo(a.x - a.nx * wa, ay - a.ny * wa);
        ctx.closePath();
        ctx.fillStyle = `rgba(${r | 0},${g | 0},${bl | 0},${lum(alpha * (0.35 + 0.4 * fa))})`;
        ctx.fill();

        // Hot core running down the middle of the band.
        ctx.beginPath();
        ctx.moveTo(a.x, ay);
        ctx.lineTo(b.x, by);
        ctx.strokeStyle = `rgba(255,255,255,${lum(alpha * (0.15 + 0.85 * spec))})`;
        ctx.lineWidth = 1.7;
        ctx.stroke();
      }

      if (!reduceMotion) {
        const t = samples[tip];
        const ty = t.y - scrollY;
        const grad = ctx.createRadialGradient(t.x, ty, 0, t.x, ty, COMET_R);
        grad.addColorStop(0, `rgba(255,255,255,${lum(0.85)})`);
        grad.addColorStop(0.35, `rgba(190,230,255,${lum(0.28)})`);
        grad.addColorStop(1, "rgba(190,230,255,0)");
        ctx.beginPath();
        ctx.arc(t.x, ty, COMET_R, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(t.x, ty, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.fill();
      }

      ctx.globalCompositeOperation = "source-over";
    };

    // rAF-coalesced. No spring: the scroll value is used raw so the ribbon lands on
    // the same frame as the content.
    let queued = false;
    const onScroll = () => {
      if (queued) return;
      queued = true;
      raf = requestAnimationFrame(() => {
        queued = false;
        draw();
      });
    };

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        measure();
        draw();
      }, 120);
    };

    measure();
    draw();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    // Content reflow (fonts loading, video sizing) moves the anchors.
    const ro = new ResizeObserver(onResize);
    ro.observe(document.body);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
    };
  }, [reduceMotion]);

  return <canvas ref={canvasRef} className="ribbon-canvas" aria-hidden="true" />;
}
