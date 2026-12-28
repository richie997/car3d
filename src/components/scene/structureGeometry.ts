import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import { REAR_Z, RPT } from "@/lib/rear";
import { MOUNTS, RAIL } from "@/lib/structure";
import { box, loft, merge, type P2, type P3, plateXZ, ringX, ringY, ringZ, rod } from "./builders";

/**
 * Caisse autoporteuse simplifiée : silhouette et tôlerie dessinées à l'œil, sans cote constructeur.
 * Les éléments pairs sont décrits à gauche puis affichés en miroir.
 */

/** Ligne supérieure de la caisse, de l'avant vers l'arrière, en [z, y]. */
const TOP: P2[] = [
  [7.1, -1.1], [7.4, 0], [7.35, 1.5], [6.9, 2.9], [5.8, 4.3], [3.2, 5.4], [0.4, 6.05], [-2.2, 6.5],
  [-5.2, 8.7], [-8.2, 10.6], [-11, 11.2], [-15, 11.35], [-20, 11.05], [-24.2, 10.3],
  [-26.8, 8.3], [-28.7, 6.2], [-29.8, 5.2], [-30.2, 3.2], [-30.4, 1], [-30.2, -1],
];
export const GLASS_FRONT: P2 = [-2.5, -8];
export const GLASS_REAR: P2 = [-24.8, -28.4];
const SILL = -1.15;
const ARCH = 3.4;

export const smooth = (v: number) => {
  const t = Math.min(1, Math.max(0, v));
  return t * t * (3 - 2 * t);
};

export function topAt(z: number) {
  for (let i = 1; i < TOP.length; i++) {
    const [z0, y0] = TOP[i - 1];
    const [z1, y1] = TOP[i];
    if (z <= z0 && z >= z1 && z0 !== z1) return y0 + ((y1 - y0) * (z - z0)) / (z1 - z0);
  }
  return z > 0 ? 1.5 : 1;
}

export function bottomAt(z: number) {
  for (const c of [0, REAR_Z]) {
    const d = Math.abs(z - c);
    if (d < ARCH) return Math.max(SILL, Math.sqrt(ARCH * ARCH - d * d));
  }
  return SILL;
}

/** Demi-largeur : galbe des flancs, rentré du vitrage, pincement aux extrémités. */
export function halfWidth(y: number, z: number) {
  const side = 8.15 - 0.25 * smooth((1.5 - y) / 3) - 2.1 * smooth((y - 5.4) / 6.2);
  const ends = 1 - 0.17 * smooth((z - 2.6) / 5) - 0.12 * smooth((-24 - z) / 7);
  return side * ends;
}

export function grid(cols: number, rows: number, at: (u: number, v: number) => P3) {
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) pos.push(...at(i / cols, j / rows));
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const a = i * (rows + 1) + j;
      const b = a + rows + 1;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Peau supérieure entre deux abscisses, avec un léger bombé. */
export function skin(from: number, to: number) {
  return grid(60, 14, (u, v) => {
    const z = from + (to - from) * u;
    const y = topAt(z);
    const k = v * 2 - 1;
    return [k * halfWidth(y, z), y + 0.28 * (1 - k * k), z + (z > 5 ? 0.35 * (1 - k * k) : 0)];
  });
}

const beam = (a: P3, b: P3, w: number, h: number) => {
  const from = new Vector3(...a);
  const to = new Vector3(...b);
  const pitch = Math.atan2(to.y - from.y, Math.abs(to.z - from.z));
  const yaw = Math.atan2(to.x - from.x, from.z - to.z);
  return box(w, h, from.distanceTo(to) + 0.1, [0, 0, 0], 0.06)
    .rotateX(pitch)
    .rotateY(-yaw)
    .translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
};

/** Portion de passage de roue ; l'ouverture centrale laisse passer la jambe de force. */
const wheelhouse = (from: number, to: number, r = 3.32, z = 0, inner = 4.62) =>
  grid(16, 4, (u, v) => {
    const t = from + (to - from) * u;
    return [inner + v * (7.72 - inner), r * Math.sin(t), z + r * Math.cos(t)];
  });

/** Profil creux qui suit une ligne dans un plan longitudinal. */
function strap(points: P3[], w: number, h: number) {
  const p = points.map((q) => new Vector3(...q));
  return loft(
    p.map((c, i): P3[] => {
      const t = p[Math.min(p.length - 1, i + 1)].clone().sub(p[Math.max(0, i - 1)]);
      const l = Math.hypot(t.y, t.z) || 1;
      const [ny, nz] = [(t.z / l) * (h / 2), (-t.y / l) * (h / 2)];
      return [
        [c.x - w / 2, c.y - ny, c.z - nz], [c.x + w / 2, c.y - ny, c.z - nz], [c.x + w / 2, c.y + ny, c.z + nz], [c.x - w / 2, c.y + ny, c.z + nz],
      ];
    }),
    true,
    0.5,
  );
}
const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/* ---------- Planchers et tunnel ---------- */

const FLOOR_START = -4;
const FLOOR_END = -17.4;
/** Le plancher remonte sous la banquette pour laisser la place à l'essieu arrière. */
const TRUNK_START = -20.2;
const TRUNK_Y = 2.36;
const TUNNEL: P2[] = [[-1.7, -0.6], [-1.25, 0.75], [1.25, 0.75], [1.7, -0.6]];
const PROFILE: P2[] = [[-7.5, -0.35], [-6.9, -0.6], ...TUNNEL, [6.9, -0.6], [7.5, -0.35]];
const sheet = (profile: P2[], from: number, to: number) =>
  grid(1, profile.length - 1, (u, v) => {
    const [x, y] = profile[Math.round(v * (profile.length - 1))];
    return [x, y, from + u * (to - from)];
  });

const centre = {
  floor: merge(
    sheet(PROFILE.slice(0, 3), FLOOR_START, FLOOR_END),
    sheet(PROFILE.slice(5), FLOOR_START, FLOOR_END),
    // Nervures de rigidité, dessinées à titre d'exemple.
    ...[1, -1].flatMap((s) =>
      [2.7, 5.5].flatMap((x) => [[-6.2, -10.6], [-12.5, -16]].map(([a, b]) => box(0.34, 0.1, a - b, [s * x, -0.58, (a + b) / 2], 0.045))),
    ),
  ),
  tunnel: sheet(TUNNEL, FLOOR_START, FLOOR_END),
  rearFloor: merge(
    grid(12, PROFILE.length - 1, (u, v) => {
      const [x, y] = PROFILE[Math.round(v * (PROFILE.length - 1))];
      return [x * (1 - 0.14 * u), y + (TRUNK_Y - y) * smooth(u), FLOOR_END + u * (TRUNK_START - FLOOR_END)];
    }),
    plateXZ([[-4.7, TRUNK_START], [4.7, TRUNK_START], [4.7, -29.3], [-4.7, -29.3]], [], 0.1, 0.02).translate(0, TRUNK_Y, 0),
    ...[-2.6, 0, 2.6].map((x) => box(0.4, 0.1, 5.6, [x, TRUNK_Y + 0.08, -25.4], 0.045)),
  ),
  frontCross: merge(
    box(9.6, 0.9, 0.5, [0, 1.75, 6.5], 0.1),
    box(8.2, 0.45, 0.5, [0, -0.45, 6], 0.08),
    box(9.8, 0.4, 0.45, [0, 4, 5.4], 0.06),
    ...[1, -1].map((s) => rod([s * 3.95, 1.3, 6.1], [s * 3.95, -0.4, 6], 0.2)),
    ringX(0.3, 0.12, -0.2, 0.2).translate(3.95, 1.75, 6.95),
  ),
  midCross: merge(box(14.4, 0.5, 0.7, [0, -0.7, -11.5], 0.06), box(14.4, 0.5, 0.6, [0, -0.7, -17], 0.06)),
  rearCross: merge(box(7.8, 0.4, 0.6, [0, 2.02, -28.8], 0.06), box(7.8, 0.35, 0.5, [0, 2.05, -21.9], 0.06)),
  bulkhead: merge(
    grid(1, 1, (u, v) => [-6.6 + u * 13.2, 0.7 + v * 5.4, -3.6 + v * 0.9]),
    grid(1, 1, (u, v) => [-6.6 + u * 13.2, 0.7 - v * 1.3, -3.6 - v * 0.5]),
    // Passage de l'arbre de direction, puis traverse de baie.
    ringZ(0.62, 0.36, 0.3, [2.05, 1.9, -3.5]),
    box(13, 0.35, 0.5, [0, 6.1, -2.75], 0.06),
  ),
};

/* ---------- Superstructure ---------- */

const onSide = (z: number, y: number, inset = 0.22): P3 => [halfWidth(y, z) - inset, y, z];
/** Montants, brancards et panneau arrière d'un côté : les ouvertures de portes restent libres. */
const side = merge(
  strap(steps(-2.6, -8.2, 8).map((z) => onSide(z, topAt(z) - 0.15)), 0.36, 0.4),
  strap(steps(-8.2, -24.4, 18).map((z) => onSide(z, topAt(z) - 0.2)), 0.42, 0.42),
  strap(steps(-24.4, -28.8, 8).map((z) => onSide(z, topAt(z) - 0.2)), 0.42, 0.5),
  strap(steps(-0.6, 6.4, 8).map((y) => onSide(-3.95, y)), 0.36, 0.95),
  strap(steps(-0.4, 10.95, 12).map((y) => onSide(-14.35, y)), 0.34, 0.75),
  grid(18, 14, (u, v) => {
    const from = -21.4 - 1.2 * smooth(v * 1.6);
    const z = from + (-30.2 - from) * u;
    const lo = bottomAt(z);
    const y = lo + (Math.max(topAt(z) - 0.2, lo) - lo) * v;
    return [halfWidth(y, z) - 0.12, y, z];
  }),
  // Fermeture entre le bas de caisse et l'ouverture de porte arrière.
  strap([onSide(-20.6, -0.5), onSide(-21.3, 1.2), onSide(-22.4, 3.4), onSide(-22.7, 6), onSide(-22.8, 10.3)], 0.34, 0.6),
);
const roof = merge(
  skin(GLASS_FRONT[1], GLASS_REAR[0]),
  ...[-8.3, -14.35, -24.5].map((z) => box(2 * halfWidth(topAt(z), z) - 0.6, 0.22, 0.6, [0, topAt(z) - 0.05, z], 0.06)),
  // Jupe arrière, sous l'ouverture du hayon.
  grid(12, 6, (u, v) => {
    const y = -0.9 + v * 5.4;
    return [(u * 2 - 1) * (halfWidth(y, -30.2) - 0.15), y, -30.2];
  }),
);

/* ---------- Éléments pairs, côté gauche ---------- */

const DAMPER = RPT.damperTop;
const spot = (x: number, y: number, z: number, up: P3 = [0, 0.05, 0]) =>
  rod([x - up[0], y - up[1], z - up[2]], [x + up[0], y + up[1], z + up[2]], 0.085, 0.085, 10);

const half = {
  frontRail: merge(
    beam([3.95, 1.75, 6.3], [3.95, 1.75, -2.6], 0.8, 1.05),
    beam(RAIL.front, RAIL.low, 0.8, 0.85),
    beam([3.95, -0.78, -5.2], [3.95, -0.78, -17.1], 0.75, 0.4),
  ),
  /** Le longeron arrière passe au-dessus de l'essieu. */
  rearRail: merge(beam([3.95, -0.74, -16.9], RAIL.rearHigh, 0.7, 0.5), beam([4.2, 2.01, -19.5], [4.2, 2.01, -29.4], 0.72, 0.6)),
  sill: beam([RAIL.sill, RAIL.sillY, -3.7], [RAIL.sill, RAIL.sillY, -20.6], 0.8, 1.15),
  frontHouse: merge(
    box(1.6, 0.12, 2, [4.75, 4.42, -0.3], 0.03),
    box(0.1, 2.3, 4.6, [4.4, 3.35, -0.3], 0.03),
    wheelhouse(0.12, Math.PI * 0.37),
    wheelhouse(Math.PI * 0.63, Math.PI * 0.97),
  ),
  rearHouse: merge(box(0.1, 2.6, 4.4, [4.72, 3.5, REAR_Z - 0.6], 0.03), wheelhouse(0.3, Math.PI - 0.12, 3.72, REAR_Z, 5.95)),
  damperMount: merge(
    box(0.07, 1.4, 1.5, [4.64, DAMPER.y + 0.05, REAR_Z + DAMPER.z], 0.02),
    ...[-0.5, 0, 0.5].map((dz) => box(0.12, 1.2, 0.09, [4.56, DAMPER.y + 0.05, REAR_Z + DAMPER.z + dz], 0.02)),
  ),
  /** Bossages soudés sous le longeron, au droit des fixations de berceau. */
  cradleMount: merge(
    ...MOUNTS.filter((m) => m.id === 15).flatMap((m) => {
      const [x, , z] = m.at;
      return [
        ringY(0.36, 0.12, 1.04, 1.26, 28).translate(x, 0, z),
        box(1.05, 0.08, 1, [x, 1.22, z], 0.02),
        ...[-0.46, 0.46].map((dx) => box(0.07, 0.75, 0.8, [x + dx, 1.56, z], 0.02)),
      ];
    }),
  ),
  axleMount: merge(
    box(1.5, 0.5, 1.8, [4.75, 1.98, REAR_Z + RPT.pivot.z], 0.04),
    ...[-0.6, 0.6].map((dz) => box(1.6, 0.62, 0.08, [4.75, 1.98, REAR_Z + RPT.pivot.z + dz], 0.02)),
  ),
  springMount: merge(
    box(1.5, 0.1, 1.5, [4.25, 1.75, REAR_Z + RPT.seatTop.z], 0.03),
    ringY(0.78, 0.7, 1.62, 1.75, 40).translate(4.2, 0, REAR_Z + RPT.seatTop.z),
  ),
  reinforcement: merge(
    // Renfort d'aile, entre la baie et l'avant du passage de roue.
    beam([6.35, 4.35, 5.2], [6.35, 5, -3.2], 0.35, 0.5),
    box(0.9, 0.1, 1.5, [5.95, 4.55, -0.3], 0.03),
    // Caissons qui raccordent les longerons aux bas de caisse.
    box(3, 0.42, 1.5, [5.7, -0.72, -5], 0.05),
    loft(
      [
        [[7.1, -1.05, -18.3], [7.1, -1.05, -20.2], [7.1, -0.1, -20.2], [7.1, -0.1, -18.3]],
        [[4.5, 0.55, -18.6], [4.5, 1.5, -19.9], [4.5, 2.1, -19.9], [4.5, 1.15, -18.6]],
      ],
      true,
      0.5,
    ),
    // Points de soudure figurés sur les principales zones d'assemblage.
    ...steps(-6.4, -16.2, 13).flatMap((z) => [spot(6.98, -0.57, z), spot(1.82, -0.6, z), spot(4.5, -0.6, z)]),
    ...steps(-20.8, -28.6, 10).map((z) => spot(4.62, 2.36, z, [0, 0.08, 0])),
    ...steps(-2.2, 1.6, 6).map((z) => spot(4.4, 2.42, z, [0.09, 0, 0])),
    ...steps(1.2, 5.6, 6).map((y) => spot(6.3, y, -3.5 + ((y - 0.7) / 5.4) * 0.9, [0, 0, 0.06])),
  ),
  side,
};

export const hullGeometry = { centre, half, roof };
