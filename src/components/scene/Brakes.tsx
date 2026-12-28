"use client";

import { useFrame } from "@react-three/fiber";
import { useContext, useEffect, useMemo, useRef } from "react";
import type { Group } from "three";
import { bezier, BPT, CIRCUIT, type Wheel, WHEELS } from "@/lib/brakes";
import { brake } from "@/lib/parts";
import { useWorkshop } from "@/lib/store";
import * as B from "./brakeGeometry";
import { CoilGeometry, HoseGeometry, type P3 } from "./builders";
import { type Live, Move, Part, Solid, WheelContext } from "./Part";
import { chassisLift, rig } from "./rig";

const pos = (p: { x: number; y: number; z: number }): P3 => [p.x, p.y, p.z];
const { SERVO, MASTER } = B;

/** Teinte de chaque circuit sous pression. */
export const CIRCUIT_COLORS = { 1: "#0f7fe0", 2: "#cf2f8f" } as const;

export const pressureOf = (wheel: Wheel): Live => ({
  color: CIRCUIT_COLORS[CIRCUIT[wheel]],
  get: () => rig.line[wheel] * 1.15,
});
const FEEDS = ([1, 2] as const).map((circuit): Live => ({ color: CIRCUIT_COLORS[circuit], get: () => rig.brake }));
const LIVE = Object.fromEntries(WHEELS.map((w) => [w, pressureOf(w)])) as Record<Wheel, Live>;

/** Flexible de longueur constante, tendu entre la caisse et la partie mobile. */
export function Hose() {
  const wheel = useContext(WheelContext);
  const hose = useMemo(() => new HoseGeometry(0.075), []);
  useEffect(() => () => hose.dispose(), [hose]);
  useFrame(() => {
    const pose = rig.hoses[wheel];
    hose.follow((t, out) => bezier(pose, t, out), pose.to);
  });
  return <Solid geo={hose} finish="hose" live={LIVE[wheel]} />;
}

const travel = () => rig.pedal.travel;
const AIR: Live = { color: "#f2a65a", get: () => rig.brake * 1.2 };
const VACUUM = "vacuum" as const;

/** Servo-frein et maître-cylindre, dans le repère de la face arrière du servo-frein. */
function Booster() {
  const spring = useMemo(() => new CoilGeometry(0.42, 0.032, 5, 200, 8), []);
  const primary = useMemo(() => new CoilGeometry(0.12, 0.015, 6, 160, 6), []);
  const secondary = useMemo(() => new CoilGeometry(0.12, 0.015, 6, 160, 6), []);
  useEffect(
    () => () => {
      for (const coil of [spring, primary, secondary]) coil.dispose();
    },
    [spring, primary, secondary],
  );
  const cut = useWorkshop((s) => s.section === "servo");

  useFrame(() => {
    const x = travel();
    spring.setLength(SERVO.springFrom - SERVO.plate - 0.06 - x);
    // Le piston secondaire avance un peu moins : le liquide entre les deux le pousse.
    primary.setLength(MASTER.secondary - MASTER.primary - MASTER.length - x * 0.12);
    secondary.setLength(MASTER.end - MASTER.secondary - MASTER.length - x * 0.88);
  });

  return (
    <group position={pos(BPT.servo)}>
      <Part id={brake(3)} main offset={[0, 1.3, 0.9]} span={[0.1, 0.9]} anchor={[0.6, 0.85, 0.65]}>
        <Solid geo={B.servoShell.shell} finish="servo" clip />
        <Solid geo={B.servoShell.studs} finish="zinc" clip />
        <Move by={(g) => g.position.setZ(travel())}>
          <Solid geo={B.valveBody} finish="plastic" clip />
        </Move>
        <group position={[0, 0, SERVO.springFrom]} rotation-x={Math.PI / 2}>
          <Solid geo={spring} finish="spring" clip />
        </group>
        {cut && (
          <>
            <Move
              by={(g) => {
                const from = SERVO.plate + 0.07 + travel();
                g.position.setZ(from);
                g.scale.setZ(1.13 - from);
              }}
            >
              <Solid geo={B.chamber} finish={VACUUM} clip />
            </Move>
            <Move
              by={(g) => {
                g.position.setZ(0.13);
                g.scale.setZ(SERVO.plate - 0.14 + travel());
              }}
            >
              <Solid geo={B.chamber} finish={VACUUM} clip live={AIR} />
            </Move>
          </>
        )}
      </Part>

      <Part id={brake(4)} main offset={[0, 3.7, 0.9]} span={[0.1, 0.9]} anchor={[0, 0.7, 0.34]}>
        <Move by={(g) => g.position.setZ(travel())}>
          <Solid geo={B.membrane.plate} finish="steel" clip />
        </Move>
        <Move
          by={(g) => {
            g.position.setZ(SERVO.seam);
            g.scale.setZ(SERVO.seam - SERVO.plate - 0.03 - travel());
          }}
        >
          <Solid geo={B.membrane.roll} finish="membrane" clip />
        </Move>
      </Part>

      <Part id={brake(2)} offset={[0, 1.3, 2]} span={[0.1, 0.9]} anchor={[0, 0.05, 1.4]}>
        <Move by={(g) => g.position.setZ(travel())}>
          <Solid geo={B.outputRod} finish="chrome" />
        </Move>
      </Part>

      <Part id={brake(8)} main offset={[0, 1.3, 3.4]} span={[0.1, 0.9]} anchor={[-0.25, -0.1, 2.3]}>
        <Solid geo={B.master.body} finish="aluminium" clip />
        <Move by={(g) => g.position.setZ(MASTER.primary + travel())}>
          <Solid geo={B.master.piston} finish="bronze" />
        </Move>
        <Move by={(g) => g.position.setZ(MASTER.secondary + travel() * 0.88)}>
          <Solid geo={B.master.piston} finish="bronze" />
        </Move>
        <Move
          by={(g) => {
            g.position.setZ(MASTER.secondary + travel() * 0.88);
            g.rotation.set(Math.PI / 2, 0, 0);
          }}
        >
          <Solid geo={primary} finish="spring" />
        </Move>
        <group position={[0, 0, MASTER.end]} rotation-x={Math.PI / 2}>
          <Solid geo={secondary} finish="spring" />
        </group>
        {cut && (
          <>
            <Move
              by={(g) => {
                const from = MASTER.primary + MASTER.length + travel();
                g.position.setZ(from);
                g.scale.setZ(MASTER.secondary + travel() * 0.88 - from);
              }}
            >
              <Solid geo={B.master.fluid} finish="fluid" clip live={FEEDS[0]} />
            </Move>
            <Move
              by={(g) => {
                const from = MASTER.secondary + MASTER.length + travel() * 0.88;
                g.position.setZ(from);
                g.scale.setZ(MASTER.end - from);
              }}
            >
              <Solid geo={B.master.fluid} finish="fluid" clip live={FEEDS[1]} />
            </Move>
          </>
        )}
      </Part>

      <Part id={brake(9)} main offset={[0, 3, 3.4]} span={[0.1, 0.9]} anchor={[0, 0.95, 2.6]}>
        <Solid geo={B.reservoir.liquid} finish="fluid" clip />
        <Solid geo={B.reservoir.tank} finish="reservoir" clip />
        <Solid geo={B.reservoir.cap} finish="plastic" clip />
      </Part>
    </group>
  );
}

/** Rangée d'électrovannes, une par roue. L'état suit la roue en régulation. */
function Valves({ row }: { row: "inlet" | "outlet" }) {
  const slipping = useWorkshop((s) => s.slipping);
  const active = () => rig.regulating && (row === "inlet" ? rig.abs.inletClosed : rig.abs.outletOpen);
  return WHEELS.map((wheel, i) => (
    <group key={wheel} position={[B.LANES[i], B.VALVE_ROWS[row], B.VALVE_ROWS.z]}>
      <Solid
        geo={B.valve.coil}
        finish="copper"
        live={{ color: row === "inlet" ? "#e23b2e" : "#17a34a", get: () => (wheel === slipping && active() ? 1 : 0) }}
      />
      <Move by={(g) => g.position.setZ(wheel === slipping && active() ? -0.05 : 0)}>
        <Solid geo={B.valve.stem} finish="chrome" />
      </Move>
    </group>
  ));
}

function AbsUnit() {
  return (
    <group position={pos(BPT.abs)}>
      <Part id={brake(32)} main offset={[0, 1.6, 0.6]} span={[0.1, 0.9]} anchor={[-0.4, 0.2, -0.2]}>
        <Solid geo={B.absBlock} finish="aluminium" />
      </Part>
      <Part id={brake(31)} main offset={[0, 1.6, 4]} span={[0.1, 0.9]} anchor={[0, 0.3, 0.7]}>
        <Solid geo={B.absUnit} finish="plastic" />
      </Part>
      <Part id={brake(33)} main offset={[0, 2, 2]} span={[0.1, 0.9]} anchor={[0.27, 0.24, 0.5]}>
        <Valves row="inlet" />
      </Part>
      <Part id={brake(34)} main offset={[0, 1.1, 2]} span={[0.1, 0.9]} anchor={[-0.27, -0.22, 0.5]}>
        <Valves row="outlet" />
      </Part>
      <Part id={brake(35)} main offset={[0, 1.6, -1.4]} span={[0.1, 0.9]} anchor={[0, 0.2, -0.95]}>
        <Solid geo={B.absMotor.can} finish="blackSteel" />
        <Move by={(g) => g.rotation.set(0, 0, rig.pumpSpin)}>
          <Solid geo={B.absMotor.shaft} finish="steel" />
        </Move>
      </Part>
      <Part id={brake(36)} main offset={[0, 3.1, 0.6]} span={[0.1, 0.9]} anchor={[-0.42, 0, 0.02]}>
        <Solid geo={B.returnPump.bodies} finish="bronze" />
        {[0, Math.PI].map((side) => (
          <group key={side} rotation-z={side}>
            <Move by={(g) => g.position.setX(0.03 * Math.cos(rig.pumpSpin - side))}>
              <Solid geo={B.returnPump.piston} finish="chrome" />
            </Move>
          </group>
        ))}
      </Part>
    </group>
  );
}

/**
 * Freinage porté par la caisse : commande, assistance, bloc ABS et canalisations.
 * Les freins de roue restent dans `Corner` et `RearAxle`, où ils suivent la suspension.
 */
export function Brakes() {
  const group = useRef<Group>(null);
  useFrame(() => group.current?.position.setY(chassisLift()));
  return (
    <group ref={group}>
      <Part id={brake(1)} main offset={[0, 0.4, -2.6]} span={[0.1, 0.9]} anchor={[2.4, 1.3, -5.4]}>
        <Solid geo={B.pedalBox} finish="body" />
        <group position={pos(BPT.pedalPivot)}>
          <Move by={(g) => g.rotation.set(rig.pedal.angle, 0, 0)}>
            <Solid geo={B.pedal.arm} finish="blackSteel" />
            <Solid geo={B.pedal.pad} finish="rubber" />
          </Move>
        </group>
      </Part>
      <Part id={brake(2)} main offset={[0, 1, -1.2]} span={[0.1, 0.9]} anchor={[2.4, 4.3, -4.2]}>
        <Move
          by={(g) => {
            g.position.set(BPT.rodTip.x, BPT.rodTip.y, BPT.rodTip.z + travel());
            g.rotation.set(rig.pedal.tilt, 0, 0);
          }}
        >
          <Solid geo={B.pushRod} finish="zinc" />
        </Move>
      </Part>
      <Booster />
      <Part id={brake(7)} main offset={[-0.7, 2.2, 1.6]} span={[0.1, 0.9]} anchor={[1.88, 4.85, -1.3]}>
        <Solid geo={B.checkValve} finish="plastic" />
      </Part>
      <Part id={brake(6)} main offset={[-1, 2.9, 1.6]} span={[0.1, 0.9]} anchor={[1, 5.2, 0.1]}>
        <Solid geo={B.vacuumHose} finish="rubber" />
      </Part>
      <Part id={brake(5)} main offset={[-1.6, 1.6, 2]} span={[0.1, 0.9]} anchor={[0.1, 4.6, 1.2]}>
        <Solid geo={B.pump.body} finish="aluminium" />
        <Solid geo={B.pump.drive} finish="steel" />
        <Solid geo={B.pump.cover} finish="zinc" />
      </Part>
      <AbsUnit />
      <Part id={brake(10)} main offset={[0, -1.3, 0]} span={[0.1, 0.9]} anchor={[3.3, -0.7, -8]}>
        <Solid geo={B.lines.feed1} finish="brakeLine" live={FEEDS[0]} />
        <Solid geo={B.lines.feed2} finish="brakeLine" live={FEEDS[1]} />
        {WHEELS.map((w) => (
          <Solid key={w} geo={B.lines[w]} finish="brakeLine" live={LIVE[w]} />
        ))}
        <Solid geo={B.lineTabs} finish="zinc" />
      </Part>
    </group>
  );
}
