import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CurvePath,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  LineCurve3,
  Path,
  QuadraticBezierCurve3,
  Quaternion,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type P2 = [number, number];
export type P3 = [number, number, number];

/** Retourne les faces si le volume signé est négatif, pour que l'extérieur soit toujours devant. */
function orient(geo: BufferGeometry) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position as BufferAttribute;
  const a = new Vector3();
  const b = new Vector3();
  const c = new Vector3();
  let volume = 0;
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1);
    c.fromBufferAttribute(p, i + 2);
    volume += a.dot(b.cross(c));
  }
  if (volume < 0) {
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i + 1);
      b.fromBufferAttribute(p, i + 2);
      p.setXYZ(i + 1, b.x, b.y, b.z);
      p.setXYZ(i + 2, a.x, a.y, a.z);
    }
  }
  return g;
}

function finish(geo: BufferGeometry, crease = 0.55) {
  const g = orient(geo);
  g.deleteAttribute("uv");
  return toCreasedNormals(g, crease);
}

export function merge(...parts: BufferGeometry[]) {
  const flat = parts.map((g) => {
    const n = g.index ? g.toNonIndexed() : g;
    for (const name of Object.keys(n.attributes)) {
      if (name !== "position" && name !== "normal") n.deleteAttribute(name);
    }
    n.clearGroups();
    return n;
  });
  return mergeGeometries(flat);
}

/** Révolution d'un profil fermé [rayon, hauteur] autour de Y. */
export function latheY(profile: P2[], segments = 48, crease = 0.55) {
  const pts = [...profile, profile[0]].map(([r, y]) => new Vector2(r, y));
  return finish(new LatheGeometry(pts, segments), crease);
}

/** Révolution d'un profil fermé [x, rayon] autour de X. */
export function latheX(profile: P2[], segments = 48, crease = 0.55) {
  return latheY(profile.map(([x, r]) => [r, x]), segments, crease).rotateZ(-Math.PI / 2);
}

export const ringY = (ro: number, ri: number, y0: number, y1: number, seg = 40) =>
  latheY([[ri, y0], [ro, y0], [ro, y1], [ri, y1]], seg);
export const ringX = (ro: number, ri: number, x0: number, x1: number, seg = 40) =>
  latheX([[x0, ri], [x0, ro], [x1, ro], [x1, ri]], seg);
export const ringZ = (ro: number, ri: number, len: number, at: P3) =>
  ringY(ro, ri, -len / 2, len / 2, 32).rotateX(Math.PI / 2).translate(...at);

export function box(w: number, h: number, d: number, at: P3 = [0, 0, 0], r = 0.03) {
  const radius = Math.min(r, w / 2.2, h / 2.2, d / 2.2);
  return new RoundedBoxGeometry(w, h, d, 2, radius).translate(...at);
}

export const block = (w: number, h: number, d: number, at: P3) =>
  new BoxGeometry(w, h, d).translate(...at);

export const ball = (r: number, at: P3, seg = 20) =>
  new SphereGeometry(r, seg, Math.ceil(seg * 0.7)).translate(...at);

/** Cylindre ou cône entre deux points. */
export function rod(from: P3, to: P3, r0: number, r1 = r0, seg = 24) {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const dir = b.clone().sub(a);
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.clone().normalize());
  return new CylinderGeometry(r1, r0, dir.length(), seg)
    .applyQuaternion(q)
    .translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

export const hexBolt = (from: P3, to: P3, r: number) => rod(from, to, r, r, 6);

export function pipe(points: P3[], r: number, segments = 80, radial = 14, tension = 0.5) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, "catmullrom", tension);
  return merge(
    new TubeGeometry(curve, segments, r, radial),
    ball(r, points[0], 12),
    ball(r, points[points.length - 1], 12),
  );
}

export function smoothLoop(points: P2[], samples = 90, tension = 0.5) {
  const curve = new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0)), true, "catmullrom", tension);
  return curve.getPoints(samples).map((p): P2 => [p.x, p.y]);
}

export const circle = (cx: number, cy: number, r: number, n = 36): P2[] =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
  });

function extrude(outline: P2[], holes: P2[][], thickness: number, bevel: number) {
  const shape = new Shape(outline.map(([a, b]) => new Vector2(a, b)));
  for (const h of holes) shape.holes.push(new Path(h.map(([a, b]) => new Vector2(a, b))));
  const depth = thickness - 2 * bevel;
  const geo = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  return finish(geo.translate(0, 0, -depth / 2), 0.5);
}

/** Plaque horizontale, contour en [x, z]. */
export const plateXZ = (outline: P2[], holes: P2[][], thickness: number, bevel = 0.03) =>
  extrude(outline, holes, thickness, bevel).rotateX(Math.PI / 2);

/** Plaque verticale perpendiculaire à X, contour en [z, y]. */
export const plateYZ = (outline: P2[], holes: P2[][], thickness: number, bevel = 0.03) => {
  const flip = (l: P2[]) => l.map(([z, y]): P2 => [-z, y]);
  return extrude(flip(outline), holes.map(flip), thickness, bevel).rotateY(Math.PI / 2);
};

/** Secteur d'anneau en [z, y], centré sur +Y. */
export function sector(ri: number, ro: number, half: number, n = 16): P2[] {
  const arc = (r: number, from: number, to: number) =>
    Array.from({ length: n + 1 }, (_, i): P2 => {
      const t = from + ((to - from) * i) / n;
      return [r * Math.sin(t), r * Math.cos(t)];
    });
  return [...arc(ro, -half, half), ...arc(ri, half, -half)];
}

/** Peau tendue entre des sections fermées qui ont toutes le même nombre de points. */
export function loft(sections: P3[][], caps = false, crease = 0.55) {
  const n = sections[0].length;
  const pos = sections.flat(2);
  const index: number[] = [];
  for (let i = 0; i < sections.length - 1; i++) {
    for (let j = 0; j < n; j++) {
      const a = i * n + j;
      const b = i * n + ((j + 1) % n);
      index.push(a, b, a + n, b, b + n, a + n);
    }
  }
  if (caps) {
    // Éventails depuis le centre : valables pour des sections convexes.
    for (const [row, flip] of [[0, true], [sections.length - 1, false]] as const) {
      const centre = pos.length / 3;
      const ring = sections[row];
      for (let k = 0; k < 3; k++) pos.push(ring.reduce((sum, p) => sum + p[k], 0) / n);
      for (let j = 0; j < n; j++) {
        const a = row * n + j;
        const b = row * n + ((j + 1) % n);
        index.push(...(flip ? [b, a, centre] : [a, b, centre]));
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(index);
  return finish(g, crease);
}

/** Ressort dont les spires se rapprochent réellement, sans écraser le fil. */
export class CoilGeometry extends BufferGeometry {
  private length = -1;
  private tilt = 0;

  constructor(
    private coil: number,
    private wire: number,
    private turns: number,
    private steps = 260,
    private radial = 12,
  ) {
    super();
    const count = (steps + 1) * (radial + 1);
    this.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    this.setAttribute("normal", new BufferAttribute(new Float32Array(count * 3), 3));
    const index: number[] = [];
    for (let i = 0; i < steps; i++) {
      for (let j = 0; j < radial; j++) {
        const a = i * (radial + 1) + j;
        const b = a + radial + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    this.setIndex(index);
  }

  /**
   * Le ressort part de y = 0 et descend jusqu'à y = -length.
   * `drift` décale son extrémité basse selon Z et `tilt` l'incline autour de X,
   * pour qu'elle reste posée sur une assise portée par un bras.
   */
  setLength(length: number, drift = 0, tilt = 0) {
    if (Math.abs(length - this.length) + Math.abs(tilt - this.tilt) < 1e-4) return;
    this.length = length;
    this.tilt = tilt;
    const pos = this.attributes.position as BufferAttribute;
    const nor = this.attributes.normal as BufferAttribute;
    const w = this.turns * Math.PI * 2;
    let k = 0;
    for (let i = 0; i <= this.steps; i++) {
      const t = i / this.steps;
      const a = t * w;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      // Spires resserrées aux deux extrémités, comme sur un ressort posé dans ses coupelles.
      const y = -length * (t - 0.1 * Math.sin(2 * Math.PI * t));
      const dy = (-length * (1 - 0.2 * Math.PI * Math.cos(2 * Math.PI * t))) / w;
      const inv = 1 / Math.hypot(this.coil, dy);
      // Binormale : perpendiculaire à la tangente et à la direction radiale.
      const bx = dy * inv * sa;
      const by = this.coil * inv;
      const bz = -dy * inv * ca;
      const f = -y / length;
      const ct = Math.cos(tilt * f);
      const st = Math.sin(tilt * f);
      for (let j = 0; j <= this.radial; j++) {
        const u = (j / this.radial) * Math.PI * 2;
        const cu = Math.cos(u);
        const su = Math.sin(u);
        const nx = ca * cu + bx * su;
        const ny = by * su;
        const nz = sa * cu + bz * su;
        const oy = this.wire * ny;
        const oz = this.coil * sa + this.wire * nz;
        pos.setXYZ(k, this.coil * ca + this.wire * nx, y + oy * ct - oz * st, drift * f + oy * st + oz * ct);
        nor.setXYZ(k, nx, ny * ct - nz * st, ny * st + nz * ct);
        k++;
      }
    }
    pos.needsUpdate = true;
    nor.needsUpdate = true;
    this.computeBoundingSphere();
  }
}

/**
 * Soufflet dessiné le long de X entre 0 et 1, puis tendu jusqu'à un point qui peut quitter l'axe :
 * il reste droit côté carter et s'incurve vers la biellette.
 */
export class GaiterGeometry extends BufferGeometry {
  private rest: Float32Array;
  private end = new Vector3(NaN, 0, 0);

  constructor(source: BufferGeometry) {
    super();
    this.rest = Float32Array.from(source.attributes.position.array);
    this.setAttribute("position", new BufferAttribute(this.rest.slice(), 3));
    this.setAttribute("normal", source.attributes.normal.clone());
  }

  reach(end: Vector3) {
    if (end.distanceToSquared(this.end) < 1e-8) return;
    this.end.copy(end);
    const pos = this.attributes.position as BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const t = this.rest[i * 3];
      const bend = Math.max(0, (t - 0.55) / 0.45) ** 2;
      pos.setXYZ(i, t * end.x, this.rest[i * 3 + 1] + end.y * bend, this.rest[i * 3 + 2] + end.z * bend);
    }
    pos.needsUpdate = true;
    this.computeBoundingSphere();
  }
}

/** Révolution d'un profil fermé [rayon, avance] autour de Z, vers l'avant du véhicule. */
export const latheZ = (profile: P2[], segments = 48, crease = 0.55) =>
  latheY(profile, segments, crease).rotateX(Math.PI / 2);

/** Tube rigide : tronçons droits raccordés par des coudes arrondis. */
export function route(points: P3[], r: number, bend = 0.25, radial = 8) {
  const p = points.map((q) => new Vector3(...q));
  const path = new CurvePath<Vector3>();
  let from = p[0];
  for (let i = 1; i < p.length - 1; i++) {
    const before = p[i - 1].clone().sub(p[i]);
    const after = p[i + 1].clone().sub(p[i]);
    const cut = Math.min(bend, before.length() * 0.45, after.length() * 0.45);
    const a = p[i].clone().addScaledVector(before.normalize(), cut);
    const b = p[i].clone().addScaledVector(after.normalize(), cut);
    path.add(new LineCurve3(from, a));
    path.add(new QuadraticBezierCurve3(a, p[i].clone(), b));
    from = b;
  }
  path.add(new LineCurve3(from, p[p.length - 1]));
  return merge(new TubeGeometry(path, Math.max(40, p.length * 26), r, radial));
}

/** Tube souple recalculé quand ses extrémités bougent. */
export class HoseGeometry extends BufferGeometry {
  private last = new Vector3(NaN, 0, 0);

  constructor(
    private r: number,
    private steps = 44,
    private radial = 10,
  ) {
    super();
    const count = (steps + 1) * (radial + 1);
    this.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    this.setAttribute("normal", new BufferAttribute(new Float32Array(count * 3), 3));
    const index: number[] = [];
    for (let i = 0; i < steps; i++) {
      for (let j = 0; j < radial; j++) {
        const a = i * (radial + 1) + j;
        const b = a + radial + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    this.setIndex(index);
  }

  follow(at: (t: number, out: Vector3) => Vector3, end: Vector3) {
    if (end.distanceToSquared(this.last) < 1e-8) return;
    this.last.copy(end);
    const pos = this.attributes.position as BufferAttribute;
    const nor = this.attributes.normal as BufferAttribute;
    const here = new Vector3();
    const ahead = new Vector3();
    const tangent = new Vector3();
    const side = new Vector3(0, 0, 1);
    const up = new Vector3();
    let k = 0;
    for (let i = 0; i <= this.steps; i++) {
      const t = i / this.steps;
      at(t, here);
      at(Math.min(1, t + 0.004), ahead);
      at(Math.max(0, t - 0.004), tangent);
      tangent.subVectors(ahead, tangent).normalize();
      // Repère transporté le long du tube : il ne se vrille pas.
      side.addScaledVector(tangent, -side.dot(tangent)).normalize();
      up.crossVectors(tangent, side);
      for (let j = 0; j <= this.radial; j++) {
        const u = (j / this.radial) * Math.PI * 2;
        const c = Math.cos(u);
        const s = Math.sin(u);
        const nx = side.x * c + up.x * s;
        const ny = side.y * c + up.y * s;
        const nz = side.z * c + up.z * s;
        pos.setXYZ(k, here.x + nx * this.r, here.y + ny * this.r, here.z + nz * this.r);
        nor.setXYZ(k, nx, ny, nz);
        k++;
      }
    }
    pos.needsUpdate = true;
    nor.needsUpdate = true;
    this.computeBoundingSphere();
  }
}

/** Barre dont chaque section tourne autour de X : rigide dans les bras, vrillée au centre. */
export class TorsionGeometry extends BufferGeometry {
  private rest: Float32Array;
  private restNormal: Float32Array;
  private last: P2 = [NaN, NaN];

  /**
   * @param full écart d'angle qui donne la teinte la plus marquée
   * @param tint renfort de la teinte, pour les pièces sombres
   */
  constructor(
    source: BufferGeometry,
    private half: number,
    private cy: number,
    private cz: number,
    private full = 0.27,
    private tint = 1,
  ) {
    super();
    this.rest = Float32Array.from(source.attributes.position.array);
    this.restNormal = Float32Array.from(source.attributes.normal.array);
    this.setAttribute("position", new BufferAttribute(this.rest.slice(), 3));
    this.setAttribute("normal", new BufferAttribute(this.restNormal.slice(), 3));
    this.setAttribute("color", new BufferAttribute(new Float32Array(this.rest.length).fill(1), 3));
  }

  twist(left: number, right: number) {
    if (Math.abs(left - this.last[0]) + Math.abs(right - this.last[1]) < 1e-5) return;
    this.last = [left, right];
    const pos = this.attributes.position as BufferAttribute;
    const nor = this.attributes.normal as BufferAttribute;
    const col = this.attributes.color as BufferAttribute;
    const strain = Math.min(1, Math.abs(left - right) / this.full);
    for (let i = 0; i < pos.count; i++) {
      const x = this.rest[i * 3];
      const t = Math.min(1, Math.max(0, (x + this.half) / (2 * this.half)));
      const a = right + (left - right) * t;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const y = this.rest[i * 3 + 1] - this.cy;
      const z = this.rest[i * 3 + 2] - this.cz;
      pos.setXYZ(i, x, y * c - z * s + this.cy, y * s + z * c + this.cz);
      const ny = this.restNormal[i * 3 + 1];
      const nz = this.restNormal[i * 3 + 2];
      nor.setXYZ(i, this.restNormal[i * 3], ny * c - nz * s, ny * s + nz * c);
      // La couleur signale la torsion du tronçon central ; ce n'est pas un calcul de contrainte.
      const k = Math.abs(x) < this.half ? strain : 0;
      col.setXYZ(i, 1 + k * 1.2 * this.tint, 1 - k * 0.45, 1 - k * 0.9);
    }
    pos.needsUpdate = true;
    nor.needsUpdate = true;
    col.needsUpdate = true;
    this.computeBoundingSphere();
  }
}
