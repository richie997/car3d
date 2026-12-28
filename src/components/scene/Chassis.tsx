"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, type Group } from "three";
import { hullLevel, useWorkshop } from "@/lib/store";
import { box, merge, type P2, type P3, rod } from "./builders";
import { chassisLift } from "./rig";
import { bottomAt, GLASS_FRONT, GLASS_REAR, grid, halfWidth, skin, topAt } from "./structureGeometry";

/**
 * Carrosserie extérieure et planche de bord : une silhouette de petite berline à hayon, dessinée à l'œil.
 * Elle sert de contexte et n'est ni cotée ni sélectionnable. La caisse porteuse est dans `Structure`.
 */

const flank = (s: number) =>
  grid(150, 18, (u, v) => {
    const z = 7.3 - u * 37.6;
    const lo = bottomAt(z);
    const y = lo + (Math.max(topAt(z), lo) - lo) * v;
    return [s * halfWidth(y, z), y, z];
  });

/** Vitre latérale, délimitée par la ligne de caisse et le pavillon. */
const sideGlass = (s: number, from: number, to: number) =>
  grid(24, 6, (u, v) => {
    const z = from + (to - from) * u;
    const lo = 6.55;
    const y = lo + (Math.max(topAt(z) - 0.75, lo) - lo) * v;
    return [s * (halfWidth(y, z) + 0.03), y, z];
  });

const shell = merge(flank(1), flank(-1), skin(7.3, GLASS_FRONT[0]), skin(GLASS_FRONT[1], GLASS_REAR[0]), skin(GLASS_REAR[1], -30.3));
const glass = merge(
  skin(...GLASS_FRONT),
  skin(...GLASS_REAR),
  ...[1, -1].flatMap((s) => [sideGlass(s, -4.2, -14), sideGlass(s, -14.7, -23.6)]),
);

/** Lignes de caractère, pour lire la silhouette même très transparente. */
const outline = (() => {
  const pos: number[] = [];
  const path = (pts: P3[]) => {
    for (let i = 1; i < pts.length; i++) pos.push(...pts[i - 1], ...pts[i]);
  };
  const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  for (const s of [1, -1]) {
    const on = (y: number, z: number): P3 => [s * (halfWidth(y, z) + 0.02), y, z];
    path(steps(7.3, -30.3, 160).map((z) => on(topAt(z), z)));
    path(steps(7.2, -30.2, 260).map((z) => on(bottomAt(z), z)));
    path(steps(5.4, -28.4, 60).map((z) => on(Math.min(topAt(z), 4.4), z)));
    path(steps(-1, 6.5, 20).map((y) => on(y, -4)));
    path(steps(-1, 10.6, 24).map((y) => on(y, -14.35)));
    for (const [a, b] of [[-4.2, -14], [-14.7, -23.6]]) {
      path(steps(a, b, 24).map((z) => on(Math.max(topAt(z) - 0.75, 6.55), z)));
      path([on(6.55, a), on(6.55, b)]);
      path(steps(6.55, Math.max(topAt(b) - 0.75, 6.55), 10).map((y) => on(y, b)));
    }
  }
  for (const z of [-2.5, -8, -24.8, -28.4]) {
    path(steps(-1, 1, 14).map((k): P3 => [k * halfWidth(topAt(z), z), topAt(z) + 0.28 * (1 - k * k), z]));
  }
  return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(pos, 3));
})();

/** Profil de la planche de bord en [z, y], du pare-brise vers les genoux. */
const DASH: P2[] = [[-3, 6.1], [-5.4, 6.4], [-8, 6.42], [-8.9, 6.1], [-9, 5.75], [-8.5, 5.1], [-7.4, 4.7]];

const cabin = merge(
  // Planche de bord simplifiée, sa traverse et la casquette d'instruments ; la colonne s'y accroche.
  grid(1, DASH.length - 1, (u, v) => {
    const [z, y] = DASH[Math.round(v * (DASH.length - 1))];
    return [-6.7 + u * 13.4, y, z];
  }),
  rod([-6.7, 5.5, -8.2], [6.7, 5.5, -8.2], 0.2),
  box(2.9, 0.12, 1.5, [3.4, 6.95, -8.2], 0.05),
  box(0.12, 0.6, 1.4, [4.8, 6.7, -8.2], 0.04),
  box(0.12, 0.6, 1.4, [2, 6.7, -8.2], 0.04),
);

const none = () => null;

export function Chassis() {
  const group = useRef<Group>(null);
  const level = useWorkshop(hullLevel);
  const body = useWorkshop((s) => s.body);
  const visible = useWorkshop((s) => s.focus !== "structure" && s.isolated === null && !s.section && (s.zone === null || s.focus === "soubassement" || s.focus === "electricite" || s.focus === "habitacle"));
  const realCabin = useWorkshop((s) => s.focus === "habitacle" || s.focus === "complet" || s.focus === "simulations");

  useFrame(() => group.current?.position.setY(chassisLift()));

  if (!visible || level <= 0.005) return <group ref={group} />;
  const solid = level > 0.97;
  // La peau extérieure reste plus légère que la structure, sauf à pleine opacité.
  const skinOpacity = solid ? 1 : level * level * 0.75;

  return (
    <group ref={group}>
      {!realCabin && (
        <mesh geometry={cabin} raycast={none} receiveShadow={solid} renderOrder={1}>
          <meshStandardMaterial
            key={solid ? "s" : "t"}
            color="#8a9dab"
            metalness={0.2}
            roughness={0.6}
            side={DoubleSide}
            transparent={!solid}
            opacity={solid ? 1 : level * 0.85}
            depthWrite={solid}
          />
        </mesh>
      )}
      {body && (
        <>
          <mesh geometry={shell} raycast={none} renderOrder={2}>
            <meshStandardMaterial
              key={solid ? "s" : "t"}
              color="#b9c6cf"
              metalness={0.3}
              roughness={0.4}
              side={DoubleSide}
              transparent={!solid}
              opacity={skinOpacity}
              depthWrite={solid}
            />
          </mesh>
          <mesh geometry={glass} raycast={none} renderOrder={3}>
            <meshStandardMaterial
              color="#48606f"
              metalness={0.1}
              roughness={0.1}
              side={DoubleSide}
              transparent
              opacity={Math.max(0.05, level * 0.45)}
              depthWrite={false}
            />
          </mesh>
          <lineSegments geometry={outline} raycast={none} renderOrder={4}>
            <lineBasicMaterial color="#445763" transparent opacity={0.2 + level * 0.5} />
          </lineSegments>
        </>
      )}
    </group>
  );
}
