"use client";

import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { type ReactNode, useEffect, useRef } from "react";
import { type Group, Plane, Quaternion, Raycaster, Vector2, Vector3 } from "three";
import { steer } from "@/lib/parts";
import { COLUMN_AXIS, frame, SPT, WHEEL_LOCK } from "@/lib/steering";
import { useWorkshop } from "@/lib/store";
import type { P3 } from "./builders";
import { Part, Solid } from "./Part";
import { chassisLift, maxExplode, rig } from "./rig";
import * as S from "./steeringGeometry";

const COLUMN_QUAT = frame(new Vector3(1, 0, 0), COLUMN_AXIS, new Quaternion());
const WHEEL = SPT.wheel.toArray();
const UPPER = SPT.upper.toArray();
const LOWER = SPT.lower.toArray();

const WHEEL_PLANE = new Plane().setFromNormalAndCoplanarPoint(COLUMN_AXIS, SPT.wheel);
const UP = new Vector3(0, 0, 1).applyQuaternion(COLUMN_QUAT);
const LEFT = new Vector3(1, 0, 0);

/** Fait tourner le volant sous le pointeur, tour après tour. Un simple clic le sélectionne. */
function WheelGrip({ children }: { children: ReactNode }) {
  const get = useThree((s) => s.get);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  const start = (e: ThreeEvent<PointerEvent>) => {
    if (e.button !== 0 || maxExplode() > 0.01) return;
    e.stopPropagation();
    stop.current?.();

    const { camera, gl, controls } = get();
    const orbit = controls as unknown as { enabled: boolean } | null;
    const caster = new Raycaster();
    const ndc = new Vector2();
    const hit = new Vector3();
    /** Angle du pointeur autour du moyeu, positif vers la gauche ; rien si le volant est vu par la tranche. */
    const angleAt = (x: number, y: number) => {
      const box = gl.domElement.getBoundingClientRect();
      ndc.set(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2);
      caster.setFromCamera(ndc, camera);
      if (Math.abs(caster.ray.direction.dot(COLUMN_AXIS)) < 0.08) return null;
      if (!caster.ray.intersectPlane(WHEEL_PLANE, hit)) return null;
      hit.sub(SPT.wheel);
      return Math.atan2(hit.dot(LEFT), hit.dot(UP));
    };

    const pointer = e.pointerId;
    const from = { x: e.clientX, y: e.clientY };
    let last = angleAt(from.x, from.y);
    let total = rig.steering.angle;
    let turning = false;
    if (orbit) orbit.enabled = false;

    const move = (m: PointerEvent) => {
      if (m.pointerId !== pointer) return;
      turning ||= Math.hypot(m.clientX - from.x, m.clientY - from.y) > 5;
      const now = angleAt(m.clientX, m.clientY);
      if (!turning || now === null) return;
      if (last !== null) {
        const step = Math.atan2(Math.sin(now - last), Math.cos(now - last));
        total = Math.min(WHEEL_LOCK, Math.max(-WHEEL_LOCK, total + step));
        useWorkshop.getState().steerTo((-total / WHEEL_LOCK) * 100);
      }
      last = now;
    };
    const end = (m: PointerEvent) => {
      if (m.pointerId === pointer) stop.current?.();
    };
    stop.current = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      if (orbit) orbit.enabled = true;
      stop.current = null;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const cursor = (value: string) => {
    get().gl.domElement.style.cursor = value;
  };
  return (
    <group onPointerDown={start} onPointerOver={() => cursor("grab")} onPointerOut={() => cursor("")}>
      {children}
    </group>
  );
}

type Turning = "column" | "shaft" | "shaftLow" | "pinionFork" | "crossUpper" | "crossLower";

/** Élément tournant de la chaîne, orienté à chaque image par la pose calculée. */
function Turn({ like, at, children }: { like: Turning; at: P3; children: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(() => {
    ref.current?.quaternion.copy(rig.steering[like]);
  });
  return (
    <group ref={ref} position={at}>
      {children}
    </group>
  );
}

/** Déplacements de l'éclaté : la chaîne s'étire du pignon vers le volant. */
const OUT = {
  lower: [0.1, 1.9, -3.3],
  shaft: [0.4, 2.3, -3.9],
  upper: [0.7, 2.7, -4.5],
  column: [0.7, 3.2, -5.4],
  wheel: [0.7, 3.8, -6.6],
  assist: [2.8, 3.8, -5],
} satisfies Record<string, P3>;

/**
 * Colonne, cardans et assistance. La crémaillère, les biellettes et les rotules
 * appartiennent au train avant (`Center`, `Corner`) et ne sont pas redessinées ici.
 */
export function Steering() {
  const group = useRef<Group>(null);
  // La colonne est fixée à la caisse : elle se lève avec elle.
  useFrame(() => group.current?.position.setY(chassisLift()));
  return (
    <group ref={group}>
      {/* DIR-05 : colonne et arbre intermédiaire ; DIR-08 : volant */}
      <Part id={steer(5)} main offset={OUT.column} span={[0.1, 0.9]} anchor={[3.4, 4.75, -8.2]}>
        <group position={WHEEL} quaternion={COLUMN_QUAT}>
          <Solid geo={S.columnTube} finish="blackSteel" />
          <Solid geo={S.columnShroud} finish="plastic" />
        </group>
        <Turn like="column" at={WHEEL}>
          <Solid geo={S.columnShaft} finish="steel" />
        </Turn>
      </Part>
      <Part id={steer(8)} main offset={OUT.wheel} span={[0.1, 0.9]} anchor={WHEEL}>
        <WheelGrip>
          <Turn like="column" at={WHEEL}>
            <Solid geo={S.steeringWheel.rim} finish="grip" />
            <Solid geo={S.steeringWheel.spokes} finish="blackSteel" />
            <Solid geo={S.steeringWheel.hub} finish="plastic" />
            <Solid geo={S.steeringWheel.mark} finish="foam" />
          </Turn>
        </WheelGrip>
      </Part>
      <Part id={steer(5)} offset={OUT.shaft} span={[0.1, 0.9]} anchor={[2.35, 2.26, -4.15]}>
        <Turn like="shaft" at={UPPER}>
          <Solid geo={S.midShaft} finish="steel" />
        </Turn>
      </Part>

      {/* DIR-06 : cardans haut et bas */}
      <Part id={steer(6)} main offset={OUT.upper} span={[0.1, 0.9]} anchor={[3.4, 3.65, -6.2]}>
        <Turn like="column" at={UPPER}>
          <Solid geo={S.forkUp} finish="zinc" />
        </Turn>
        <Turn like="shaft" at={UPPER}>
          <Solid geo={S.forkDown} finish="castIron" />
        </Turn>
        <Turn like="crossUpper" at={UPPER}>
          <Solid geo={S.cross} finish="chrome" />
        </Turn>
      </Part>
      <Part id={steer(6)} offset={OUT.lower} span={[0.1, 0.9]} anchor={LOWER}>
        <Turn like="shaftLow" at={LOWER}>
          <Solid geo={S.forkUp} finish="castIron" />
        </Turn>
        <Turn like="pinionFork" at={LOWER}>
          <Solid geo={S.forkDown} finish="zinc" />
        </Turn>
        <Turn like="crossLower" at={LOWER}>
          <Solid geo={S.cross} finish="chrome" />
        </Turn>
      </Part>

      {/* DIR-07 : assistance électrique sur la colonne, implantation illustrative */}
      <Part id={steer(7)} main offset={OUT.assist} span={[0.1, 0.9]} anchor={[4.6, 4.9, -7.8]}>
        <group position={WHEEL} quaternion={COLUMN_QUAT}>
          <Solid geo={S.assist.case} finish="aluminium" />
          <Solid geo={S.assist.motor} finish="blackSteel" />
          <Solid geo={S.assist.unit} finish="plastic" />
        </group>
      </Part>
    </group>
  );
}
