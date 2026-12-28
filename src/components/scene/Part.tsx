"use client";

import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef } from "react";
import {
  BackSide,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  type Group,
  type LineSegments,
  MeshStandardMaterial,
  type MeshStandardMaterialParameters,
} from "three";
import type { Wheel } from "@/lib/brakes";
import { type Axle, axleOf, markerOf } from "@/lib/parts";
import { FLUIDS } from "@/lib/systemParts";
import { CIRCUITS } from "@/lib/wiring";
import { designates, isEnclosed, isGhost, isShown, type Section, sectionOf, tintOf, useWorkshop } from "@/lib/store";
import type { P3 } from "./builders";
import { partObjects, rig } from "./rig";

type Side = "left" | "right";
export const SideContext = createContext<Side>("left");
/** Roue à laquelle appartiennent les éléments tournants et la pression de freinage. */
export const WheelContext = createContext<Wheel>("fl");

interface Finish extends MeshStandardMaterialParameters {
  /** Couleur de la matière dans la vue en coupe. */
  cut?: string;
}

const FINISHES = {
  castIron: { color: "#6a6e70", metalness: 0.55, roughness: 0.72 },
  brakeIron: { color: "#a3a7a9", metalness: 0.85, roughness: 0.38 },
  blackSteel: { color: "#444c53", metalness: 0.35, roughness: 0.5, cut: "#8d979f" },
  steel: { color: "#a9b0b5", metalness: 0.85, roughness: 0.36, cut: "#cfd6da" },
  chrome: { color: "#eef1f3", metalness: 1, roughness: 0.1 },
  zinc: { color: "#c3bda6", metalness: 0.75, roughness: 0.42 },
  spring: { color: "#34506b", metalness: 0.35, roughness: 0.42, cut: "#c9d6e2" },
  aluminium: { color: "#c6cbce", metalness: 0.75, roughness: 0.42 },
  rack: { color: "#dfe3e6", metalness: 0.95, roughness: 0.18, cut: "#8db8d6" },
  pinion: { color: "#cdb27a", metalness: 0.85, roughness: 0.3, cut: "#f0bd5c" },
  grip: { color: "#24282b", metalness: 0, roughness: 0.72 },
  alloy: { color: "#d3d7da", metalness: 0.7, roughness: 0.3 },
  rubber: { color: "#26282a", metalness: 0, roughness: 0.88, cut: "#6b7075" },
  tyre: { color: "#232527", metalness: 0, roughness: 0.94 },
  foam: { color: "#d9b95c", metalness: 0, roughness: 0.85, cut: "#f0d98f" },
  oil: { color: "#c98a1b", metalness: 0, roughness: 0.3, cut: "#dfa640" },
  bronze: { color: "#a9835a", metalness: 0.7, roughness: 0.45 },
  lining: { color: "#5b4a40", metalness: 0.1, roughness: 0.95 },
  plastic: { color: "#17191b", metalness: 0, roughness: 0.6 },
  hole: { color: "#101214", metalness: 0, roughness: 1 },
  axle: { color: "#4d565d", metalness: 0.3, roughness: 0.52 },
  hose: { color: "#1d2123", metalness: 0.05, roughness: 0.7 },
  brakeLine: { color: "#aab2b7", metalness: 0.6, roughness: 0.4 },
  reservoir: { color: "#eef0e6", metalness: 0, roughness: 0.35, transparent: true, opacity: 0.55, cut: "#e6e8dc" },
  fluid: { color: "#d9b44a", metalness: 0, roughness: 0.25, cut: "#e8c561" },
  servo: { color: "#2f363c", metalness: 0.4, roughness: 0.38, cut: "#7d8a94" },
  vacuum: { color: "#a9cdea", metalness: 0, roughness: 0.9, cut: "#b9d9f0" },
  membrane: { color: "#7a3f2c", metalness: 0, roughness: 0.8, cut: "#d0714d" },
  copper: { color: "#b87342", metalness: 0.8, roughness: 0.35 },
  engine: { color: "#7d8c96", metalness: 0.2, roughness: 0.6, transparent: true, opacity: 0.38 },
  gear: { color: "#b3babf", metalness: 0.8, roughness: 0.34, cut: "#dfe5e8" },
  crown: { color: "#a7977c", metalness: 0.75, roughness: 0.38, cut: "#e9d9b8" },
  brass: { color: "#c79a45", metalness: 0.75, roughness: 0.35 },
  sleeve: { color: "#5f86a6", metalness: 0.6, roughness: 0.4 },
  fork: { color: "#77906c", metalness: 0.45, roughness: 0.5 },
  body: { color: "#8fa1ae", metalness: 0.25, roughness: 0.55, cut: "#dbe3e8" },
  // Fluides : une couleur par circuit, la même dans la légende.
  gazole: { color: FLUIDS.gazole.color, metalness: 0.1, roughness: 0.45 },
  air: { color: FLUIDS.air.color, metalness: 0.05, roughness: 0.55 },
  gaz: { color: FLUIDS.gaz.color, metalness: 0.45, roughness: 0.55 },
  huile: { color: FLUIDS.huile.color, metalness: 0.2, roughness: 0.4 },
  eau: { color: FLUIDS.eau.color, metalness: 0.05, roughness: 0.55 },
  water: { color: FLUIDS.eau.color, metalness: 0, roughness: 0.4, transparent: true, opacity: 0.45 },
  tank: { color: "#3a3f43", metalness: 0.05, roughness: 0.65, transparent: true, opacity: 0.8 },
  shield: { color: "#d9dde0", metalness: 0.9, roughness: 0.3 },
  gasket: { color: "#7d6b52", metalness: 0.5, roughness: 0.5 },
  loom: { color: "#23272a", metalness: 0, roughness: 0.8 },
  // Électricité.
  casing: { color: "#2b3136", metalness: 0.05, roughness: 0.6 },
  ecu: { color: "#8c979e", metalness: 0.6, roughness: 0.45 },
  plus: { color: CIRCUITS.alimentation.color, metalness: 0.1, roughness: 0.5 },
  minus: { color: CIRCUITS.masse.color, metalness: 0.2, roughness: 0.55 },
  comm: { color: CIRCUITS.communication.color, metalness: 0.05, roughness: 0.5 },
  lens: { color: "#dfe6ea", metalness: 0, roughness: 0.12, transparent: true, opacity: 0.35 },
  lampWhite: { color: "#b9bfb8", metalness: 0.1, roughness: 0.3 },
  lampAmber: { color: "#8a5312", metalness: 0, roughness: 0.35 },
  lampRed: { color: "#6e1512", metalness: 0, roughness: 0.35 },
  screen: { color: "#1c2b33", metalness: 0.1, roughness: 0.2 },
  bag: { color: "#c9c2b4", metalness: 0, roughness: 0.9 },
} satisfies Record<string, Finish>;

export type FinishName = keyof typeof FINISHES;

const SELECT = "#f04e0a";
const noRaycast = () => null;

/** Couleur suivie à chaque image, par exemple la pression dans une canalisation. */
export interface Live {
  color: string;
  get: () => number;
}

interface PartState {
  cutBy: Section;
  side: Side;
  glow: number;
  ghost: boolean;
  section: boolean;
  /** Couleur de réseau imposée par l'onglet affiché. */
  tint: string | null;
}
export const PartContext = createContext<PartState>({ cutBy: "amortisseur", side: "left", glow: 0, ghost: false, section: false, tint: null });

interface SolidProps {
  geo: BufferGeometry;
  finish: FinishName;
  /** La pièce est coupée par le plan de coupe qui la concerne. */
  clip?: boolean;
  position?: P3;
  vertexColors?: boolean;
  live?: Live;
}

/** Teinte la matière voisine, y compris la face coupée. */
function Tint({ from, live }: { from: string; live: Live }) {
  const probe = useRef<Group>(null);
  const [base, full] = useMemo(() => [new Color(from), new Color(live.color)], [from, live.color]);
  useFrame(() => {
    const mesh = probe.current?.parent as { material?: MeshStandardMaterial } | null | undefined;
    mesh?.material?.color.lerpColors(base, full, Math.min(1, Math.max(0, live.get())));
  });
  return <group ref={probe} />;
}

/** Rayon sous lequel une pièce ne projette plus d'ombre dans la vue complète : elle y serait invisible. */
const SHADOW_MIN = 1.2;
function isWide(geo: BufferGeometry) {
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  return (geo.boundingSphere?.radius ?? 0) > SHADOW_MIN;
}

/** Matières au repos, partagées par toutes les pièces de même aspect : bien moins de réglages par image. */
const shared = new Map<string, MeshStandardMaterial>();
function materialOf(finish: FinishName, tint: string | null, ghost: boolean, vertexColors: boolean) {
  const key = `${finish}|${tint ?? ""}|${ghost}|${vertexColors}`;
  let material = shared.get(key);
  if (!material) {
    const look: Finish = { ...FINISHES[finish], ...(tint ? { color: tint, metalness: 0.15, roughness: 0.5 } : {}) };
    delete look.cut;
    material = new MeshStandardMaterial({
      ...look,
      vertexColors: vertexColors && !tint,
      transparent: ghost || (look.transparent ?? false),
      opacity: ghost ? 0.14 : (look.opacity ?? 1),
      depthWrite: !ghost,
    });
    shared.set(key, material);
  }
  return material;
}

export function Solid({ geo, finish, clip = false, position, vertexColors = false, live }: SolidProps) {
  const whole = useWorkshop((s) => s.focus === "complet" || s.focus === "simulations");
  const { cutBy, side, glow, ghost, section, tint } = useContext(PartContext);
  const { cut = "#d5dbdf", ...plain } = FINISHES[finish] as Finish;
  const look = tint ? { ...plain, color: tint, metalness: 0.15, roughness: 0.5 } : plain;
  const cutting = clip && section;
  const planes = useMemo(() => [rig.planes[cutBy][side]], [cutBy, side]);

  if (!cutting && glow === 0 && !live) {
    return (
      <group position={position}>
        <mesh
          key="shared"
          geometry={geo}
          material={materialOf(finish, tint, ghost, vertexColors)}
          castShadow={!ghost && (!whole || isWide(geo))}
          receiveShadow
          raycast={ghost ? noRaycast : undefined}
        />
      </group>
    );
  }
  return (
    <group position={position}>
      <mesh
        geometry={geo}
        castShadow={!ghost && (!whole || isWide(geo))}
        receiveShadow
        userData={{ clip: cutting }}
        raycast={ghost ? noRaycast : undefined}
      >
        <meshStandardMaterial
          key={ghost ? "ghost" : "solid"}
          {...look}
          vertexColors={vertexColors && !tint}
          emissive={SELECT}
          emissiveIntensity={glow}
          transparent={ghost || look.transparent}
          opacity={ghost ? 0.14 : (look.opacity ?? 1)}
          depthWrite={!ghost}
          clippingPlanes={cutting ? planes : null}
        />
        {live && !tint && <Tint from={look.color as string} live={live} />}
      </mesh>
      {/* Les faces arrière unies, vues à travers la coupe, donnent une section pleine. */}
      {cutting && (
        <mesh geometry={geo} raycast={noRaycast}>
          <meshBasicMaterial
            side={BackSide}
            color={glow > 0.2 ? "#ffb48f" : cut}
            clippingPlanes={planes}
          />
          {live && <Tint from={cut} live={live} />}
        </mesh>
      )}
    </group>
  );
}

/** Élément solidaire de la rotation de la roue. */
export function Spin({ children }: { children: ReactNode }) {
  const ref = useRef<Group>(null);
  const wheel = useContext(WheelContext);
  useFrame(() => ref.current?.rotation.set(rig.spins[wheel], 0, 0));
  return <group ref={ref}>{children}</group>;
}

/** Groupe déplacé à chaque image par une fonction de l'état du mécanisme. */
export function Move({ by, children }: { by: (group: Group) => void; children: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(() => {
    if (ref.current) by(ref.current);
  });
  return <group ref={ref}>{children}</group>;
}

interface PartProps {
  id: number;
  /** Déplacement en vue éclatée, dans le repère local de la pièce. */
  offset: P3;
  /** Portion du curseur d'éclatement pendant laquelle la pièce se déplace. */
  span?: [number, number];
  /** Éclatement suivi par "offset" ; par défaut, celui de l'ensemble de la pièce. */
  channel?: Axle;
  /** Déplacements propres aux autres éclatés, pour les pièces partagées entre plusieurs onglets. */
  also?: Partial<Record<Axle, P3>>;
  /** Point d'attache du repère et de la ligne d'éclatement. */
  anchor: P3;
  /** Exemplaire de référence : porte le repère et sert au cadrage. */
  main?: boolean;
  children: ReactNode;
}

const ease = (value: number, from: number, to: number) => {
  const u = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return u * u * (3 - 2 * u);
};
const NONE: Partial<Record<Axle, P3>> = {};

export function Part({
  id,
  offset,
  span = [0, 1],
  channel = axleOf(id),
  also = NONE,
  anchor,
  main = false,
  children,
}: PartProps) {
  const side = useContext(SideContext);
  const cutBy = useWorkshop((s) => sectionOf(id, s.section));
  const group = useRef<Group>(null);
  const line = useRef<LineSegments>(null);

  const shown = useWorkshop((s) => isShown(s, id));
  const selected = useWorkshop((s) => designates(s.selected, id));
  const hovered = useWorkshop((s) => designates(s.hovered, id));
  const section = useWorkshop((s) => s.section === cutBy);
  const ghost = useWorkshop((s) => isGhost(s, id));
  const tint = useWorkshop((s) => tintOf(s.focus, id));
  const enclosed = useWorkshop((s) => isEnclosed(s, id));

  const primary = main && side === "left";
  const [ox, oy, oz] = offset;
  const [from, to] = span;

  useEffect(() => {
    const object = group.current;
    if (!primary || !object) return;
    partObjects.set(id, object);
    return () => {
      partObjects.delete(id);
    };
  }, [id, primary]);

  const leader = useMemo(
    () => new BufferGeometry().setAttribute("position", new Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3)),
    [],
  );

  useFrame(() => {
    const cabinShare = useWorkshop.getState().focus === "habitacle" && channel !== "habitacle";
    const t = ease(cabinShare ? rig.explode.habitacle : rig.explode[channel], from, to);
    const at = group.current?.position.set(ox * t, oy * t, oz * t);
    // Si plusieurs éclatés sont demandés, celui de l'ensemble d'origine l'emporte.
    for (const axle in also) {
      const [x, y, z] = also[axle as Axle] ?? [0, 0, 0];
      // La caisse et les trains s'écartent ensemble : même progression pour tous.
      const k = (1 - t) * (axle === "structure" ? ease(rig.explode.structure, 0, 1) : ease(rig.explode[axle as Axle], from, to));
      if (at && k > 0) at.set(at.x + x * k, at.y + y * k, at.z + z * k);
    }
    // Une fois l'éclaté refermé, le contenu d'un carter opaque n'est plus dessiné.
    if (group.current && at) group.current.visible = !enclosed || rig.explode.moteur > 0.001 || rig.explode.transmission > 0.001;
    if (line.current && at) {
      line.current.visible = at.lengthSq() > 1e-3;
      const end = line.current.geometry.attributes.position;
      if (end.getX(1) !== at.x || end.getY(1) !== at.y || end.getZ(1) !== at.z) {
        end.setXYZ(1, at.x, at.y, at.z);
        end.needsUpdate = true;
      }
    }
  });

  const state = useMemo(
    () => ({ cutBy, side, glow: selected ? 0.55 : hovered ? 0.2 : 0, ghost, section, tint }),
    [cutBy, side, selected, hovered, ghost, section, tint],
  );

  // Un point situé dans la moitié retirée par la coupe ne doit pas intercepter le clic.
  const cutAway = (e: ThreeEvent<PointerEvent | MouseEvent>) =>
    e.object.userData.clip === true && rig.planes[cutBy][side].distanceToPoint(e.point) < -0.001;

  // Un même objet peut porter un repère différent selon l'onglet affiché.
  const marker = () => markerOf(id, useWorkshop.getState().focus);

  return (
    <PartContext.Provider value={state}>
      <group
        ref={group}
        userData={{ anchor }}
        onClick={(e) => {
          if (e.delta > 5 || cutAway(e)) return;
          e.stopPropagation();
          useWorkshop.getState().select(marker());
        }}
        onDoubleClick={(e) => {
          if (cutAway(e)) return;
          e.stopPropagation();
          useWorkshop.getState().goTo("piece", id);
        }}
        onPointerMove={(e) => {
          if (cutAway(e)) return;
          e.stopPropagation();
          if (useWorkshop.getState().hovered !== marker()) useWorkshop.getState().hover(marker());
        }}
        onPointerOut={() => {
          if (designates(useWorkshop.getState().hovered, id)) useWorkshop.getState().hover(null);
        }}
      >
        {shown && children}
      </group>
      {shown && (
        <lineSegments ref={line} geometry={leader} position={anchor} visible={false} frustumCulled={false} raycast={noRaycast}>
          <lineBasicMaterial color={selected ? SELECT : axleOf(id) === "structure" ? "#c4456b" : "#6f7e8a"} transparent opacity={0.6} />
        </lineSegments>
      )}
    </PartContext.Provider>
  );
}
