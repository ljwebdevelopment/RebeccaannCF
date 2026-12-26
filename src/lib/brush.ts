/**
 * A small brush. It turns a centre line (written as an SVG path of M, L, C, Q)
 * into a filled outline that swells and tapers, like the strokes in the logo.
 */
type Pt = [number, number];

export interface Brush {
  /** Widest point of the stroke. */
  w?: number;
  /** Width at the start and end, as a share of `w`. 0 is a point, 1 is blunt. */
  from?: number;
  to?: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const n = (v: number) => String(Math.round(v * 10) / 10);

/** Flatten a path into evenly spread points. */
function trace(d: string): Pt[] {
  const out: Pt[] = [];
  let p: Pt = [0, 0];
  for (const [, cmd, args] of d.matchAll(/([MLCQ])([^MLCQ]*)/g)) {
    const v = (args!.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (cmd === 'M') {
      p = [v[0]!, v[1]!];
      out.push(p);
      continue;
    }
    const size = cmd === 'L' ? 2 : cmd === 'Q' ? 4 : 6;
    for (let i = 0; i < v.length; i += size) {
      const c: Pt[] = [p];
      for (let k = 0; k < size; k += 2) c.push([v[i + k]!, v[i + k + 1]!]);
      const steps = cmd === 'L' ? 2 : 5;
      for (let s = 1; s <= steps; s++) {
        let q = c;
        while (q.length > 1) {
          q = q.slice(1).map((b, j) => [
            lerp(q[j]![0], b[0], s / steps),
            lerp(q[j]![1], b[1], s / steps),
          ]);
        }
        out.push(q[0]!);
      }
      p = c[c.length - 1]!;
    }
  }
  return out;
}

/** A smooth curve through points, as compact relative segments. */
function through(pts: Pt[]): string {
  const r = (v: number) => Math.round(v * 10) / 10;
  let d = '';
  let x = r(pts[0]![0]);
  let y = r(pts[0]![1]);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const c = pts[i + 1] ?? b;
    const v = [b[0] - (c[0] - a[0]) / 6 - x, b[1] - (c[1] - a[1]) / 6 - y, b[0] - x, b[1] - y].map(r);
    d += (d ? ' ' : 's') + v.join(' ');
    x = r(x + v[2]!);
    y = r(y + v[3]!);
  }
  return d.replace(/ -/g, '-').replace(/\b0\./g, '.');
}

export function stroke(d: string, { w = 4.4, from = 1, to = 0 }: Brush = {}): string {
  const pts = trace(d);
  const len = [0];
  for (let i = 1; i < pts.length; i++) {
    len.push(len[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  }
  const total = len[len.length - 1]!;
  const ease = (t: number) => Math.sin((Math.min(Math.max(t, 0), 1) * Math.PI) / 2);
  const left: Pt[] = [];
  const right: Pt[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(i - 1, 0)]!;
    const b = pts[Math.min(i + 1, pts.length - 1)]!;
    const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = len[i]! / total;
    const half = (w / 2) * lerp(from, 1, ease(t / 0.45)) * lerp(to, 1, ease((1 - t) / 0.55));
    const nx = (-(b[1] - a[1]) / m) * half;
    const ny = ((b[0] - a[0]) / m) * half;
    left.push([p[0] + nx, p[1] + ny]);
    right.unshift([p[0] - nx, p[1] - ny]);
  });
  const cap = (q: Pt, r: number) => (r > 0.3 ? `A${n(r)} ${n(r)} 0 0 0 ${n(q[0])} ${n(q[1])}` : `L${n(q[0])} ${n(q[1])}`);
  return (
    `M${n(left[0]![0])} ${n(left[0]![1])}${through(left)}` +
    cap(right[0]!, (w * to) / 2) +
    through(right) +
    cap(left[0]!, (w * from) / 2) +
    'Z'
  );
}

const PAIR = /(-?\d*\.?\d+)[ ,]+(-?\d*\.?\d+)/g;

/** Move every point of a path. */
export const warp = (d: string, move: (x: number, y: number) => Pt) =>
  d.replace(PAIR, (_, x: string, y: string) => move(Number(x), Number(y)).join(' '));

/** Mirror a path left to right around x = 0. */
export const mirror = (d: string) => warp(d, (x, y) => [-x, y]);
