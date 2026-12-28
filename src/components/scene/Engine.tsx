"use client";

import { useFrame } from "@react-three/fiber";
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { type BufferGeometry, Color, type InstancedMesh, type Mesh, type MeshStandardMaterial, Object3D } from "three";
import { BELT, CAM, CHAIN, CHAIN_X, chainLoop, CRANK, CYLINDERS, ENGINE_AT, geared, liftOf, type Loop, phaseOf, slider, strokeOf, TILT, type Valve } from "@/lib/engine";
import { motor } from "@/lib/parts";
import { useWorkshop } from "@/lib/store";
import { box, CoilGeometry, type P3, rod } from "./builders";
import { Rot } from "./Driveline";
import * as E from "./engineGeometry";
import { Move, Part, Solid } from "./Part";
import { rig } from "./rig";

const crank = () => rig.drive.engine;
const cam = () => rig.drive.engine / 2;
export const CAM_AT: P3 = [0, CAM.y, 0];

/** Repère du moteur, incliné vers l'arrière, à l'intérieur du véhicule. */
export const InEngine = ({ children }: { children: ReactNode }) => (
  <group position={ENGINE_AT} rotation-x={-TILT}>
    {children}
  </group>
);

const dummy = new Object3D();
/** Petits blocs qui défilent sur une boucle : dents de courroie, maillons de chaîne. */
export function Beads({ loop, x, count, size, color, mark = 0, travel }: { loop: Loop; x: number; count: number; size: P3; color: string; mark?: number; travel: () => number }) {
  const ref = useRef<InstancedMesh>(null);
  const geo = useMemo(() => box(...size, [0, 0, 0], 0.005), [size]);
  useEffect(() => () => geo.dispose(), [geo]);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const [plain, white] = [new Color(color), new Color("#f4f1e6")];
    for (let i = 0; i < count; i++) mesh.setColorAt(i, mark && i % mark === 0 ? white : plain);
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count, color, mark]);
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    for (let i = 0; i < count; i++) {
      const { p, t } = loop.at((i / count) * loop.length - travel());
      dummy.position.set(x, p[1], p[0]);
      dummy.rotation.set(Math.atan2(-t[1], t[0]), 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, count]} frustumCulled={false} raycast={() => null}>
      <meshStandardMaterial roughness={0.7} />
    </instancedMesh>
  );
}

/** Déplacements propres à l'éclaté de transmission : le moteur s'écarte d'un bloc vers la droite. */
const ASIDE = { transmission: [-5, 2.84, 1.6] as P3 };

const STROKE_COLORS = ["#5aa9dc", "#8a6fd0", "#e8541a", "#8d8f92"];
const gas = rod([0, 0, 0], [0, 1, 0], CRANK.bore - 0.012, CRANK.bore - 0.012, 32);

/** Gaz enfermés au-dessus d'un piston, teintés selon le temps du cycle. */
function Gas({ i }: { i: number }) {
  const ref = useRef<Mesh>(null);
  const on = useWorkshop((s) => (s.anim === "cycle" || s.anim === "injection") && s.isolated === null && (s.focus === "moteur" || s.section !== null || s.focus === "injection"));
  const colors = useMemo(() => STROKE_COLORS.map((c) => new Color(c)), []);
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const crown = slider(crank(), i).pin + CRANK.crown;
    mesh.position.y = crown;
    mesh.scale.y = Math.max(0.01, CRANK.deck + 0.03 - crown);
    const stroke = strokeOf(crank(), i);
    const material = mesh.material as MeshStandardMaterial;
    material.color.copy(colors[stroke]);
    // La couleur pâlit à mesure que le volume grandit.
    material.opacity = 0.3 + 0.35 * (1 - mesh.scale.y / 0.85);
  });
  if (!on) return null;
  return (
    <mesh ref={ref} geometry={gas} position-x={CYLINDERS[i]} raycast={() => null} renderOrder={5}>
      <meshStandardMaterial transparent depthWrite={false} opacity={0.4} emissive="#ffffff" emissiveIntensity={0.05} />
    </mesh>
  );
}

const ROD_OUT: P3 = [0, 2, 3.4];
function Piston({ i }: { i: number }) {
  const main = i === 0;
  const x = CYLINDERS[i];
  const onPin = (g: Object3D) => {
    const s = slider(crank(), i);
    g.position.set(x, s.y, s.z);
    g.rotation.set(s.tilt, 0, 0);
  };
  const onWrist = (g: Object3D) => g.position.set(x, slider(crank(), i).pin, 0);
  const at = (y: number, z = 0): P3 => [x, y, z];
  return (
    <>
      <Part id={motor(9)} main={main} offset={ROD_OUT} anchor={at(1.1, 0.1)}>
        <Move by={onPin}><Solid geo={E.conrod} finish="steel" clip /></Move>
      </Part>
      <Part id={motor(10)} main={main} offset={[0, 1.2, 3.4]} anchor={at(0.1, 0.1)}>
        <Move by={onPin}><Solid geo={E.rodCap} finish="steel" clip /></Move>
      </Part>
      <Part id={motor(11)} main={main} offset={[0, 1.6, 3.4]} anchor={at(0.4, 0.1)}>
        <Move by={onPin}><Solid geo={E.rodShells} finish="bronze" clip /></Move>
      </Part>
      <Part id={motor(12)} main={main} offset={[0, 3.2, 3.4]} anchor={at(2.05, 0.2)}>
        <Move by={onWrist}><Solid geo={E.piston} finish="aluminium" clip /></Move>
      </Part>
      <Part id={motor(13)} main={main} offset={[0, 2.7, 4.2]} anchor={at(1.74)}>
        <Move by={onWrist}><Solid geo={E.wristPin} finish="chrome" clip /></Move>
      </Part>
      <Part id={motor(14)} main={main} offset={[0, 3.75, 3.4]} anchor={at(2, 0.3)}>
        <Move by={onWrist}><Solid geo={E.pistonRings} finish="castIron" clip /></Move>
      </Part>
      <Gas i={i} />
    </>
  );
}

function ValveSet({ i, kind }: { i: number; kind: Valve }) {
  const main = i === 0 && kind === "inlet";
  const x = CYLINDERS[i] + (kind === "inlet" ? -E.VALVE_X : E.VALVE_X);
  const spring = useMemo(() => new CoilGeometry(0.086, 0.013, 5, 100, 7), []);
  useEffect(() => () => spring.dispose(), [spring]);
  const lift = () => liftOf(crank(), i, kind);
  useFrame(() => spring.setLength(E.SPRING.top - E.SPRING.seat - lift()));
  const sink = (g: Object3D) => g.position.set(x, -lift(), 0);
  return (
    <>
      <Part id={motor(kind === "inlet" ? 21 : 22)} main={i === 0} offset={[0, 4.6, 1.8]} anchor={[x, 2.5, 0]}>
        <Move by={sink}><Solid geo={kind === "inlet" ? E.inletValve : E.exhaustValve} finish={kind === "inlet" ? "steel" : "bronze"} clip /></Move>
      </Part>
      <Part id={motor(24)} main={main} offset={[0, 5.3, 1.8]} anchor={[x, 2.8, 0.09]}>
        <Move by={(g) => g.position.set(x, E.SPRING.top - lift(), 0)}><Solid geo={spring} finish="spring" clip /></Move>
      </Part>
      <Part id={motor(25)} main={main} offset={[0, 5.6, 1.8]} anchor={[x, 2.95, 0.05]}>
        <Move by={sink}><Solid geo={E.retainer} finish="zinc" clip /></Move>
      </Part>
      <Part id={motor(26)} main={main} offset={[0, 6, 1.8]} anchor={[x, 3.05, 0.1]}>
        <Move by={sink}><Solid geo={E.tappet} finish="chrome" clip /></Move>
      </Part>
    </>
  );
}

const oilPumpAngle = () => geared(crank(), CHAIN.crank, CHAIN.pump);
const LINK: P3 = [0.05, 0.035, 0.05];

export function Engine() {
  return (
    <InEngine>
      <Part id={motor(1)} main offset={[0, 3.4, 0]} also={ASIDE} anchor={[-1.6, 1.6, 0.62]}>
        <Solid geo={E.block} finish="castIron" clip />
      </Part>
      <Part id={motor(2)} main offset={[0, 1.2, 0]} anchor={[-0.86, -0.3, 0.2]}>
        <Solid geo={E.caps} finish="brakeIron" clip />
      </Part>
      <Part id={motor(3)} main offset={[0, 1.6, 0]} anchor={[-1.58, 0.26, 0]}>
        <Solid geo={E.mainShells} finish="bronze" clip />
      </Part>
      <Part id={motor(4)} main offset={[0, 1.6, -1.2]} anchor={[-1.5, 0.35, 0]}>
        <Solid geo={E.thrust} finish="brass" clip />
      </Part>
      {([[6, E.crank, "blackSteel"], [7, E.journals, "chrome"], [8, E.pins, "chrome"], [5, E.drillings, "huile"]] as const).map(([n, geo, finish]) => (
        <Part key={n} id={motor(n)} main offset={[0, 2.2, 0]} also={ASIDE} anchor={n === 8 ? [-0.5, 0.4, 0.2] : n === 5 ? [-0.3, 0.2, 0] : n === 7 ? [-2.3, 0.24, 0] : [-1.4, -0.3, 0]}>
          <Rot by={crank}>
            <Solid geo={geo as BufferGeometry} finish={finish} clip />
          </Rot>
        </Part>
      ))}
      {CYLINDERS.map((x, i) => (
        <group key={x}>
          <Piston i={i} />
          <ValveSet i={i} kind="inlet" />
          <ValveSet i={i} kind="exhaust" />
        </group>
      ))}
      <Part id={motor(16)} main offset={[0, 4.1, 0]} anchor={[-1.6, 2.17, 0.62]}>
        <Solid geo={E.headGasket} finish="gasket" clip />
      </Part>
      <Part id={motor(17)} main offset={[0, 5.1, 0]} also={ASIDE} anchor={[-1.6, 2.6, 0.62]}>
        <Solid geo={E.head} finish="aluminium" clip />
      </Part>
      <Part id={motor(18)} main offset={[0, 8, 0]} also={ASIDE} anchor={[-1.2, 3.68, 0]}>
        <Solid geo={E.headCover} finish="casing" clip />
      </Part>
      <group position={CAM_AT}>
        <Part id={motor(19)} main offset={[0, 7, 0]} anchor={[-1.94, 0.1, 0]}>
          <Rot by={cam}><Solid geo={E.camshaft} finish="steel" clip /></Rot>
        </Part>
        <Part id={motor(20)} main offset={[0, 7, 0]} anchor={[-0.65, 0.2, 0]}>
          <Rot by={cam}><Solid geo={E.lobes} finish="crown" clip /></Rot>
        </Part>
      </group>
      <Part id={motor(23)} main offset={[0, 4.9, 1.8]} anchor={[-0.65, 2.7, 0]}>
        <Solid geo={E.guides} finish="brass" clip />
      </Part>

      <Part id={motor(27)} main offset={[0, -0.4, 0]} also={ASIDE} anchor={[-1.6, -0.9, 0.84]}>
        <Solid geo={E.sump} finish="blackSteel" clip />
      </Part>
      <Part id={motor(28)} main offset={[0, -1.2, 0]} anchor={[-1.2, -1.25, -0.5]}>
        <Solid geo={E.drain} finish="zinc" clip />
      </Part>
      <Part id={motor(29)} main offset={[0, 0.3, 0]} anchor={[-2.25, -1, 0.05]}>
        <Solid geo={E.strainer} finish="zinc" clip />
      </Part>
      <Part id={motor(30)} main offset={[-0.9, 0.7, 0]} anchor={[-2.9, -0.55, 0.1]}>
        <Solid geo={E.oilPump} finish="aluminium" clip />
        {E.PUMP_GEARS.map((z, i) => (
          <group key={z} position={[0, CHAIN.pump.at[1], z]}>
            {/* Le second pignon tourne en sens inverse, décalé d'une demi-dent. */}
            <Rot by={() => (i ? Math.PI / 10 - oilPumpAngle() : oilPumpAngle())}>
              <Solid geo={E.pumpGear} finish="gear" clip />
              {i === 0 && <Solid geo={E.pumpShaft} finish="steel" />}
            </Rot>
          </group>
        ))}
      </Part>
      <Part id={motor(31)} main offset={[-1.7, 1.4, 0]} anchor={[CHAIN_X, -0.3, 0.16]}>
        <Rot by={crank}><Solid geo={E.chainCrank} finish="gear" /></Rot>
        <group position={[0, CHAIN.pump.at[1], CHAIN.pump.at[0]]}>
          <Rot by={oilPumpAngle}><Solid geo={E.chainPump} finish="gear" /></Rot>
        </group>
        <Solid geo={E.chainBand} finish="blackSteel" />
        <Beads loop={chainLoop} x={CHAIN_X} count={34} size={LINK} color="#8b9298" mark={6} travel={() => crank() * CHAIN.crank.r} />
      </Part>
      <Part id={motor(32)} main offset={[0, 3.4, 1.8]} anchor={[-0.4, 0.52, 0.5]}>
        <Solid geo={E.galleries} finish="huile" />
      </Part>
      <Part id={motor(33)} main offset={[0, 1.6, 2.4]} anchor={[-1.75, 0.4, 1.4]}>
        <Solid geo={E.oilFilter} finish="huile" clip />
        <Solid geo={E.filterBase} finish="aluminium" clip />
      </Part>
      <Part id={motor(36)} main offset={[-2.4, 1.6, 0]} anchor={[-3.21, 0.4, 0.5]}>
        <Solid geo={E.carrier} finish="aluminium" clip />
      </Part>
      <Part id={motor(34)} main offset={[-2.9, 2, 0]} anchor={[-3.22, 0.17, 0]}>
        <Solid geo={E.frontSeal} finish="rubber" clip />
      </Part>
      <Part id={motor(35)} main offset={[0.7, 2.2, 0]} anchor={[-0.03, 0.36, 0]}>
        <Solid geo={E.rearSeal} finish="rubber" clip />
      </Part>
      <Part id={motor(37)} main offset={[-3.4, 2.2, 0]} anchor={[-3.6, 0.3, 0]}>
        <Rot by={crank}><Solid geo={E.accessoryPulley} finish="castIron" clip /></Rot>
      </Part>
    </InEngine>
  );
}

/** Supports et biellette : ils relient le groupe motopropulseur à la caisse. */
export function EngineMounts() {
  return (
    <Part id={motor(38)} main offset={[0, 2.6, -2.2]} anchor={[-3.95, 2.7, 0.6]}>
      <Solid geo={E.mounts.metal} finish="aluminium" />
      <Solid geo={E.mounts.rubber} finish="rubber" />
    </Part>
  );
}

/** Début d'injection : quelques degrés avant le point mort haut de combustion, durée illustrative. */
export const injecting = (cylinder: number) => {
  const p = (phaseOf(rig.drive.engine, cylinder) * 180) / Math.PI;
  return p > 348 && p < 384 ? Math.sin(((p - 348) / 36) * Math.PI) : 0;
};
export const beltTravel = () => rig.drive.engine * BELT.crank.r;
