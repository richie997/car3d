"use client";

import { useFrame } from "@react-three/fiber";
import { useContext, useEffect, useMemo, useRef } from "react";
import type { Group } from "three";
import type { Wheel } from "@/lib/brakes";
import { brake, rear } from "@/lib/parts";
import { REAR_Z, RPT } from "@/lib/rear";
import { useWorkshop } from "@/lib/store";
import { DROP } from "@/lib/structure";
import * as K from "./brakeGeometry";
import { Hose, pressureOf } from "./Brakes";
import type { P3 } from "./builders";
import { discHoles, rim, rimBolts, rimCap, tyre } from "./geometry";
import { Part, SideContext, Solid, Spin, WheelContext } from "./Part";
import * as R from "./rearGeometry";
import { rig } from "./rig";

const pos = (p: { x: number; y: number; z: number }): P3 => [p.x, p.y, p.z];
const neg = (p: { x: number; y: number; z: number }): P3 => [-p.x, -p.y, -p.z];
const [PIVOT_Y, PIVOT_Z] = R.SHOE_PIVOT;
const LEVER_TURN = 0.11;
const HANDLE_TURN = 0.3;
/** Éléments fixés à la caisse : ils ne descendent pas avec l'essieu dans l'éclaté de structure. */
const BODY = { structure: [0, DROP, 0] as P3 };
/** Écart des pièces de roue dans l'éclaté de freinage, du bras vers l'extérieur. */
const out = (x: number, y = 0) => ({ freinage: [x, y, 0] as P3 });

/** Déplacement longitudinal d'un point de la mâchoire situé à la hauteur y. */
const openAt = (y: number, turn: number) => (y - PIVOT_Y) * turn;

/** Frein à tambour, dessiné dans le repère de la roue. */
function DrumBrake() {
  const wheel = useContext(WheelContext);
  const shoeF = useRef<Group>(null);
  const shoeR = useRef<Group>(null);
  const liningF = useRef<Group>(null);
  const liningR = useRef<Group>(null);
  const adjusting = useRef<Group>(null);
  const pistonF = useRef<Group>(null);
  const pistonR = useRef<Group>(null);
  const springTop = useRef<Group>(null);
  const springLow = useRef<Group>(null);
  const strut = useRef<Group>(null);
  const star = useRef<Group>(null);
  const lever = useRef<Group>(null);
  const cable = useRef<Group>(null);

  const [upper, lower] = useMemo(() => [R.makeReturn(), R.makeReturn()], []);
  useEffect(
    () => () => {
      upper.dispose();
      lower.dispose();
    },
    [upper, lower],
  );

  useFrame(() => {
    const line = rig.line[wheel];
    const turn = Math.max(line, rig.park) * R.SHOE_OPEN;
    shoeF.current?.rotation.set(turn, 0, 0);
    shoeR.current?.rotation.set(-turn, 0, 0);
    liningF.current?.rotation.set(turn, 0, 0);
    liningR.current?.rotation.set(-turn, 0, 0);

    // Le cylindre ne pousse que pendant un freinage hydraulique.
    const push = openAt(0.83, line * R.SHOE_OPEN);
    pistonF.current?.position.setZ(push);
    pistonR.current?.position.setZ(-push);

    for (const [coil, group, at] of [
      [upper, springTop, R.RETURN.top],
      [lower, springLow, R.RETURN.low],
    ] as const) {
      const length = at.length + 2 * openAt(at.y, turn);
      coil.setLength(length);
      group.current?.position.set(R.RETURN.x, at.y, length / 2);
    }

    strut.current?.position.setZ(openAt(0.555, turn));
    adjusting.current?.position.setZ(openAt(0.555, turn));
    star.current?.rotation.set(0, 0, line * 0.45);
    // Le levier bascule en plus de suivre sa mâchoire : son extrémité basse part vers l'avant.
    lever.current?.rotation.set(-rig.park * LEVER_TURN, 0, 0);
    cable.current?.position.setZ(rig.park * 0.13);
  });

  return (
    <>
      <Part id={rear(15)} main offset={[1.1, 0, 0]} also={out(1)} span={[0.1, 0.8]} anchor={[-0.6, 0.85, -0.8]}>
        <Solid geo={R.backing} finish="blackSteel" />
      </Part>
      <Part id={rear(17)} main offset={[1.7, 1.1, 0]} also={out(1.7, 1.2)} span={[0.1, 0.8]} anchor={[-0.17, 0.95, 0]}>
        <Solid geo={R.cylinder} finish="aluminium" />
        <Solid geo={R.boots} finish="rubber" />
        <group ref={pistonF}>
          <Solid geo={R.pistons.front} finish="chrome" />
        </group>
        <group ref={pistonR}>
          <Solid geo={R.pistons.rear} finish="chrome" />
        </group>
      </Part>
      <Part id={rear(16)} main offset={[1.9, 0, 0]} also={out(2)} span={[0.1, 0.8]} anchor={[0, 0.1, -1.02]}>
        <group ref={shoeF} position={[0, PIVOT_Y, PIVOT_Z]}>
          <group position={[0, -PIVOT_Y, -PIVOT_Z]}>
            <Solid geo={R.shoes.front.steel} finish="zinc" />
          </group>
        </group>
        <group ref={shoeR} position={[0, PIVOT_Y, -PIVOT_Z]}>
          <group position={[0, -PIVOT_Y, PIVOT_Z]}>
            <Solid geo={R.shoes.rear.steel} finish="zinc" />
          </group>
        </group>
      </Part>
      {/* FR-23 : portées par les mâchoires, séparées seulement dans l'onglet Freinage */}
      <Part id={brake(23)} main channel="arriere" offset={[1.9, 0, 0]} also={out(2.8)} span={[0.1, 0.8]} anchor={[0, -0.3, 1]}>
        <group ref={liningF} position={[0, PIVOT_Y, PIVOT_Z]}>
          <group position={[0, -PIVOT_Y, -PIVOT_Z]}>
            <Solid geo={R.shoes.front.lining} finish="lining" />
          </group>
        </group>
        <group ref={liningR} position={[0, PIVOT_Y, -PIVOT_Z]}>
          <group position={[0, -PIVOT_Y, PIVOT_Z]}>
            <Solid geo={R.shoes.rear.lining} finish="lining" />
          </group>
        </group>
      </Part>
      <Part id={brake(26)} main channel="arriere" offset={[1.5, 0, 0]} also={out(1.5)} span={[0.1, 0.8]} anchor={[0, 0, 0.86]}>
        <Solid geo={K.holdDowns} finish="zinc" />
      </Part>
      <Part id={brake(12)} channel="arriere" offset={[1.7, 1.1, 0]} also={out(1.7, 1.9)} span={[0.1, 0.8]} anchor={[-0.76, 1.02, 0.1]}>
        <Solid geo={K.rearBleeder} finish="zinc" />
        <Solid geo={K.rearBleederCap} finish="rubber" />
      </Part>
      <Part id={brake(41)} main channel="arriere" offset={[1.9, 0, 0]} also={out(2, -0.9)} span={[0.1, 0.8]} anchor={[-0.23, -0.3, -0.6]}>
        <group ref={lever} position={R.PARK_PIVOT}>
          <Solid geo={R.parkLever} finish="steel" />
        </group>
      </Part>
      <Part id={rear(20)} offset={[1.9, 0, 0]} also={out(1.4, -1.1)} span={[0.1, 0.8]} anchor={[-0.3, -0.6, 0]}>
        <group ref={cable}>
          <Solid geo={R.parkInner} finish="steel" />
        </group>
        <Solid geo={R.parkFerrule} finish="plastic" />
      </Part>
      <Part id={brake(28)} main channel="arriere" offset={[2.5, 0.9, 0]} also={out(2.4, 0.8)} span={[0.1, 0.8]} anchor={[-0.17, 0.56, -0.3]}>
        <group ref={strut}>
          <Solid geo={R.adjuster.strut} finish="steel" />
        </group>
      </Part>
      <Part id={rear(19)} main offset={[2.5, 0.9, 0]} also={out(2.4, 1.6)} span={[0.1, 0.8]} anchor={[-0.1, 0.56, 0.24]}>
        <group ref={adjusting}>
          <Solid geo={R.adjuster.lever} finish="bronze" />
          <group ref={star} position={R.adjuster.wheelAt}>
            <Solid geo={R.adjuster.wheel} finish="zinc" />
          </group>
        </group>
      </Part>
      <Part id={rear(18)} main offset={[2.9, 0, 0]} also={out(3.3)} span={[0.1, 0.8]} anchor={[-0.24, -0.7, 0.1]}>
        <group ref={springTop} rotation-x={Math.PI / 2}>
          <Solid geo={upper} finish="spring" />
        </group>
        <group ref={springLow} rotation-x={Math.PI / 2}>
          <Solid geo={lower} finish="spring" />
        </group>
      </Part>
      <Part id={rear(14)} main offset={[5.4, 0, 0]} also={out(5.6)} span={[0.05, 0.75]} anchor={[0.1, 0.95, -0.76]}>
        <Spin>
          <Solid geo={R.drum} finish="brakeIron" clip />
          <Solid geo={discHoles} finish="hole" clip />
        </Spin>
      </Part>
    </>
  );
}

/** Un côté de l'essieu, toujours décrit à gauche puis affiché en miroir. */
function RearCorner({ side }: { side: "left" | "right" }) {
  const pose = side === "left" ? rig.rearLeft : rig.rearRight;
  const at: Wheel = side === "left" ? "rl" : "rr";
  const live = useMemo(() => pressureOf(at), [at]);
  const arm = useRef<Group>(null);
  const damperBody = useRef<Group>(null);
  const damperRod = useRef<Group>(null);
  const bump = useRef<Group>(null);
  const spring = useMemo(() => R.makeSpring(), []);
  useEffect(() => () => spring.dispose(), [spring]);

  useFrame(() => {
    arm.current?.rotation.set(pose.angle, 0, 0);
    spring.setLength(pose.spring, pose.drift, pose.angle);

    damperBody.current?.position.copy(pose.damperLow);
    damperBody.current?.quaternion.copy(pose.damper);
    damperRod.current?.quaternion.copy(pose.damper);

    // La butée ne se déforme qu'une fois touchée par le plot de l'assise basse.
    const room = pose.spring + R.BUMP.top - R.PAD_TOP;
    const squash = Math.min(1, room / R.BUMP.length);
    const swell = 1 + (1 - squash) * 0.4;
    bump.current?.scale.set(swell, squash, swell);
  });

  return (
    <WheelContext.Provider value={at}>
    <SideContext.Provider value={side}>
      <group scale={side === "left" ? 1 : [-1, 1, 1]}>
        {/* Fixations liées à la caisse */}
        <group position={pos(RPT.pivot)}>
          <Part id={rear(3)} main offset={[0, 0, 1.7]} span={[0.1, 0.8]} anchor={[0.3, 0.36, 0.2]}>
            <Solid geo={R.bush.rubber} finish="rubber" />
            <Solid geo={R.bush.sleeve} finish="steel" />
          </Part>
          <Part id={rear(11)} main offset={[0, 2.4, 1.7]} also={{ structure: [0, DROP - 3.4, 0] }} span={[0.2, 0.9]} anchor={[0.6, 0.6, 0.3]}>
            <Solid geo={R.bracket} finish="castIron" />
          </Part>
          <Part id={rear(12)} main offset={[0, 1.1, 1.7]} span={[0.15, 0.85]} anchor={[0.72, 0, 0.1]}>
            <Solid geo={R.pivotBolt} finish="zinc" />
          </Part>
          <Part id={rear(12)} offset={[0, 4, 1.7]} also={{ structure: [0, DROP - 3.9, 0] }} span={[0.2, 0.9]} anchor={[0.5, 1.1, 0.7]}>
            <Solid geo={R.bracketBolts} finish="zinc" />
          </Part>
        </group>

        <group position={pos(RPT.seatTop)}>
          <Part id={rear(6)} main offset={[0, 5.4, 0]} span={[0.25, 0.9]} anchor={[0.6, 0.1, 0.3]}>
            <Solid geo={R.seatTop.cup} finish="blackSteel" />
            <Solid geo={R.seatTop.rubber} finish="rubber" />
          </Part>
          <Part id={rear(10)} main offset={[0, 4, 0]} span={[0.25, 0.9]} anchor={[0, -0.5, 0.22]}>
            <group ref={bump} position={[0, R.BUMP.top, 0]}>
              <Solid geo={R.bump} finish="foam" />
            </group>
          </Part>
          <Part id={rear(5)} main offset={[0, 2.2, 0]} span={[0.25, 0.9]} anchor={[0.35, -0.95, 0.4]}>
            <Solid geo={spring} finish="spring" />
          </Part>
        </group>

        <Part id={rear(4)} main offset={[0, 1.6, -3.2]} span={[0.2, 0.85]} anchor={[5.35, 1.1, -1.65]}>
          <group ref={damperBody} position={pos(RPT.damperLow)}>
            <Solid geo={R.damper.body} finish="blackSteel" />
          </group>
          <group ref={damperRod} position={pos(RPT.damperTop)}>
            <Solid geo={R.damper.rod} finish="chrome" />
            <Solid geo={R.damper.shield} finish="blackSteel" />
          </group>
        </Part>
        <group position={pos(RPT.damperTop)}>
          <Part id={rear(13)} main offset={[0, 3.4, -3.2]} span={[0.2, 0.9]} anchor={[0.38, 0.05, 0]}>
            <Solid geo={R.damperBolt.metal} finish="zinc" />
            <Solid geo={R.damperBolt.rubber} finish="rubber" />
            <Solid geo={R.damperBracket} finish="castIron" />
          </Part>
        </group>

        {/* Tronçons de câble fixés à la caisse */}
        <Part id={rear(21)} offset={[0, 1.3, -1.4]} also={BODY} span={[0.2, 0.8]} anchor={[3.6, 0.3, 5]}>
          <Solid geo={R.sensor.bodyCable} finish="plastic" />
        </Part>
        <Part id={rear(20)} offset={[0, -1.5, 0]} also={BODY} span={[0.2, 0.8]} anchor={[2.8, 0.05, 5.5]}>
          <Solid geo={R.parkBodyCable} finish="plastic" />
          <Solid geo={R.parkStop} finish="zinc" />
        </Part>

        {/* Flexible : franchit l'articulation entre la caisse et le bras */}
        <Part id={brake(11)} channel="arriere" offset={[0, 1.3, -1.4]} also={{ freinage: [0, 1, 0] }} span={[0.2, 0.8]} anchor={[3.8, 0.9, 4.6]}>
          <Hose />
        </Part>

        {/* Ensemble mobile autour de l'axe des silentblocs */}
        <group ref={arm} position={pos(RPT.pivot)}>
          <group position={neg(RPT.pivot)}>
            <Part id={rear(2)} main offset={[0, 0, 0]} anchor={[4.95, 0.42, 1.4]}>
              <Solid geo={R.arm} finish="axle" />
            </Part>
            <group position={pos(RPT.seatLow)}>
              <Part id={rear(6)} offset={[0, 0, 0]} anchor={[0, 0, 0.6]}>
                <Solid geo={R.seatLow} finish="blackSteel" />
              </Part>
            </group>
            <group position={pos(RPT.damperLow)}>
              <Part id={rear(13)} offset={[0, 0, -3.2]} span={[0.2, 0.85]} anchor={[0.35, 0, 0]}>
                <Solid geo={R.damperBolt.metal} finish="zinc" />
                <Solid geo={R.damperBolt.rubber} finish="rubber" />
              </Part>
            </group>
            <Part id={rear(20)} offset={[0, -1.5, 0]} span={[0.2, 0.8]} anchor={[5, -0.36, 2]}>
              <Solid geo={R.parkArmCable} finish="plastic" />
            </Part>
            <Part id={brake(10)} channel="arriere" offset={[0, 1.3, -1.4]} also={{ freinage: [0, 1, 0] }} span={[0.2, 0.8]} anchor={[5.1, 0.6, 1]}>
              <Solid geo={K.armLine} finish="brakeLine" live={live} />
            </Part>
            <Part id={rear(21)} main offset={[0, 1.3, -1.4]} span={[0.2, 0.8]} anchor={[5.98, 0.5, -0.35]}>
              <Solid geo={R.sensor.body} finish="plastic" position={pos(RPT.wheel)} />
              <Solid geo={R.sensor.armCable} finish="plastic" />
            </Part>

            <group position={pos(RPT.wheel)}>
              <Part id={rear(7)} main offset={[0.5, 0, 0]} also={out(0.5)} span={[0.1, 0.8]} anchor={[0.3, 0, -0.05]}>
                <Solid geo={R.spindle} finish="steel" />
                <Solid geo={R.spindleBolts} finish="zinc" />
              </Part>
              <DrumBrake />
              <Part id={rear(22)} main offset={[3.4, 0, 0]} also={out(3.8)} span={[0.1, 0.8]} anchor={[-0.46, -0.3, -0.5]}>
                <Spin>
                  <Solid geo={R.encoder} finish="bronze" clip />
                </Spin>
              </Part>
              <Part id={rear(9)} main offset={[3.9, 0, 0]} also={out(4.2)} span={[0.1, 0.8]} anchor={[0.1, 0.3, 0]}>
                <Solid geo={R.bearing.inner} finish="steel" clip />
                <Spin>
                  <Solid geo={R.bearing.outer} finish="steel" clip />
                  <Solid geo={R.bearing.balls} finish="chrome" clip />
                </Spin>
              </Part>
              <Part id={rear(8)} main offset={[4.5, 0, 0]} also={out(4.7)} span={[0.1, 0.8]} anchor={[0.2, -0.6, 0]}>
                <Spin>
                  <Solid geo={R.hub} finish="castIron" clip />
                </Spin>
              </Part>
              <Part id={rear(23)} main offset={[7.2, 0, 0]} also={out(7.4)} span={[0, 0.65]} anchor={[0.6, 0.75, -0.9]}>
                <Spin>
                  <Solid geo={rim} finish="alloy" />
                  <Solid geo={rimCap} finish="blackSteel" />
                  <Solid geo={rimBolts} finish="zinc" />
                </Spin>
              </Part>
              <Part id={rear(24)} main offset={[9.6, 0, 0]} also={out(9.8)} span={[0, 0.6]} anchor={[0.6, 1.9, -2]}>
                <Spin>
                  <Solid geo={tyre} finish="tyre" />
                </Spin>
              </Part>
            </group>
          </group>
        </group>
      </group>
    </SideContext.Provider>
    </WheelContext.Provider>
  );
}

/** Bosse qui défile sous la roue arrière gauche. */
function Hump() {
  const ref = useRef<Group>(null);
  const active = useWorkshop((s) => s.anim === "bosse");
  useFrame(() => ref.current?.position.setZ(rig.hump));
  if (!active) return null;
  return (
    <group ref={ref} position={[RPT.wheel.x, -2.91, 0]}>
      <mesh geometry={R.hump} receiveShadow castShadow raycast={() => null}>
        <meshStandardMaterial color="#8d9aa4" roughness={0.95} metalness={0} />
      </mesh>
    </group>
  );
}

export function RearAxle() {
  const beam = useMemo(() => R.makeBeam(), []);
  useEffect(() => () => beam.dispose(), [beam]);
  const pull = useRef<Group>(null);
  const pull2 = useRef<Group>(null);
  const pawl = useRef<Group>(null);
  const handle = useRef<Group>(null);

  useFrame(() => {
    beam.twist(rig.rearLeft.angle, rig.rearRight.angle);
    pull.current?.position.setZ(rig.park * 0.26);
    pull2.current?.position.setZ(rig.park * 0.26);
    // Le cliquet tourne avec le levier et saute légèrement d'un cran à l'autre.
    pawl.current?.rotation.set(-rig.park * HANDLE_TURN + 0.02 * Math.abs(Math.sin(rig.park * 13)), 0, 0);
    handle.current?.rotation.set(-rig.park * HANDLE_TURN, 0, 0);
  });

  return (
    <group position={[0, 0, REAR_Z]}>
      <Part id={rear(1)} main offset={[0, 0, 0]} anchor={[0, 0.68, 2.7]}>
        <Solid geo={beam} finish="axle" vertexColors />
      </Part>
      {/* AR-20 = FR-39 : câbles. Levier, cliquet et palonnier ont leur propre repère de freinage. */}
      <Part id={rear(20)} main offset={[0, -1.5, 0]} also={BODY} span={[0.2, 0.8]} anchor={[0.45, -0.05, 7.9]}>
        <group ref={pull}>
          <Solid geo={R.parkPull} finish="steel" />
        </group>
      </Part>
      <Part id={brake(40)} main channel="arriere" offset={[0, -1.5, 0]} also={{ ...BODY, freinage: [0, 0, 1.2] }} span={[0.2, 0.8]} anchor={[0, 0, 8.5]}>
        <group ref={pull2}>
          <Solid geo={R.equaliser} finish="zinc" />
        </group>
      </Part>
      <Part id={brake(37)} main channel="arriere" offset={[0, -1.5, 0]} also={{ ...BODY, freinage: [0, 1.8, 1.6] }} span={[0.2, 0.8]} anchor={[0, 1.4, 12.6]}>
        <group ref={handle} position={R.HANDLE}>
          <Solid geo={R.handle} finish="blackSteel" />
          <Solid geo={R.handleGrip} finish="plastic" />
        </group>
      </Part>
      <Part id={brake(38)} main channel="arriere" offset={[0, -1.5, 0]} also={{ ...BODY, freinage: [0.9, 1.1, 1.6] }} span={[0.2, 0.8]} anchor={[0.15, 1.35, 11.1]}>
        <group position={R.HANDLE}>
          <Solid geo={K.ratchet.sector} finish="zinc" />
          <group ref={pawl}>
            <Solid geo={K.ratchet.pawl} finish="bronze" />
          </group>
        </group>
      </Part>
      <RearCorner side="left" />
      <RearCorner side="right" />
      <Hump />
    </group>
  );
}
