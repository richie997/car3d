import type { BufferGeometry } from "three";
import { REAR_Z } from "@/lib/rear";
import { box, hexBolt, loft, merge, type P2, type P3, pipe, plateXZ, ringX, ringY, ringZ, rod } from "./builders";
import { HANGERS, ribbon } from "./systemGeometry";

/**
 * Réseaux et protections sous la caisse, dans le repère du véhicule.
 * Trajets choisis pour être lisibles et sans contact entre eux : ils ne sont pas certifiés.
 */

const both = (make: (s: number) => BufferGeometry) => merge(make(1), make(-1));

/* ---------- Carburant ---------- */

export const filler = {
  neck: merge(
    pipe([[-2.6, 1.35, -20.7], [-4.2, 1.5, -20.9], [-6.2, 1.9, -20.7], [-6.9, 3.6, -20.9], [-7.7, 5.4, -21.6]], 0.16, 90, 16),
    ringZ(0.21, 0.15, 0.12, [-2.62, 1.35, -20.7]),
  ),
  cap: merge(rod([-7.68, 5.36, -21.58], [-7.84, 5.7, -21.72], 0.27, 0.27, 30), box(0.12, 0.12, 0.36, [-7.86, 5.74, -21.74], 0.03)),
};
export const vent = pipe([[-2.2, 1.75, -21], [-4.2, 1.28, -21.15], [-6.35, 1.85, -21.05], [-7.05, 3.7, -21.15], [-7.6, 5.2, -21.7]], 0.05, 80, 10);
const STRAP: P2[] = [[-18.42, 0.3], [-18.55, 0.13], [-21.3, 0.12], [-21.43, 0.24], [-21.45, 2.28]];
export const straps = merge(
  ...[1.15, -1.15].flatMap((x) => [ribbon(x, STRAP, 0.3, 0.035), hexBolt([x, 2.16, -21.5], [x, 2.16, -21.4], 0.09)]),
  plateXZ([[-2.4, -19], [2.4, -19], [2.4, -21], [-2.4, -21]], [], 0.05, 0.01).translate(0, 0.09, 0),
);

/* ---------- Freins et câbles ---------- */

export const unions = both((s) =>
  merge(
    ...([[s * 3.3, 0.9, -19.1], [s * 3.3, -0.76, -14]] as P3[]).map((p) => merge(ringZ(0.115, 0.05, 0.34, p), hexBolt([p[0], p[1], p[2] - 0.12], [p[0], p[1], p[2] + 0.12], 0.14))),
  ),
);
export const sheaths = {
  tube: both((s) => pipe([[s * 1.8, -0.25, -18.4], [s * 2.8, 0.05, -19.2], [s * 3.7, 0.45, -20.6]], 0.085, 50, 12)),
  guides: both((s) =>
    merge(
      ringZ(0.14, 0.08, 0.12, [s * 1.8, -0.25, -18.4]),
      ringZ(0.14, 0.08, 0.12, [s * 3.7, 0.45, -20.6]),
      box(0.12, 0.5, 0.08, [s * 1.8, 0.02, -18.4], 0.02),
      ringZ(0.13, 0.08, 0.14, [s * 2.8, 0.05, -19.2]),
      box(0.1, 0.8, 0.08, [s * 2.8, 0.5, -19.2], 0.02),
    ),
  ),
};

/* ---------- Écrans thermiques ---------- */

const ARCH: P2[] = [[-0.3, -0.05], [-0.25, 0.09], [-0.12, 0.17], [0.12, 0.17], [0.25, 0.09], [0.3, -0.05]];
const arch = (z: number): P3[] => [...ARCH.map(([x, y]): P3 => [x, y, z]), ...[...ARCH].reverse().map(([x, y]): P3 => [x * 0.93, y - 0.022, z])];
export const shields = merge(
  loft([-4.5, -5.2, -13.4].map(arch), true, 0.3),
  ...Array.from({ length: 9 }, (_, i) => box(0.3, 0.02, 0.06, [0, 0.18, -5.2 - i], 0.008)),
  // Écran du tablier, derrière le catalyseur.
  box(2, 1.6, 0.04, [0, 0, 0], 0.02).rotateX(0.16).translate(-0.4, 1.5, -3.12),
  ...[-0.6, 0, 0.6].map((x) => box(0.06, 1.4, 0.05, [x, 0, 0.03], 0.015).rotateX(0.16).translate(-0.4, 1.5, -3.12)),
  // Écran du réservoir.
  plateXZ([[-0.75, -18.7], [0.75, -18.7], [0.75, -21.2], [-0.75, -21.2]], [], 0.04, 0.008).translate(0, 0.03, 0),
);

/* ---------- Électricité ---------- */

const FRONT: P3[] = [[5.5, 2.5, -0.7], [5, 3.4, -1.2], [4.6, 3.9, -1.6]];
const BACK: P3[] = [[3.35, 0.75, -19.2], [3.2, 1.25, -19.3], [3, 1.85, -19.5]];
const flip = (s: number, points: P3[]) => points.map(([x, y, z]): P3 => [s * x, y, z]);
export const wheelLooms = both((s) => merge(pipe(flip(s, FRONT), 0.06, 40, 10), pipe(flip(s, BACK), 0.06, 40, 10)));
export const wheelPlugs = both((s) =>
  merge(...[FRONT[0], BACK[0]].map(([x, y, z]) => merge(box(0.24, 0.3, 0.24, [s * x, y, z], 0.04), box(0.1, 0.12, 0.3, [s * (x + 0.02), y + 0.05, z], 0.02)))),
);
const GAUGE: P3[] = [[-0.8, 1.98, -19.8], [-0.5, 2.12, -19.7], [0, 2.2, -19.6], [0, 2.7, -19.6]];
export const gaugeLoom = pipe(GAUGE, 0.055, 40, 10);
const grommet = (at: P3) => merge(ringY(0.2, 0.06, at[1] - 0.05, at[1] + 0.05, 24), ringY(0.13, 0.06, at[1] - 0.14, at[1] + 0.14, 24)).translate(at[0], 0, at[2]);
export const grommets = merge(
  grommet([0, 2.36, -19.6]),
  both((s) => merge(ringZ(0.2, 0.06, 0.12, [s * 4.6, 3.9, -1.6]), ringZ(0.13, 0.06, 0.3, [s * 4.6, 3.9, -1.6]), grommet([s * 3, 1.85, -19.5]), ringX(0.1, 0.055, s * 5 - 0.05, s * 5 + 0.05, 20).translate(0, 3.4, -1.2))),
);

/* ---------- Protections ---------- */

const slot = (x: number, z: number): P2[] => [[x - 0.5, z - 0.08], [x + 0.5, z - 0.08], [x + 0.5, z + 0.08], [x - 0.5, z + 0.08]];
export const undertray = merge(
  plateXZ([[-3.1, 1.2], [3.1, 1.2], [3.3, 2.4], [3, 5.6], [-3, 5.6], [-3.3, 2.4]], [2.2, 3, 3.8].flatMap((z) => [slot(-1.6, z), slot(0.2, z), slot(2, z)]), 0.06, 0.015).translate(0, -0.84, 0),
  ...([[-2.9, 1.4], [2.9, 1.4], [-2.8, 5.4], [2.8, 5.4], [0, 5.4]] as P2[]).map(([x, z]) => hexBolt([x, -0.92, z], [x, -0.84, z], 0.1)),
  ...[-1, 1].map((x) => box(0.1, 0.05, 1.2, [x, -0.79, 4.8], 0.015)),
);
const channel = (x: number, y: number) =>
  merge(box(0.66, 0.045, 4, [x, y, -8.6], 0.015), ...[-0.31, 0.31].map((d) => box(0.04, 0.3, 4, [x + d, y + 0.13, -8.6], 0.012)), ...[-6.9, -10.3].map((z) => hexBolt([x, y - 0.06, z], [x, y, z], 0.07)));
export const lineCovers = merge(channel(-2.17, -1.04), channel(3.2, -1));
/** Coquille épaisse autour d'une roue, entre deux angles comptés depuis l'avant. */
const liner = (s: number, r: number, z: number, x0: number, x1: number, from: number, to: number) =>
  loft(
    Array.from({ length: 19 }, (_, i): P3[] => {
      const a = from + ((to - from) * i) / 18;
      const at = (x: number, q: number): P3 => [s * x, q * Math.sin(a), z + q * Math.cos(a)];
      return [at(x0, r), at(x1, r), at(x1, r + 0.05), at(x0, r + 0.05)];
    }),
    true,
  );
export const mudguards = both((s) =>
  merge(
    liner(s, 3.15, 0, 4.9, 7.6, 0.1, Math.PI * 0.37),
    liner(s, 3.15, 0, 4.9, 7.6, Math.PI * 0.63, Math.PI * 0.98),
    liner(s, 3.55, REAR_Z, 6, 7.6, 0.25, Math.PI - 0.1),
  ),
);
const clip = (x: number, y: number, z: number, w: number) => merge(box(w, 0.14, 0.18, [x, y, z], 0.03), box(0.1, Math.max(0.06, -0.62 - y), 0.1, [x, (y - 0.62) / 2, z], 0.02));
export const clips = merge(
  ...[-7.4, -9.6, -13.2, -15.4].map((z) => clip(-2.17, -0.82, z, 0.44)),
  both((s) => merge(...[-7.4, -9.8, -13, -15.4].map((z) => clip(s * 3.3, -0.76, z, 0.2)))),
  ...[-6.4, -9.4, -12.4].map((z) => ringZ(0.18, 0.14, 0.06, [0, -0.27, z])),
);
export const brackets = merge(
  ...HANGERS.map(([x, , z], i) => {
    const top = i < 2 ? 0.66 : 2.24;
    return merge(box(0.42, 0.06, 0.34, [x, top, z], 0.015), box(0.06, 0.3, 0.3, [x, top - 0.16, z], 0.015));
  }),
  ...[1.15, -1.15].flatMap((x) => [box(0.44, 0.07, 0.34, [x, 0.36, -18.36], 0.015), box(0.44, 0.3, 0.06, [x, 2.2, -21.53], 0.015)]),
  both((s) => merge(box(0.3, 0.05, 0.3, [s * 1.8, 0.28, -18.4], 0.012), box(0.3, 0.05, 0.3, [s * 2.8, 0.92, -19.2], 0.012))),
);
