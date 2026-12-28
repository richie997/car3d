"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Group, Mesh, MeshBasicMaterial } from "three";
import { Quaternion, Vector3 } from "three";
import { CALIPER_ANGLE } from "@/lib/brakes";
import { PT, type SidePose, STRUT_QUAT } from "@/lib/kinematics";
import { brake, GAITERS, STEERING_ARM } from "@/lib/parts";
import { useWorkshop } from "@/lib/store";
import { DROP } from "@/lib/structure";
import * as K from "./brakeGeometry";
import { Hose, pressureOf } from "./Brakes";
import { GaiterGeometry, type P3 } from "./builders";
import * as G from "./geometry";
import { Move, Part, SideContext, Solid, Spin, WheelContext } from "./Part";
import { rig } from "./rig";
import * as S from "./steeringGeometry";

const neg = (p: { x: number; y: number; z: number }): P3 => [-p.x, -p.y, -p.z];
const pos = (p: { x: number; y: number; z: number }): P3 => [p.x, p.y, p.z];
const PAD_GAP = 0.05;
const CALIPER: P3 = [3.5, 1.1, 3];
const { STRUT } = G;
const squeeze = (wheel: "fl" | "fr") => rig.line[wheel] * PAD_GAP;
/** La chapelle appartient à la caisse : elle reste en place quand le train descend. */
const STAY = pos(new Vector3(0, DROP, 0).applyQuaternion(STRUT_QUAT.clone().invert()));

const GAITER_AT = new Vector3(S.GAITER_START, PT.rackEnd.y, PT.rackEnd.z);
const grip = new Vector3();
/** Le soufflet va du carter, fixe, au collier serré sur la biellette. */
const gaiterEnd = (pose: SidePose) =>
  grip.copy(pose.steer).sub(pose.rackEnd).setLength(S.GAITER_GRIP).add(pose.rackEnd).sub(GAITER_AT);

/**
 * Un demi-train complet, toujours décrit côté gauche.
 * Chaque sous-groupe est dessiné en position de repos, puis entraîné par la cinématique.
 */
export function Corner({ side }: { side: "left" | "right" }) {
  const pose = rig[side];
  const knuckle = useRef<Group>(null);
  const upper = useRef<Group>(null);
  const arm = useRef<Group>(null);
  const tie = useRef<Group>(null);
  const link = useRef<Group>(null);
  const bump = useRef<Group>(null);
  const bellows = useRef<Group>(null);
  const heat = useRef<Mesh>(null);
  const at = side === "left" ? "fl" : "fr";
  const live = useMemo(() => pressureOf(at), [at]);

  const spring = useMemo(() => G.makeSpring(), []);
  useEffect(() => () => spring.dispose(), [spring]);
  const gaiter = useMemo(() => new GaiterGeometry(S.gaiter), []);
  useEffect(() => () => gaiter.dispose(), [gaiter]);
  const scratch = useMemo(() => new Quaternion(), []);
  const section = useWorkshop((s) => s.section === "amortisseur");
  const cutCaliper = useWorkshop((s) => s.section === "etrier");
  const caliperCut = useMemo(() => [rig.planes.etrier[side]], [side]);

  useFrame(() => {
    knuckle.current?.position.copy(pose.ball);
    knuckle.current?.quaternion.copy(pose.knuckle);
    upper.current?.quaternion.copy(scratch.copy(pose.knuckle).multiply(STRUT_QUAT));
    arm.current?.rotation.set(0, 0, pose.armAngle);
    tie.current?.position.copy(pose.rackEnd);
    tie.current?.quaternion.copy(pose.tie);
    gaiter.reach(gaiterEnd(pose));
    link.current?.position.copy(pose.linkFoot);
    link.current?.quaternion.copy(pose.link);

    // Le corps monte vers la coupelle : ressort, soufflet et butée se partagent la place restante.
    const d = pose.compression;
    spring.setLength(STRUT.springRest - d);
    bellows.current?.scale.set(1, (STRUT.bellowsRest - d) / STRUT.bellowsRest, 1);
    const room = STRUT.bumpTop - (STRUT.tubeTop + d);
    const squash = Math.min(1, room / STRUT.bumpRest);
    bump.current?.scale.set(1 + (1 - squash) * 0.35, squash, 1 + (1 - squash) * 0.35);

    if (heat.current) {
      heat.current.visible = rig.heat > 0.01;
      (heat.current.material as MeshBasicMaterial).opacity = rig.heat * 0.6;
    }
  });

  const wheel = pos(PT.wheel);

  return (
    <WheelContext.Provider value={at}>
    <SideContext.Provider value={side}>
      <group scale={side === "left" ? 1 : [-1, 1, 1]}>
        {/* Flexible : suit à la fois la caisse et l'étrier */}
        <Part id={brake(11)} main channel="avant" offset={[2.2, 1.6, 3.6]} also={{ freinage: [-0.6, 1.2, 2.6] }} span={[0.1, 0.8]} anchor={[4.8, 0.9, 1.3]}>
          <Hose />
        </Part>

        {/* Appui supérieur, lié à la caisse */}
        <group position={pos(PT.top)} quaternion={STRUT_QUAT}>
          <Part id={18} main offset={[0, 6.9, 0]} also={{ structure: STAY }} span={[0.3, 0.9]} anchor={[0.6, 0.06, 0.4]}>
            <Solid geo={G.strut.tower} finish="body" clip />
            <Solid geo={G.strut.towerBolts} finish="zinc" clip />
          </Part>
          <Part id={7} main offset={[0, 5.2, 0]} span={[0.3, 0.9]} anchor={[0.5, 0, 0.45]}>
            <Solid geo={G.strut.mountMetal} finish="blackSteel" clip />
            <Solid geo={G.strut.mountRubber} finish="rubber" clip />
            <Solid geo={G.strut.mountNut} finish="zinc" />
          </Part>
          <Part id={8} main offset={[0, 4.3, 0]} span={[0.3, 0.9]} anchor={[0.45, -0.18, 0.42]}>
            <Solid geo={G.strut.bearingRings} finish="steel" clip />
            <Solid geo={G.strut.bearingBalls} finish="chrome" clip />
          </Part>
        </group>

        {/* Tige, piston et éléments enfilés : suivent l'inclinaison de l'axe */}
        <group ref={upper} position={pos(PT.top)}>
          <Part id={20} main offset={[0, 3.3, 0]} span={[0.3, 0.95]} anchor={[0, -1.6, 0.1]}>
            <Solid geo={G.strut.rod} finish="chrome" />
          </Part>
          <Part id={19} main offset={[0, 2.6, 0]} span={[0.3, 0.95]} anchor={[0.2, -3.38, 0.1]}>
            <Solid geo={G.strut.piston} finish="bronze" />
            <Solid geo={G.strut.pistonPorts} finish="hole" />
          </Part>
          <Part id={6} main offset={[0, 1.7, -2.5]} span={[0.25, 0.9]} anchor={[-0.6, -0.95, 0.2]}>
            <Solid geo={spring} finish="spring" clip position={[0, STRUT.springTop, 0]} />
          </Part>
          <Part id={9} main offset={[0, 0.9, 2.3]} span={[0.25, 0.9]} anchor={[0, -1.45, 0.38]}>
            <group ref={bellows} position={[0, STRUT.bellowsTop, 0]}>
              <Solid geo={G.strut.bellows} finish="rubber" clip />
            </group>
          </Part>
          <Part id={10} main offset={[0, 2.7, 2.3]} span={[0.25, 0.9]} anchor={[0, -0.75, 0.2]}>
            <group ref={bump} position={[0, STRUT.bumpTop, 0]}>
              <Solid geo={G.strut.bump} finish="foam" clip />
            </group>
          </Part>
        </group>

        {/* Ensemble porté par le porte-fusée */}
        <group ref={knuckle} position={pos(PT.ball)}>
          <group position={neg(PT.ball)}>
            <group position={pos(PT.top)} quaternion={STRUT_QUAT}>
              <Part id={5} main offset={[0, 0.7, 0]} span={[0.3, 0.9]} anchor={[-0.27, -2.7, 0.1]}>
                <Solid geo={G.strut.tube} finish="blackSteel" clip />
                {section && <Solid geo={G.strut.oil} finish="oil" clip />}
              </Part>
            </group>

            <Part id={11} main offset={[0, 0, 0]} anchor={[6.2, 0.75, 0.3]}>
              <Solid geo={G.knuckle} finish="castIron" />
              <group position={pos(PT.top)} quaternion={STRUT_QUAT}>
                <Solid geo={G.knuckleCollar} finish="castIron" clip />
                <Solid geo={G.knuckleBolts} finish="zinc" clip />
              </group>
            </Part>
            {/* DIR-10 : fait partie du porte-fusée, sans aucun déplacement propre */}
            <Part id={STEERING_ARM} main channel="avant" offset={[0, 0, 0]} anchor={[6.1, 0.42, -0.85]}>
              <Solid geo={G.steeringArm} finish="castIron" />
            </Part>

            <Part id={27} main offset={[-0.2, 0.9, -1.5]} also={{ freinage: [-0.6, 0.9, -1.8] }} span={[0.2, 0.8]} anchor={[6.2, 0.62, -0.75]}>
              <Solid geo={G.abs.body} finish="plastic" />
              <Solid geo={G.abs.cable} finish="plastic" />
            </Part>

            <group position={wheel}>
              <Part id={13} main offset={[1.2, 0, 0]} span={[0.1, 0.8]} anchor={[-0.67, 0.43, 0]}>
                <Solid geo={G.bearingOuter} finish="steel" />
                <Spin>
                  <Solid geo={G.bearingInner} finish="steel" />
                  <Solid geo={G.bearingBalls} finish="chrome" />
                </Spin>
              </Part>
              <Part id={12} main offset={[2.4, 0, 0]} also={{ transmission: [4.6, 0, 0] }} span={[0.1, 0.8]} anchor={[0.24, 0.6, 0]}>
                <Spin>
                  <Solid geo={G.hub} finish="steel" clip />
                  <Solid geo={G.hubHoles} finish="hole" />
                </Spin>
              </Part>
              <Part id={24} main offset={[3.5, 0, 0]} also={{ freinage: [2.6, 0, 0] }} span={[0.05, 0.75]} anchor={[-0.05, -0.9, 0.75]}>
                <Spin>
                  <Solid geo={G.disc} finish="brakeIron" clip />
                  <Solid geo={G.discHoles} finish="hole" />
                </Spin>
                <mesh ref={heat} geometry={G.discHeat} visible={false} raycast={() => null}>
                  <meshBasicMaterial
                    color="#ff4a12"
                    transparent
                    opacity={0}
                    depthWrite={false}
                    clippingPlanes={cutCaliper ? caliperCut : null}
                  />
                </mesh>
              </Part>
              <Part id={26} main offset={[3.5, 0.55, 1.5]} also={{ freinage: [3.4, 0.9, 2.3] }} span={[0.1, 0.8]} anchor={[-0.1, 0, 1.2]}>
                <group rotation-x={CALIPER_ANGLE}>
                  <Move by={(g) => g.position.setX(squeeze(at))}>
                    <Solid geo={G.pads.innerLining} finish="lining" clip />
                    <Solid geo={G.pads.innerPlate} finish="blackSteel" clip />
                  </Move>
                  <Move by={(g) => g.position.setX(-squeeze(at))}>
                    <Solid geo={G.pads.outerLining} finish="lining" clip />
                    <Solid geo={G.pads.outerPlate} finish="blackSteel" clip />
                  </Move>
                </group>
              </Part>
              {/* AV-25 = FR-15. Ses sous-pièces FR-16 à FR-19 le suivent sur le train avant et se séparent dans l'onglet Freinage. */}
              <Part id={25} main offset={CALIPER} also={{ freinage: [0.2, 1.7, 4.4] }} span={[0.1, 0.8]} anchor={[-0.4, 0.95, 1.1]}>
                <group rotation-x={CALIPER_ANGLE}>
                  <Move by={(g) => g.position.setX(-squeeze(at))}>
                    <Solid geo={G.caliper.body} finish="castIron" clip />
                    {cutCaliper && (
                      <Move
                        by={(g) => {
                          g.position.set(K.FLUID.from, 1, 0);
                          g.scale.setX(K.FLUID.to - K.FLUID.from + 2 * squeeze(at));
                        }}
                      >
                        <Solid geo={K.caliperParts.fluid} finish="fluid" clip live={live} />
                      </Move>
                    )}
                  </Move>
                </group>
              </Part>
              <Part id={brake(17)} main channel="avant" offset={CALIPER} also={{ freinage: [2.1, 1.7, 4.4] }} span={[0.1, 0.8]} anchor={[-0.55, 0.36, 0.93]}>
                <group rotation-x={CALIPER_ANGLE}>
                  <Move by={(g) => g.position.setX(squeeze(at))}>
                    <Solid geo={G.caliper.piston} finish="chrome" clip position={[0, 1, 0]} />
                  </Move>
                </group>
              </Part>
              <Part id={brake(19)} main channel="avant" offset={CALIPER} also={{ freinage: [1.2, 1.7, 4.4] }} span={[0.1, 0.8]} anchor={[-0.45, 0.6, 1]}>
                <group rotation-x={CALIPER_ANGLE}>
                  <Move by={(g) => g.position.setX(-squeeze(at))}>
                    <Solid geo={K.caliperParts.seals} finish="rubber" clip />
                    <Solid geo={K.caliperParts.boots} finish="rubber" />
                  </Move>
                </group>
              </Part>
              <Part id={brake(18)} main channel="avant" offset={CALIPER} also={{ freinage: [0.2, 2.9, 4.9] }} span={[0.1, 0.8]} anchor={[-0.75, 0.94, 0.88]}>
                <group rotation-x={CALIPER_ANGLE}>
                  <Move by={(g) => g.position.setX(-squeeze(at))}>
                    <Solid geo={K.caliperParts.pins} finish="zinc" />
                  </Move>
                </group>
              </Part>
              <Part id={brake(16)} main channel="avant" offset={CALIPER} also={{ freinage: [1.4, 1.1, 2.6] }} span={[0.1, 0.8]} anchor={[-0.25, -0.15, 1.2]}>
                <group rotation-x={CALIPER_ANGLE}>
                  <Solid geo={G.caliper.carrier} finish="castIron" clip />
                </group>
              </Part>
              <Part id={brake(12)} main channel="avant" offset={CALIPER} also={{ freinage: [-0.7, 2.6, 4.4] }} span={[0.1, 0.8]} anchor={[-0.84, 0.72, 1.4]}>
                <group rotation-x={CALIPER_ANGLE}>
                  <Move by={(g) => g.position.setX(-squeeze(at))}>
                    <Solid geo={K.caliperParts.bleeder} finish="zinc" />
                    <Solid geo={K.caliperParts.bleederCap} finish="rubber" />
                  </Move>
                </group>
              </Part>
              <Part id={brake(11)} channel="avant" offset={[2.2, 1.6, 3.6]} also={{ freinage: [-0.6, 1.2, 2.6] }} span={[0.1, 0.8]} anchor={[-0.95, 0.36, 0.93]}>
                <group rotation-x={CALIPER_ANGLE}>
                  <Solid geo={K.banjo} finish="zinc" />
                </group>
              </Part>
              <Part id={brake(30)} main channel="avant" offset={[0.5, 0, 0]} also={{ freinage: [-1.4, 0, 0] }} span={[0.1, 0.8]} anchor={[-0.96, -0.4, 0]}>
                <Spin>
                  <Solid geo={K.frontTarget} finish="bronze" />
                </Spin>
              </Part>
              <Part id={28} main offset={[5.6, 0, 0]} also={{ freinage: [6.4, 0, 0], transmission: [6.8, 0, 0] }} span={[0, 0.65]} anchor={[0.6, 0.75, 0.9]}>
                <Spin>
                  <Solid geo={G.rim} finish="alloy" />
                  <Solid geo={G.rimCap} finish="blackSteel" />
                  <Solid geo={G.rimBolts} finish="zinc" />
                </Spin>
              </Part>
              <Part id={29} main offset={[8.2, 0, 0]} also={{ freinage: [9, 0, 0], transmission: [8.6, 0, 0] }} span={[0, 0.6]} anchor={[0.6, 1.9, 2]}>
                <Spin>
                  <Solid geo={G.tyre} finish="tyre" />
                </Spin>
              </Part>
            </group>
          </group>
        </group>

        {/* Triangle */}
        <group ref={arm} position={pos(PT.armPivot)}>
          <group position={neg(PT.armPivot)}>
            <Part id={2} main offset={[0, -2.1, 0]} span={[0.15, 0.85]} anchor={[4.9, -1, 0.1]}>
              <Solid geo={G.arm} finish="blackSteel" />
            </Part>
            <Part id={3} main offset={[0, -2.1, 1.3]} span={[0.15, 0.85]} anchor={[3.3, -0.95, 0.82]}>
              <Solid geo={G.bushes.front.rubber} finish="rubber" />
              <Solid geo={G.bushes.front.sleeve} finish="steel" />
            </Part>
            <Part id={3} offset={[0, -2.1, -1.3]} span={[0.15, 0.85]} anchor={[3.3, -0.95, -2]}>
              <Solid geo={G.bushes.rear.rubber} finish="rubber" />
              <Solid geo={G.bushes.rear.sleeve} finish="steel" />
            </Part>
            <Part id={4} main offset={[0.3, -1.1, 0]} span={[0.15, 0.85]} anchor={[6.25, -1.2, 0.26]}>
              <Solid geo={G.lowerBall.housing} finish="zinc" />
              <Solid geo={G.lowerBall.boot} finish="rubber" />
              <Solid geo={G.lowerBall.stud} finish="chrome" />
            </Part>
          </group>
        </group>

        {/* Soufflet de crémaillère : présenté avec la crémaillère sur le train avant, seul dans l'onglet Direction */}
        <Part
          id={GAITERS}
          main
          channel="avant"
          offset={[0, 0.4, -3.2]}
          also={{ direction: [1.75, 0.5, -2.4] }}
          span={[0.2, 0.85]}
          anchor={[2.35, 0.45, -1.3]}
        >
          <group position={pos(GAITER_AT)}>
            <Solid geo={gaiter} finish="rubber" clip />
            <Solid geo={S.gaiterClamp} finish="zinc" clip />
          </group>
        </Part>

        {/* Biellette et rotule de direction, communes aux onglets Train avant et Direction */}
        <group ref={tie} position={pos(PT.rackEnd)}>
          <group position={neg(PT.rackEnd)}>
            <Part id={22} main offset={[0.9, 0.4, -3.2]} also={{ direction: [2.9, 0.5, -2.4] }} span={[0.2, 0.85]} anchor={[4.3, 0.14, -1.27]}>
              <Solid geo={G.tieRod} finish="steel" />
            </Part>
            <Part id={23} main offset={[2, 0.4, -3.2]} also={{ direction: [3.8, 0.5, -2.4] }} span={[0.2, 0.85]} anchor={[PT.steer.x, 0.12, -1.38]}>
              <Solid geo={G.tieEnd.body} finish="zinc" />
              <Solid geo={G.tieEnd.boot} finish="rubber" />
              <Solid geo={G.tieEnd.stud} finish="chrome" />
            </Part>
          </group>
        </group>

        {/* Liaison de barre stabilisatrice */}
        <group ref={link} position={pos(PT.linkFoot)}>
          <group position={neg(PT.linkFoot)}>
            <Part id={17} main offset={[0, -1, -1.4]} span={[0.2, 0.85]} anchor={[4.6, -0.72, -0.25]}>
              <Solid geo={G.barLink.rod} finish="zinc" />
              <Solid geo={G.barLink.rubber} finish="rubber" />
            </Part>
          </group>
        </group>
      </group>
    </SideContext.Provider>
    </WheelContext.Provider>
  );
}
