"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { type ComponentRef, useEffect, useRef } from "react";
import { Box3, MathUtils, PerspectiveCamera, Sphere, Spherical, Vector3 } from "three";
import { REAR_Z } from "@/lib/rear";
import { bodyOf } from "@/lib/parts";
import { PINION_AXIS } from "@/lib/steering";
import { FORK_ANGLE } from "@/lib/driveline";
import { ENGINE_AXES, EPT, inCar, onInjector } from "@/lib/engine";
import { type Focus, useWorkshop, type View, type Zone, ZONE_AXLE } from "@/lib/store";
import type { P3 } from "./builders";
import { maxExplode, partObjects, rig } from "./rig";

const DIRECTIONS: Record<Exclude<View, "piece">, P3> = {
  quart: [0.72, 0.26, 1],
  face: [0, 0.04, 1],
  cote: [1, 0.03, 0.02],
  // Un léger décalage évite l'ambiguïté d'orientation au pôle ; l'avant reste en haut.
  dessous: [0, -1, 0.012],
  dessus: [0, 1, -0.012],
  coupe: [-0.28, 0.06, 1],
  frein: [0.62, 0.3, 1],
  direction: [0.22, 0.85, 0.85],
  // Depuis l'arrière et le dessous : la barre passe derrière le berceau.
  barre: [0.42, -0.42, -1],
  traverse: [0.4, -0.3, -1],
  tambour: [1, 0.24, -0.72],
  // Dans l'axe du pignon : l'engrènement se voit de face.
  cremaillere: [0.12, PINION_AXIS.y, PINION_AXIS.z],
  servo: [-1, 0.12, 0.1],
  etrier: [0.15, -0.93, 0.36],
  commande: [-0.85, 0.42, -0.3],
  bloc: [0.55, 0.5, 1],
  main: [0.75, 0.55, -0.45],
  cable: [1, 0.3, 0.3],
  levier: [0.95, 0.6, -0.3],
  joints: [0.4, 0.45, 1],
  // Face aux plans de coupe de la transmission.
  coupeEmbrayage: [0.12, -Math.sin(FORK_ANGLE), Math.cos(FORK_ANGLE)],
  coupeBoite: [0.04, 0.95, 0.3],
  coupeDifferentiel: [0.1, 0.14, -1],
  coupeJoint: [0.05, 0.14, 1],
  // Face aux plans de coupe du moteur, du turbo, de la pompe et de l'injecteur.
  moteurLong: [0.1, ENGINE_AXES.front.y, ENGINE_AXES.front.z],
  moteurTrans: [1, 0.08, 0.12],
  coupeTurbo: [0.1, 0.12, 1],
  coupePompe: [0.1, ENGINE_AXES.front.y, ENGINE_AXES.front.z],
  coupeInjecteur: [1, 0.05, 0.06],
  reservoir: [-0.75, -0.45, 0.6],
  ligne: [-0.45, -0.85, 0.35],
  compartiment: [0.5, 0.85, 1],
  planche: [-0.3, 0.42, -1],
  demarreur: [0.55, 1, 0.5],
  conducteur: [0.08, 0.18, -1],
  passager: [-0.08, 0.18, -1],
  banquette: [0.05, 0.22, -1],
  coffre: [0.12, 0.38, -1],
};

/** Vues rapprochées, indépendantes de l'éclatement. */
const CLOSE: Partial<Record<View, { target: P3; r: number }>> = {
  coupe: { target: [5.55, 3, -0.2], r: 3.3 },
  frein: { target: [7, 0.1, 0], r: 3.3 },
  barre: { target: [0, 0.6, -0.8], r: 7.8 },
  direction: { target: [0, 0, -0.4], r: 8.2 },
  traverse: { target: [0, 0.4, REAR_Z + 1.2], r: 7.6 },
  tambour: { target: [6.9, 0, REAR_Z], r: 1.75 },
  cremaillere: { target: [1.95, 0.15, -1.3], r: 1.3 },
  servo: { target: [2.4, 4.1, -2.6], r: 3.2 },
  etrier: { target: [6.6, 0.4, 0.98], r: 0.9 },
  commande: { target: [2.2, 3.7, -2.2], r: 4.6 },
  bloc: { target: [2.75, 2.8, 2.3], r: 1.7 },
  main: { target: [0, 0.8, -14.4], r: 3.1 },
  cable: { target: [3.3, 3, -1.8], r: 3.6 },
  levier: { target: [1, 1.5, -4.8], r: 6.6 },
  joints: { target: [4.7, 0.2, 0.1], r: 2.4 },
  coupeEmbrayage: { target: [0.75, 1.65, 1.6], r: 1.75 },
  coupeBoite: { target: [2.2, 1.16, 1.52], r: 1.45 },
  coupeDifferentiel: { target: [1.72, 0.45, 0.15], r: 1.15 },
  coupeJoint: { target: [4.9, 0.2, 0.05], r: 2.7 },
  moteurLong: { target: inCar([-1.55, 1.35, 0]), r: 2.75 },
  moteurTrans: { target: inCar([-0.5, 1.35, 0]), r: 2.75 },
  coupeTurbo: { target: inCar(EPT.turbo), r: 1.15 },
  coupePompe: { target: inCar([-2.6, 1.4, 1.15]), r: 0.95 },
  coupeInjecteur: { target: inCar(onInjector(-0.5, 0.62)), r: 1.05 },
  reservoir: { target: [0, 0.9, -20], r: 4.4 },
  ligne: { target: [-0.6, 0, -14.5], r: 14.5 },
  compartiment: { target: [0.8, 3, 2.4], r: 6.4 },
  planche: { target: [1.6, 5.3, -8.4], r: 4 },
  demarreur: { target: inCar([-0.5, 0, 1.2]), r: 1.8 },
};

/** Places intérieures : la caméra reste dans l'habitacle, en unités de scène. */
const INSIDE: Partial<Record<View, { from: P3; target: P3 }>> = {
  conducteur: { from: [3.4, 6.95, -14.55], target: [3.4, 6.35, -8.4] },
  passager: { from: [-3.4, 6.95, -14.55], target: [-2.6, 5.9, -8.3] },
  banquette: { from: [0.15, 5.75, -19.85], target: [0.3, 5.35, -11.6] },
  coffre: { from: [1.1, 3.85, -27.85], target: [0, 1.35, -26.15] },
};

/** Une sous-rubrique a son propre cadrage. */
type Frame = Focus | Zone | "cabine";
const frameKey = (s: { focus: Focus; zone: Zone | null }): Frame =>
  s.focus === "habitacle" && s.zone === null ? "cabine" : s.zone && ZONE_AXLE[s.zone] === s.focus ? s.zone : s.focus;

/** Centre longitudinal, puis rayon et centre visé entre assemblé et éclaté. */
const FRAMES: Record<Frame, { z: number; r: P2; y: P2; x?: P2; dz?: number; quart: P3 }> = {
  transmission: { z: 0.6, r: [8.6, 14.8], y: [0.9, 2], quart: [0.55, 0.45, 1] },
  embrayage: { z: 1.9, x: [0.4, -2.4], r: [2.9, 6.4], y: [1.4, 4.4], quart: [0.75, 0.4, 1] },
  boite: { z: 1.4, x: [2.2, 5.2], r: [2.3, 6.4], y: [1.2, 4.2], quart: [0.6, 0.5, 1] },
  // Le différentiel se trouve derrière les arbres de boîte : on le regarde depuis l'arrière.
  differentiel: { z: 0.2, dz: -3, x: [1.7, 1.2], r: [1.7, 4.2], y: [0.5, 1.3], quart: [0.5, 0.4, -1] },
  arbres: { z: 0.1, r: [8.2, 15], y: [0.2, 0.2], quart: [0.5, 0.4, 1] },
  avant: { z: 0, r: [8.2, 13.8], y: [1.2, 2.4], quart: DIRECTIONS.quart },
  arriere: { z: REAR_Z + 0.4, r: [8.6, 14.6], y: [0.9, 3.4], quart: [0.36, 0.22, -1] },
  direction: { z: -5.4, r: [9, 11.6], y: [2, 2.4], quart: [-0.62, 0.86, -0.72] },
  freinage: { z: REAR_Z / 2, r: [15.6, 20.5], y: [1.4, 1.6], quart: [0.92, 0.62, 0.72] },
  structure: { z: REAR_Z / 2, r: [18.6, 23], y: [3.4, 1.6], quart: [0.95, 0.36, 0.72] },
  complet: { z: REAR_Z / 2, r: [17, 24], y: [0.8, 3], quart: [1, 0.34, 0.72] },
  moteur: { z: 1.5, dz: -0.6, x: [-1.4, -1.4], r: [3.7, 8], y: [2.5, 4.6], quart: [0.6, 0.35, 1] },
  bloc: { z: 1.7, x: [-1.5, -1.5], r: [2.9, 5.4], y: [2, 2.6], quart: [0.6, 0.35, 1] },
  equipage: { z: 1.7, dz: 1.6, x: [-1.5, -1.5], r: [2.7, 5.6], y: [2, 3], quart: [0.6, 0.35, 1] },
  culasse: { z: 1, x: [-1.5, -1.5], r: [2.7, 6], y: [3.8, 7], quart: [0.6, 0.45, 1] },
  soupapes: { z: 1, x: [-1.5, -1.5], r: [2.5, 6], y: [3.9, 7], quart: [0.6, 0.45, 1] },
  lubrification: { z: 1.8, x: [-1.5, -1.5], r: [3, 6.4], y: [1.7, 1.2], quart: [-0.6, 0.2, 1] },
  distribution: { z: 1.5, x: [-3, -4.4], r: [2.7, 4.2], y: [2.7, 2.7], quart: [-1, 0.22, 0.5] },
  injection: { z: -9, r: [14, 15], y: [2, 2.4], quart: [-0.85, 0.55, 0.6] },
  air: { z: 2, r: [5.2, 7.6], y: [2.9, 3.6], quart: [-0.55, 0.65, 1] },
  refroidissement: { z: 1.6, x: [-0.6, -0.6], r: [6, 8.4], y: [2.8, 3.6], quart: [0.55, 0.5, 1] },
  echappement: { z: -14, r: [16.5, 17.5], y: [0.4, 0.4], quart: [-0.75, -0.55, 0.45] },
  soubassement: { z: REAR_Z / 2, r: [18, 19], y: [0, -0.8], quart: [-0.55, -0.75, 0.5] },
  carburant: { z: -9.5, r: [14, 15], y: [1, 0.4], quart: [-0.7, -0.6, 0.5] },
  freins: { z: -11, r: [15, 16], y: [1, 0.2], quart: [0.7, -0.6, 0.5] },
  cables: { z: -19.5, r: [8, 9], y: [0, -0.4], quart: [0.6, -0.65, 0.55] },
  echap: { z: -14, r: [16.5, 17.5], y: [0.2, -0.6], quart: [-0.6, -0.7, 0.45] },
  reseau: { z: -11, r: [15, 16], y: [1, 1], quart: [0.6, -0.55, 0.5] },
  protections: { z: -11.5, r: [16, 17], y: [0.4, -0.2], quart: [-0.55, -0.75, 0.5] },
  electricite: { z: -12, r: [18, 19.5], y: [4, 4.6], quart: [0.9, 0.55, 0.75] },
  alimentation: { z: 2.6, x: [0.7, 0.7], r: [5.6, 7.4], y: [2.7, 3.4], quart: [0.55, 0.65, 1] },
  commande: { z: -11.5, r: [17.5, 19], y: [4, 5], quart: [0.8, 0.7, 0.75] },
  gestion: { z: 1.4, x: [0.8, 0.8], r: [5.6, 7.4], y: [3.2, 3.8], quart: [0.45, 0.7, 1] },
  securite: { z: -9, r: [12.5, 13.5], y: [3, 3.6], quart: [0.8, 0.55, 0.65] },
  eclairage: { z: -12, r: [18, 19.5], y: [4, 4.4], quart: [0.9, 0.4, 0.8] },
  habitacle: { z: -13, r: [15.5, 17], y: [5, 5.6], quart: [0.85, 0.6, -0.7] },
  diagnostic: { z: -5.5, r: [8.6, 9.6], y: [4, 4.4], quart: [-0.6, 0.65, -1] },
  cabine: { z: -13.5, r: [16.5, 18], y: [4.6, 5.2], quart: [0.88, 0.52, -0.55] },
  poste: { z: -8.4, r: [8.5, 10], y: [5.2, 5.6], quart: [0.7, 0.45, -0.7] },
  places: { z: -16, r: [10, 12], y: [3.4, 4], quart: [0.75, 0.4, -0.55] },
  retenue: { z: -15, r: [11, 12.5], y: [3.6, 4.2], quart: [0.8, 0.42, -0.5] },
  garniture: { z: -14, r: [12, 13.5], y: [4.4, 5], quart: [0.82, 0.38, -0.45] },
  bagages: { z: -26, r: [8.5, 10], y: [2.8, 3.4], quart: [0.55, 0.4, -0.85] },
  simulations: { z: REAR_Z / 2, r: [18, 26], y: [1.2, 3.2], quart: [1, 0.32, 0.78] },
};
type P2 = [number, number];

const explodeOf = (focus: Focus) => (focus === "complet" || focus === "simulations" ? maxExplode() : rig.explode[focus]);
const STILL: P2 = [0, 0];
const aim = (key: Frame, e: number, out: Vector3) => {
  const f = FRAMES[key];
  return out.set(MathUtils.lerp(...(f.x ?? STILL), e), MathUtils.lerp(...f.y, e), f.z + (f.dz ?? 0) * e);
};
const wanted = new Vector3();

const sphere = new Sphere();
const bounds = new Box3();
const offset = new Vector3();
const orbitAt = new Spherical();

interface Tween {
  t: number;
  fromTarget: Vector3;
  toTarget: Vector3;
  /** Direction en azimut et inclinaison : la caméra ne passe jamais par-dessus le pôle. */
  from: Spherical;
  to: Spherical;
  toRadius: number;
  /** Distance déjà en unités de scène : les vues intérieures ne suivent pas le recul de cadrage. */
  world?: boolean;
}

function fit(camera: PerspectiveCamera, r: number) {
  const half = MathUtils.degToRad(camera.fov / 2);
  const narrow = Math.min(half, Math.atan(Math.tan(half) * camera.aspect));
  // Les trains sont larges : une scène presque carrée (téléphone) demande un peu plus de recul.
  const margin = 1 + 0.15 * (1 - MathUtils.smoothstep(camera.aspect, 1, 1.5));
  return (r * margin) / Math.sin(narrow);
}

export function CameraRig() {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const request = useWorkshop((s) => s.camera);
  const driving = useWorkshop((s) => s.focus === "simulations" && s.driveMode === "interactif" && !s.cameraOrbit);
  const tween = useRef<Tween | null>(null);
  /** Dernier cadrage appliqué, pour suivre l'éclatement et la taille de la fenêtre. */
  const last = useRef<{ key: Frame; focus: Focus; r: number; at: Vector3; spread: number } | null>(null);
  const started = useRef(false);

  useEffect(() => {
    const orbit = controls.current;
    if (!orbit) return;
    const { focus, zone, explode } = useWorkshop.getState();
    const key = frameKey({ focus, zone });
    const frame = FRAMES[key];
    const goal = (focus === "complet" || focus === "simulations" ? Math.max(...Object.values(explode)) : explode[focus]) / 100;
    const target = aim(key, goal, new Vector3());
    const dir = new Vector3();
    let r = MathUtils.lerp(...frame.r, goal);

    if (request.view === "piece") {
      const object = request.part === null ? undefined : partObjects.get(bodyOf(request.part));
      if (!object) return;
      bounds.setFromObject(object).getBoundingSphere(sphere);
      if (bounds.isEmpty()) return;
      target.copy(sphere.center);
      r = Math.max(0.5, sphere.radius * 1.15);
      dir.copy(camera.position).sub(orbit.target);
    } else {
      dir.set(...(request.view === "quart" ? frame.quart : DIRECTIONS[request.view]));
      // Le train arrière se regarde de face depuis l'arrière du véhicule.
      if (request.view === "face" && focus === "arriere") dir.z *= -1;
      const close = CLOSE[request.view];
      if (close) {
        target.set(...close.target);
        r = close.r;
      }
      const inside = INSIDE[request.view];
      if (inside) {
        target.set(...inside.target);
        dir.set(...inside.from).sub(target);
        r = dir.length();
        dir.normalize();
      }
    }

    const from = new Spherical().setFromVector3(offset.copy(camera.position).sub(orbit.target));
    const to = new Spherical().setFromVector3(dir);
    const turn = MathUtils.euclideanModulo(to.theta - from.theta + Math.PI, Math.PI * 2) - Math.PI;
    to.theta = from.theta + turn;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    tween.current = {
      t: started.current && !calm ? 0 : 1,
      fromTarget: orbit.target.clone(),
      toTarget: target,
      from,
      to,
      toRadius: r,
      world: Boolean(INSIDE[request.view]),
    };
    if (last.current) Object.assign(last.current, { focus, key });
    started.current = true;
  }, [request, camera]);

  useFrame((_, delta) => {
    const orbit = controls.current;
    if (!orbit) return;

    const spread = fit(camera, 1);
    const focus = last.current?.focus ?? useWorkshop.getState().focus;
    const key = last.current?.key ?? frameKey(useWorkshop.getState());
    const e = explodeOf(focus);
    const r = MathUtils.lerp(...FRAMES[key].r, e);
    const at = aim(key, e, wanted);
    const was = last.current;
    const move = tween.current;
    if (move) {
      move.t = Math.min(1, move.t + delta / 0.9);
      const k = move.t < 0.5 ? 4 * move.t ** 3 : 1 - (-2 * move.t + 2) ** 3 / 2;
      orbit.target.lerpVectors(move.fromTarget, move.toTarget, k);
      orbitAt.set(
        MathUtils.lerp(move.from.radius, move.world ? move.toRadius : move.toRadius * spread, k),
        MathUtils.lerp(move.from.phi, move.to.phi, k),
        MathUtils.lerp(move.from.theta, move.to.theta, k),
      );
      camera.position.setFromSpherical(orbitAt).add(orbit.target);
      if (move.t >= 1) tween.current = null;
    } else if (was && (was.r !== r || was.spread !== spread)) {
      // Le recul suit l'éclatement et la taille de la fenêtre, sans changer l'angle choisi.
      offset.copy(camera.position).sub(orbit.target).multiplyScalar((r * spread) / (was.r * was.spread));
      orbit.target.add(at).sub(was.at);
      camera.position.copy(orbit.target).add(offset);
    }
    if (was) Object.assign(was, { r, spread }).at.copy(at);
    else last.current = { key, focus, r, at: at.clone(), spread };
    orbit.update();
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enabled={!driving}
      enableDamping
      dampingFactor={0.09}
      minDistance={1.2}
      maxDistance={170}
      onStart={() => {
        tween.current = null;
      }}
    />
  );
}
