"use client";

import { useFrame } from "@react-three/fiber";
import { type ReactNode, useEffect, useMemo, useRef } from "react";
import { type Group, Quaternion, Vector3 } from "three";
import { AXES, BEVEL, CPT, type Forward, FORK, FORK_ANGLE, FORWARD, HALF, IDLER_TRAVEL, LINE, meshAngle, SLEEVE_TRAVEL, type Sleeve, STATION, TEETH } from "@/lib/driveline";
import { PT } from "@/lib/kinematics";
import { drive } from "@/lib/parts";
import { GaiterGeometry, type P3 } from "./builders";
import * as D from "./drivelineGeometry";
import { Move, Part, SideContext, Solid } from "./Part";
import { chassisLift, rig } from "./rig";

const axis = ([y, z]: readonly [number, number]): P3 => [0, y, z];
const INPUT = axis(AXES.input);
const OUTPUT = axis(AXES.output);
const IDLER = axis(AXES.idler);
const DIFF = axis(AXES.diff);

/** Rotation autour de X, lue à chaque image. */
export function Rot({ by, children }: { by: () => number; children: ReactNode }) {
  return <Move by={(g) => g.rotation.set(by(), 0, 0)}>{children}</Move>;
}
const engine = () => rig.drive.engine;
const input = () => rig.drive.input;
const output = () => rig.drive.output;
const crown = () => rig.drive.crown;

/** Les quatre pignons libres de l'arbre secondaire et celui de 5e restent en prise avec leur vis-à-vis. */
const free = Object.fromEntries(
  FORWARD.map((n) => [
    n,
    n === 5
      ? () => meshAngle(rig.drive.output, TEETH[5][1], TEETH[5][0], LINE.outputToInput)
      : () => meshAngle(rig.drive.input, TEETH[n][0], TEETH[n][1], LINE.inputToOutput),
  ]),
) as Record<Forward, () => number>;

/** Éclaté : la ligne moteur, embrayage, boîte se soulève et s'étire le long de X. */
const UP = 3.2;
const along = (x: number) => 2.7 + (x - 1.6) * 1.7;

function Clutch() {
  const diaphragm = useMemo(() => new D.DiaphragmGeometry(), []);
  useEffect(() => () => diaphragm.dispose(), [diaphragm]);
  useFrame(() => diaphragm.lean(rig.drive.clutch.slope));
  return (
    <>

      <group position={INPUT}>
        <Part id={drive(2)} main offset={[-3.6, UP, 0]} also={{ moteur: [1.5, 2.08, -0.71] }} anchor={[0.1, 1.15, 0]}>
          <Rot by={engine}>
            <Solid geo={D.flywheel} finish="castIron" clip />
            <Solid geo={D.ringGear} finish="gear" clip />
          </Rot>
        </Part>
        {/* TR-03 et TR-04 : les ressorts restent toujours avec le disque */}
        <Part id={drive(3)} main offset={[-2.6, UP, 0]} anchor={[0.25, 0.8, 0.5]}>
          <Move by={(g) => g.position.setX(rig.drive.clutch.disc)}>
            <Rot by={() => rig.drive.input + rig.drive.windup}>
              <Solid geo={D.disc.linings} finish="lining" clip />
              <Solid geo={D.disc.web} finish="steel" clip />
            </Rot>
            <Rot by={input}>
              <Solid geo={D.disc.hub} finish="zinc" clip />
            </Rot>
          </Move>
        </Part>
        <Part id={drive(4)} main offset={[-2.6, UP, 0]} anchor={[0.3, 0.42, 0]}>
          <Move by={(g) => g.position.setX(rig.drive.clutch.disc)}>
            <Rot by={() => rig.drive.input + rig.drive.windup / 2}>
              <Solid geo={D.springs} finish="spring" clip />
            </Rot>
          </Move>
        </Part>
        <Part id={drive(5)} main offset={[-1.6, UP, 0]} anchor={[0.45, 1.05, 0]}>
          <Rot by={engine}>
            <Move by={(g) => g.position.setX(rig.drive.clutch.lift)}>
              <Solid geo={D.pressurePlate} finish="brakeIron" clip />
            </Move>
            <Solid geo={D.clutchCover} finish="blackSteel" clip />
          </Rot>
        </Part>
        <Part id={drive(6)} main offset={[-0.8, UP, 0]} anchor={[0.55, 0.6, 0.3]}>
          <Rot by={engine}>
            <Solid geo={diaphragm} finish="spring" clip />
          </Rot>
        </Part>
        <Part id={drive(7)} main offset={[-0.2, UP, 0]} anchor={[0.78, 0.33, 0]}>
          <Move by={(g) => g.position.setX(-rig.drive.clutch.bearing)}>
            <Rot by={engine}>
              <Solid geo={D.releaseBearing.race} finish="chrome" clip />
              <Solid geo={D.releaseBearing.balls} finish="chrome" clip />
            </Rot>
            <group rotation-x={FORK_ANGLE}>
              <Solid geo={D.releaseBearing.sleeve} finish="bronze" clip />
            </group>
          </Move>
        </Part>
        <Part id={drive(8)} main offset={[0.45, UP, 0]} anchor={[0.68, -0.17, 0]}>
          <Solid geo={D.guide} finish="steel" clip />
        </Part>
        <group rotation-x={FORK_ANGLE}>
          <Part id={drive(9)} main offset={[0.3, 4.2, 1.3]} anchor={[FORK.x, FORK.pivot + 0.6, 0]}>
            <Move
              by={(g) => {
                g.position.set(FORK.x, FORK.pivot, 0);
                g.rotation.set(0, 0, -rig.drive.clutch.fork);
              }}
            >
              <Solid geo={D.releaseFork} finish="fork" clip />
            </Move>
          </Part>
          <Part id={drive(10)} main offset={[0.9, 3.6, 1.6]} anchor={[1.05, FORK.pivot, 0]}>
            <group position={[FORK.x, FORK.pivot, 0]}>
              <Solid geo={D.forkPivot} finish="chrome" clip />
            </group>
          </Part>
        </group>
      </group>
      {/* Extrémité du câble accrochée à la fourchette */}
      <Part id={drive(11)} offset={[0.6, 5.2, -1]} anchor={CPT.stop.toArray()}>
        <group position={[0, CPT.stop.y, CPT.stop.z]}>
          <Move
            by={(g) => {
              const x = FORK.x + rig.drive.clutch.cable;
              g.position.setX(x);
              g.scale.setX(CPT.stop.x - x);
            }}
          >
            <Solid geo={D.forkStrand} finish="steel" />
          </Move>
          <Move by={(g) => g.position.setX(FORK.x + rig.drive.clutch.cable)}>
            <Solid geo={D.forkFerrule} finish="copper" />
          </Move>
        </group>
      </Part>
      <Part id={drive(14)} main offset={[1.1, UP, 0]} anchor={[0.4, 2.57, 1.95]}>
        <Solid geo={D.bell} finish="aluminium" clip />
        <Solid geo={D.bellWall} finish="aluminium" clip />
        <Solid geo={D.cableStop} finish="zinc" />
      </Part>
    </>
  );
}

const HUBS: { key: Exclude<Sleeve, "reverse">; x: number; at: P3; spin: () => number; rings: number[] }[] = [
  { key: "low", x: STATION.low, at: OUTPUT, spin: output, rings: [-1, 1] },
  { key: "mid", x: STATION.mid, at: OUTPUT, spin: output, rings: [-1, 1] },
  { key: "high", x: STATION.high, at: INPUT, spin: input, rings: [-1] },
];
const FORKS: { key: Sleeve; x: number }[] = [...HUBS.map(({ key, x }) => ({ key, x })), { key: "reverse", x: STATION.reverse - IDLER_TRAVEL }];
const slide = (key: Sleeve) => rig.drive.sleeves[key] * (key === "reverse" ? IDLER_TRAVEL : SLEEVE_TRAVEL);
const LAY: P3 = [3.7, 1.7, 0.2];

function Gearbox() {
  return (
    <>
      <Part id={drive(15)} main offset={[2.6, 6.2, -0.4]} anchor={[2.6, 1.95, 1.4]}>
        <Solid geo={D.gearCase} finish="aluminium" clip />
      </Part>
      <Part id={drive(15)} offset={[7, UP, 0]} anchor={[3.4, 1.6, 1.8]}>
        <Solid geo={D.gearLid} finish="aluminium" clip />
      </Part>
      <group position={INPUT}>
        <Part id={drive(16)} main offset={[3.7, 4.7, 0.6]} anchor={[2.05, 0.12, 0]}>
          <Rot by={input}>
            <Solid geo={D.inputShaft} finish="steel" clip />
          </Rot>
        </Part>
        <Part id={drive(29)} main offset={[1.9, UP, 0]} anchor={[1.06, 0.15, 0]}>
          <Solid geo={D.inputSeal} finish="rubber" clip />
        </Part>
      </group>
      <Part id={drive(29)} offset={[6.4, UP, 0]} anchor={[3.06, 1.6, 2.5]}>
        <Solid geo={D.lidGasket} finish="copper" clip />
      </Part>
      <group position={OUTPUT}>
        <Part id={drive(17)} main offset={LAY} anchor={[2.36, 0.13, 0]}>
          <Rot by={output}>
            <Solid geo={D.outputShaft} finish="steel" clip />
          </Rot>
        </Part>
        {/* TR-32 : taillé dans l'arbre secondaire, il le suit toujours */}
        <Part id={drive(32)} main offset={LAY} anchor={[STATION.crown, 0.24, 0]}>
          <Rot by={output}>
            <Solid geo={D.attackPinion} finish="crown" clip />
          </Rot>
        </Part>
      </group>

      {FORWARD.map((n) => {
        const out: P3 = [along(STATION.gears[n]), UP, 0];
        const x = STATION.gears[n];
        return (
          <group key={n}>
            <group position={INPUT}>
              <Part id={drive(17 + n)} main offset={out} anchor={[x, TEETH[n][0] * 0.02, 0]}>
                <Rot by={n === 5 ? free[5] : input}>
                  <Solid geo={D.gears[n].input} finish="gear" clip />
                </Rot>
              </Part>
            </group>
            <group position={OUTPUT}>
              <Part id={drive(17 + n)} offset={out} anchor={[x, -TEETH[n][1] * 0.02, 0]}>
                <Rot by={n === 5 ? output : free[n]}>
                  <Solid geo={D.gears[n].output} finish="gear" clip />
                </Rot>
              </Part>
            </group>
          </group>
        );
      })}

      {/* TR-23 : le pignon intermédiaire coulisse entre les deux autres */}
      <group position={IDLER}>
        <Part id={drive(23)} main offset={[along(STATION.reverse), 4, 0.5]} anchor={[STATION.reverse, 0.2, 0]}>
          <Solid geo={D.reverse.axle} finish="steel" clip />
          <Move
            by={(g) => {
              g.position.setX(STATION.reverse - IDLER_TRAVEL + slide("reverse"));
              g.rotation.set(rig.drive.idler, 0, 0);
            }}
          >
            <Solid geo={D.reverse.idler} finish="brass" clip />
          </Move>
        </Part>
      </group>
      <group position={INPUT}>
        <Part id={drive(23)} offset={[along(STATION.reverse), UP, 0]} anchor={[STATION.reverse, 0.2, 0]}>
          <Rot by={input}>
            <Solid geo={D.reverse.input} finish="brass" clip />
          </Rot>
        </Part>
      </group>
      <group position={OUTPUT}>
        <Part id={drive(23)} offset={[along(STATION.reverse), UP, 0]} anchor={[STATION.reverse, -0.5, 0]}>
          <Rot by={output}>
            <Solid geo={D.reverse.output} finish="brass" clip />
          </Rot>
        </Part>
      </group>

      {HUBS.map(({ key, x, at, spin, rings }, i) => (
        <group key={key} position={at}>
          <Part id={drive(24)} main={i === 0} offset={[along(x), UP, 0]} anchor={[x, 0.27, 0]}>
            <Rot by={spin}>
              <Solid geo={D.synchro.hub} finish="zinc" clip position={[x, 0, 0]} />
            </Rot>
          </Part>
          <Part id={drive(25)} main={i === 0} offset={[along(x), UP - 0.7, 1.5]} anchor={[x, 0.34, 0]}>
            <Move by={(g) => g.position.setX(x + slide(key))}>
              <Rot by={spin}>
                <Solid geo={D.synchro.sleeve} finish="sleeve" clip />
              </Rot>
            </Move>
          </Part>
          {rings.map((dir) => (
            <Part key={dir} id={drive(26)} main={i === 0 && dir === -1} offset={[along(x) + dir * 0.18, UP, 0]} anchor={[x + dir * D.RING_AT, 0.28, 0]}>
              <Move by={(g) => g.position.setX(x + dir * (D.RING_AT + 0.004 * Math.max(0, dir * rig.drive.sleeves[key])))}>
                <group rotation-y={dir === 1 ? Math.PI : 0}>
                  <Solid geo={D.synchro.ring} finish="brass" clip />
                </group>
              </Move>
            </Part>
          ))}
        </group>
      ))}

      <Part id={drive(27)} main offset={[4.2, 5, -1.2]} anchor={[2.36, AXES.rail[0] + 0.1, AXES.rail[1]]}>
        <Solid geo={D.rail} finish="steel" clip />
        {FORKS.map(({ key, x }) => (
          <Move key={key} by={(g) => g.position.setX(x + slide(key))}>
            <Solid geo={D.selectors[key]} finish="fork" clip />
          </Move>
        ))}
      </Part>
      {D.boxBearings.map(({ axis: a, x, geo, shaft }, i) => (
        <group key={i} position={axis(a)}>
          <Part id={drive(28)} main={i === 0} offset={[x < 2 ? 2.2 : 5.9, UP, 0]} anchor={[x, 0.26, 0]}>
            <Solid geo={geo.rings} finish="steel" clip />
            <Rot by={() => (shaft === "input" ? rig.drive.input : rig.drive.output) * 0.4}>
              <Solid geo={geo.balls} finish="chrome" clip />
            </Rot>
          </Part>
        </group>
      ))}
    </>
  );
}

const BACK = -3.4;
const planetSpin = () => ((rig.drive.sideL - rig.drive.crown) * BEVEL.side) / BEVEL.planet;

function Differential() {
  return (
    <group position={DIFF}>
      <Part id={drive(33)} main offset={[-1.5, 0.6, BACK]} anchor={[STATION.crown, 0.94, 0]}>
        <Rot by={crown}>
          <Solid geo={D.crownWheel} finish="crown" clip />
        </Rot>
      </Part>
      <Part id={drive(34)} main offset={[0, 0.6, BACK]} anchor={[STATION.diff, 0.3, -0.38]}>
        <Rot by={crown}>
          <Solid geo={D.diffCase} finish="castIron" clip />
        </Rot>
      </Part>
      <Part id={drive(35)} main offset={[0, 1.6, BACK - 0.7]} anchor={[STATION.diff, 0.32, 0.1]}>
        <Rot by={crown}>
          <group position={[STATION.diff, 0, 0]}>
            <Move by={(g) => g.rotation.set(0, -planetSpin(), 0)}>
              <Solid geo={D.planets.top} finish="brass" clip />
            </Move>
            <Move by={(g) => g.rotation.set(0, planetSpin(), 0)}>
              <Solid geo={D.planets.bottom} finish="brass" clip />
            </Move>
          </group>
        </Rot>
      </Part>
      <Part id={drive(36)} main offset={[0, 2.6, BACK - 0.7]} anchor={[STATION.diff, 0.46, 0]}>
        <Rot by={crown}>
          <Solid geo={D.planetPin} finish="chrome" clip />
        </Rot>
      </Part>
      <Part id={drive(37)} main offset={[1.1, 0.6, BACK]} anchor={[STATION.diff + 0.22, 0.32, 0]}>
        <Rot by={() => rig.drive.sideL}>
          <Solid geo={D.sideGears.left} finish="sleeve" clip />
        </Rot>
      </Part>
      <Part id={drive(37)} offset={[-2.6, 0.6, BACK]} anchor={[STATION.diff - 0.22, 0.32, 0]}>
        <Rot by={() => rig.drive.sideR}>
          <Solid geo={D.sideGears.right} finish="sleeve" clip />
        </Rot>
      </Part>
      {(["left", "right"] as const).map((side) => (
        <group key={side}>
          <Part id={drive(38)} main={side === "left"} offset={[side === "left" ? 1.7 : -2.8, 0.6, BACK]} anchor={[side === "left" ? 2.19 : 1.15, 0.36, 0]}>
            <Solid geo={D.diffBearings[side].rings} finish="steel" clip />
            <Rot by={() => rig.drive.crown * 0.4}>
              <Solid geo={D.diffBearings[side].balls} finish="chrome" clip />
            </Rot>
          </Part>
          <Part id={drive(39)} main={side === "left"} offset={[side === "left" ? 2.4 : -3.4, 0.6, BACK]} anchor={[side === "left" ? 2.28 : 1.05, 0.2, 0]}>
            <Solid geo={D.outputSeals[side]} finish="rubber" clip />
          </Part>
        </group>
      ))}
      {/* TR-49 : la boîte est décalée à gauche, cet arbre rattrape l'écart jusqu'au joint droit */}
      <Part id={drive(49)} main offset={[0, -0.9, -1.3]} anchor={[-0.6, 0.11, 0]}>
        <Rot by={() => rig.drive.sideR}>
          <Solid geo={D.midShaft} finish="steel" clip />
          <Solid geo={D.midBearing.balls} finish="chrome" clip />
        </Rot>
        <Solid geo={D.midBearing.rings} finish="steel" clip />
        <Solid geo={D.midSupport} finish="aluminium" clip />
      </Part>
      <Part id={drive(47)} offset={[0.5, -0.9, -1.3]} anchor={[-2, 0.13, 0]}>
        <Solid geo={D.midClip} finish="spring" clip />
      </Part>
    </group>
  );
}

const CENTRE: P3 = [HALF.outer.x, 0, 0];
const reach = new Vector3();
const inverse = new Quaternion();

/** Demi-arbre décrit côté gauche : le porte-fusée le porte dehors, la tulipe le guide dedans. */
function HalfShaft({ side }: { side: "left" | "right" }) {
  const knuckle = rig[side];
  const pose = side === "left" ? rig.shaftL : rig.shaftR;
  const wheel = side === "left" ? "fl" : "fr";
  const spin = () => rig.spins[wheel];
  const tulip = () => (side === "left" ? rig.drive.sideL : rig.drive.sideR);
  const inner = useMemo(() => new GaiterGeometry(D.innerBoot), []);
  const outer = useMemo(() => new GaiterGeometry(D.outerBoot), []);
  useEffect(
    () => () => {
      inner.dispose();
      outer.dispose();
    },
    [inner, outer],
  );

  useFrame(() => {
    reach.set(1, 0, 0).applyQuaternion(pose.shaft).multiplyScalar(D.BOOT.inner).add(pose.inner);
    inner.reach(reach.set(reach.x - D.BOOT.innerFrom, reach.y - HALF.inner.y, reach.z - HALF.inner.z));
    // Même calcul vu du porte-fusée, l'axe X retourné vers la boîte.
    reach.set(-1, 0, 0).applyQuaternion(pose.shaft).multiplyScalar(D.BOOT.outer).applyQuaternion(inverse.copy(knuckle.knuckle).invert());
    outer.reach(reach.set(-reach.x - D.BOOT.outerFrom, reach.y, -reach.z));
  });

  const onShaft = (g: Group) => {
    g.position.copy(pose.inner);
    g.quaternion.copy(pose.shaft);
  };
  const onKnuckle = (g: Group) => {
    g.position.copy(knuckle.ball);
    g.quaternion.copy(knuckle.knuckle);
  };
  const onCage = (g: Group) => {
    g.position.copy(pose.outer);
    g.quaternion.copy(pose.cage);
  };

  return (
    <SideContext.Provider value={side}>
      <group scale={side === "left" ? 1 : [-1, 1, 1]}>
        <group position={DIFF}>
          <Part id={drive(43)} main offset={[0, 0, 0]} anchor={[2.7, 0.36, 0]}>
            <Rot by={tulip}>
              <Solid geo={D.tulip} finish="castIron" clip />
              {side === "left" && <Solid geo={D.tulipStem} finish="steel" clip />}
            </Rot>
          </Part>
          <Part id={drive(45)} main offset={[1.3, 0, 0]} anchor={[3.4, 0.33, 0]}>
            <group position={[D.BOOT.innerFrom, 0, 0]}>
              <Solid geo={inner} finish="rubber" clip />
            </group>
          </Part>
          <Part id={drive(46)} main offset={[1, 0, 0]} anchor={[D.BOOT.innerFrom, 0.39, 0]}>
            <Rot by={tulip}>
              <Solid geo={D.clamps.tulip} finish="zinc" clip />
            </Rot>
          </Part>
        </group>

        <Move by={onShaft}>
          <Part id={drive(40)} main offset={[2, 0, 0]} anchor={[1.55, 0.09, 0]}>
            <Rot by={spin}>
              <Solid geo={D.halfShaft} finish="blackSteel" clip />
            </Rot>
          </Part>
          {/* TR-41 : taillées dans l'arbre, elles le suivent toujours */}
          <Part id={drive(41)} main offset={[2, 0, 0]} anchor={[0.05, 0.08, 0]}>
            <Rot by={spin}>
              <Solid geo={D.shaftSplines} finish="chrome" clip />
            </Rot>
          </Part>
          <Part id={drive(44)} main offset={[0.8, 0, 0]} anchor={[0, 0.25, 0]}>
            <Rot by={spin}>
              <Solid geo={D.tripod} finish="steel" clip />
              <Solid geo={D.rollers} finish="chrome" clip />
            </Rot>
          </Part>
          <Part id={drive(46)} offset={[2, 0, 0]} anchor={[1.2, 0.11, 0]}>
            <Rot by={spin}>
              <Solid geo={D.clamps.shaft} finish="zinc" clip />
            </Rot>
          </Part>
          <Part id={drive(47)} main offset={[1.4, 0, 0]} anchor={[-0.09, 0.1, 0]}>
            <Rot by={spin}>
              <Solid geo={D.shaftClips} finish="spring" clip />
            </Rot>
          </Part>
        </Move>

        <Move by={onCage}>
          <Part id={drive(42)} offset={[3.1, 0, 0]} anchor={[0, 0.3, 0]}>
            <Rot by={spin}>
              <Solid geo={D.outerJoint.cage} finish="brass" clip />
              <Solid geo={D.outerJoint.balls} finish="chrome" clip />
            </Rot>
          </Part>
        </Move>
        <Move
          by={(g) => {
            g.position.copy(pose.outer);
            g.quaternion.copy(pose.shaft);
          }}
        >
          <Part id={drive(42)} offset={[2.7, 0, 0]} anchor={[0, 0.2, 0]}>
            <Rot by={spin}>
              <Solid geo={D.outerJoint.race} finish="steel" clip />
            </Rot>
          </Part>
        </Move>

        <Move by={onKnuckle}>
          <group position={[-PT.ball.x, -PT.ball.y, -PT.ball.z]}>
            <Part id={drive(42)} main offset={[3.6, 0, 0]} anchor={[HALF.outer.x, 0.4, 0]}>
              <Rot by={spin}>
                <Solid geo={D.outerJoint.bell} finish="castIron" clip />
              </Rot>
            </Part>
            <Part id={drive(41)} offset={[3.6, 0, 0]} anchor={[6.5, 0.11, 0]}>
              <Rot by={spin}>
                <Solid geo={D.stubSplines} finish="chrome" clip />
              </Rot>
            </Part>
            <Part id={drive(45)} offset={[2.6, 0, 0]} anchor={[5.2, 0.35, 0]}>
              <group position={CENTRE} rotation-y={Math.PI}>
                <group position={[D.BOOT.outerFrom, 0, 0]}>
                  <Solid geo={outer} finish="rubber" clip />
                </group>
              </group>
            </Part>
            <Part id={drive(46)} offset={[2.9, 0, 0]} anchor={[5.65, 0.42, 0]}>
              <Rot by={spin}>
                <Solid geo={D.clamps.bell} finish="zinc" clip />
              </Rot>
            </Part>
            <Part id={drive(48)} main offset={[5.5, 0, 0]} anchor={[7.4, 0.14, 0]}>
              <Rot by={spin}>
                <Solid geo={D.nut} finish="zinc" clip />
              </Rot>
            </Part>
          </group>
        </Move>
      </group>
    </SideContext.Provider>
  );
}

/** Moteur, embrayage, boîte, différentiel et demi-arbres : ils descendent avec les trains roulants. */
export function Driveline() {
  return (
    <>
      <Clutch />
      <Gearbox />
      <Differential />
      <HalfShaft side="left" />
      <HalfShaft side="right" />
    </>
  );
}

/** Course de la barre pour un déplacement complet du levier. */
const SHIFT = 0.09;

/** Pédale, câble, levier et tringlerie : fixés à la caisse, ils se lèvent avec elle. */
export function DrivelineControls() {
  const group = useRef<Group>(null);
  useFrame(() => group.current?.position.setY(chassisLift()));
  return (
    <group ref={group}>
      <group position={CPT.pedalPivot.toArray()}>
        <Part id={drive(13)} main offset={[0.5, 0, -1.6]} anchor={[0, -2.4, 0]}>
          <Move by={(g) => g.rotation.set(rig.drive.clutch.pedal, 0, 0)}>
            <Solid geo={D.clutchPedal.arm} finish="blackSteel" />
            <Solid geo={D.clutchPedal.pad} finish="rubber" />
          </Move>
        </Part>
        <Part id={drive(12)} main offset={[1.3, 0.7, -0.6]} anchor={[0, CPT.sector, 0]}>
          <Move by={(g) => g.rotation.set(rig.drive.clutch.pedal, 0, 0)}>
            <Solid geo={D.adjuster.sector} finish="brass" />
            <Solid geo={D.adjuster.spring} finish="spring" />
            <Solid geo={D.adjuster.pawl} finish="zinc" />
          </Move>
        </Part>
      </group>
      <Part id={drive(11)} main offset={[0.9, 1.4, 0]} anchor={[3.9, 3.1, -0.4]}>
        <Solid geo={D.sheath} finish="hose" />
        <Solid geo={D.sheathEnds} finish="zinc" />
        <Solid geo={D.pedalStrand} finish="steel" />
        <Move by={(g) => g.position.setZ(-rig.drive.clutch.cable)}>
          <Solid geo={D.pedalFerrule} finish="copper" />
        </Move>
      </Part>

      <Part id={drive(30)} main offset={[0, 1.4, 0]} anchor={[0, 3.2, -10.5]}>
        <group position={D.LEVER}>
          <Solid geo={D.leverBase} finish="plastic" />
          <Move by={(g) => g.rotation.set(rig.drive.gate.z * 0.18, 0, -rig.drive.gate.x * 0.16)}>
            <Solid geo={D.lever.stick} finish="steel" />
            <Solid geo={D.lever.knob} finish="grip" />
            <Solid geo={D.lever.boot} finish="rubber" />
          </Move>
        </group>
      </Part>
      <Part id={drive(31)} main offset={[0, 0.9, 0]} anchor={[0, 0.36, -7]}>
        <Move by={(g) => g.position.set(rig.drive.gate.x * -0.03, 0, -rig.drive.gate.z * SHIFT)}>
          <Solid geo={D.shiftRod} finish="zinc" />
        </Move>
        <group position={D.PICK}>
          <Move
            by={(g) => {
              g.position.setY(rig.drive.gate.x * 0.04);
              g.rotation.set(0, (-rig.drive.gate.z * SHIFT) / 0.35, 0);
            }}
          >
            <Solid geo={D.picker} finish="steel" />
          </Move>
        </group>
      </Part>
    </group>
  );
}
