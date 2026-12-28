"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CatmullRomCurve3, type InstancedMesh, Object3D, SphereGeometry, Vector3 } from "three";
import { CHAIN, CYLINDERS, inCar, MAINS, thermostatAt } from "@/lib/engine";
import { flowsOf, sim } from "@/lib/driveSim";
import { type Anim, useWorkshop } from "@/lib/store";
import { type Fluid, FLUIDS } from "@/lib/systemParts";
import type { P3 } from "./builders";
import { rig } from "./rig";
import { OIL_IN, OIL_OUT, STREAMS } from "./systemGeometry";

const dummy = new Object3D();

/**
 * Points qui circulent le long de courbes. Le débit et la vitesse sont illustratifs.
 * `phase` va de 0 à 1 : chaque point avance d'un nombre entier de longueurs, la boucle est donc sans saut.
 */
export function Dots({ paths, color, size = 0.09, gap = 0.55, pace = 14, tension = 0.5, phase, on }: { paths: P3[][]; color: string; size?: number; gap?: number; pace?: number; tension?: number; phase: () => number; on?: (path: number) => boolean }) {
  const ref = useRef<InstancedMesh>(null);
  const ball = useMemo(() => new SphereGeometry(size, 10, 7), [size]);
  useEffect(() => () => ball.dispose(), [ball]);
  const [lines, total] = useMemo(() => {
    const list = paths.map((points) => {
      const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, "catmullrom", tension);
      const length = curve.getLength();
      const samples = curve.getSpacedPoints(Math.max(24, Math.min(400, Math.round(length * 8))));
      return { samples, count: Math.max(2, Math.round(length / gap)), laps: Math.max(1, Math.round(pace / Math.max(length, 1))) };
    });
    return [list, list.reduce((n, l) => n + l.count, 0)] as const;
  }, [paths, gap, pace, tension]);

  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const v = phase();
    let k = 0;
    lines.forEach(({ samples, count, laps }, index) => {
      const shown = !on || on(index);
      for (let i = 0; i < count; i++) {
        const t = (i / count + v * laps) % 1;
        const f = t * (samples.length - 1);
        const j = Math.min(samples.length - 2, Math.floor(f));
        dummy.position.lerpVectors(samples[j], samples[j + 1], f - j);
        // Les points naissent et disparaissent en douceur aux extrémités.
        dummy.scale.setScalar(shown ? Math.min(1, t * 12, (1 - t) * 12) + 1e-4 : 1e-4);
        dummy.updateMatrix();
        mesh.setMatrixAt(k++, dummy.matrix);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[ball, undefined, total]} frustumCulled={false} raycast={() => null} renderOrder={9}>
      <meshBasicMaterial color={color} depthTest={false} transparent opacity={0.92} />
    </instancedMesh>
  );
}

const PUMP: P3 = [-2.9, CHAIN.pump.at[1], CHAIN.pump.at[0]];
const OIL: P3[][] = ([
  [[-2.25, -1.05, 0.05], [-2.6, -0.95, 0.08], PUMP],
  [PUMP, [-2.8, -0.2, 0.7], [-2.2, 0.2, 0.86], [-1.75, 0.35, 0.95], [-1.75, 0.35, 1.3], [-1.75, 0.52, 0.5]],
  [[-1.75, 0.52, 0.5], [-2.4, 0.52, 0.5], [-3, 0.52, 0.5]],
  [[-1.75, 0.52, 0.5], [-0.9, 0.52, 0.5], [-0.14, 0.52, 0.5], [-0.14, 1.6, 0.5], [-0.14, 3, 0.4], [-0.14, 3.27, 0.1], [-1.5, 3.27, 0], [-3, 3.27, 0]],
  ...MAINS.map((x): P3[] => [[x, 0.52, 0.5], [x, 0.2, 0.2], [x, 0, 0]]),
  // Retour par gravité, de la culasse et des paliers vers le carter.
  ...CYLINDERS.map((x): P3[] => [[x + 0.36, 2.9, -0.44], [x + 0.36, 1.5, -0.46], [x + 0.3, 0.2, -0.6], [x + 0.2, -0.95, -0.3]]),
  OIL_IN,
  OIL_OUT,
] as P3[][]).map((path) => path.map(inCar));

const FLOW: { fluid: Fluid; paths: P3[][]; anims: Anim[]; size?: number; gap?: number; pace?: number; on?: (path: number) => boolean }[] = [
  { fluid: "gazole", paths: STREAMS.gazole, anims: ["injection"], size: 0.065, gap: 0.5 },
  { fluid: "air", paths: STREAMS.air, anims: ["air"], size: 0.1, gap: 0.45 },
  { fluid: "gaz", paths: STREAMS.gaz, anims: ["echappement", "air"], size: 0.1, gap: 0.5 },
  { fluid: "gaz", paths: STREAMS.egr, anims: ["echappement", "air"], size: 0.06, gap: 0.3 },
  // Les quatre premières courbes passent par le radiateur : elles attendent l'ouverture du thermostat.
  { fluid: "eau", paths: STREAMS.eau, anims: ["refroidissement"], size: 0.09, gap: 0.45, pace: 10, on: (i) => i > 3 || thermostatAt(rig.value) > 0.4 },
  { fluid: "huile", paths: OIL, anims: ["huile"], size: 0.05, gap: 0.28, pace: 6 },
];
const phase = () => Math.max(0, rig.value);

/** Fluides en circulation pendant l'animation qui les concerne. */
export function Flows() {
  const anim = useWorkshop((s) => (s.isolated === null ? s.anim : null));
  const focus = useWorkshop((s) => s.focus);
  const scenario = useWorkshop((s) => s.scenario);
  if (focus === "simulations") {
    const wanted = flowsOf(scenario);
    if (wanted.length === 0) return null;
    return FLOW.map((f, i) => (wanted as string[]).includes(f.fluid) && (
      <Dots key={i} paths={f.paths} color={FLUIDS[f.fluid].color} size={f.size} gap={f.gap} pace={f.pace} on={f.fluid === "eau" ? (n) => n > 3 || sim.temp > 0.45 : f.on} phase={() => (sim.time * 0.35) % 1} />
    ));
  }
  if (!anim) return null;
  return FLOW.map((f, i) => f.anims.includes(anim) && <Dots key={i} paths={f.paths} color={FLUIDS[f.fluid].color} size={f.size} gap={f.gap} pace={f.pace} on={f.on} phase={phase} />);
}
