"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import type { BufferGeometry } from "three";
import { elec } from "@/lib/parts";
import { useWorkshop, type Zone, zoneOf } from "@/lib/store";
import { activeLinks, type Circuit, CIRCUIT_KEYS, CIRCUITS, lightStep, type Wire, WIRES } from "@/lib/wiring";
import { strands } from "./electricGeometry";
import { Dots } from "./Flows";
import { rig } from "./rig";
import { OnBody } from "./Systems";

/** Le circuit de communication est dessiné par ses propres repères, EL-25 et EL-87. */
const DRAWN = CIRCUIT_KEYS.filter((c) => c !== "communication");
const cache = new Map<string, BufferGeometry | null>();
/** Brins d'un circuit, réduits si besoin à ceux qui desservent une famille d'organes. */
function brins(circuit: Circuit, zone: Zone | null) {
  const key = `${circuit}-${zone}`;
  if (!cache.has(key)) {
    const keep = (a: number, b: number) => zone === null || zoneOf(elec(a)) === zone || zoneOf(elec(b)) === zone;
    cache.set(key, WIRES.some((w) => w.circuit === circuit && keep(w.from, w.to)) ? strands(circuit, 0.034, keep) : null);
  }
  return cache.get(key) ?? null;
}

let clock = 0;
const phase = () => clock;

const isOn = (w: Wire, links: [number, number][]) => links.some(([a, b]) => (w.from === a && w.to === b) || (w.from === b && w.to === a));

/** Points qui parcourent les liaisons actives du scénario affiché. */
function Signals() {
  const [key, setKey] = useState("");
  useFrame((_, dt) => {
    const s = useWorkshop.getState();
    if (s.playing) clock = (clock + (Math.min(dt, 0.05) * s.speed) / 5) % 1;
    const links = activeLinks(s.anim, rig.value);
    const lamps = s.anim === "eclairage" ? lightStep(rig.value).lamps : [];
    const side = lamps.includes("gauche") === lamps.includes("droite") ? 0 : lamps.includes("gauche") ? 1 : -1;
    const next = WIRES.flatMap((w, i) => {
      const live = links === "communication" ? w.circuit === "communication" : links !== null && isOn(w, links);
      const other = side !== 0 && (w.from === 61 || w.to === 61) && w.points.at(-1)![0] * side < 0;
      const off = s.unwired.includes(w.circuit) || (s.circuit !== null && s.circuit !== w.circuit);
      return live && !other && !off ? [i] : [];
    }).join();
    if (next !== key) setKey(next);
  });
  const groups = useMemo(() => {
    const live = key ? key.split(",").map((i) => WIRES[Number(i)]) : [];
    return CIRCUIT_KEYS.map((c) => ({ c, paths: live.filter((w) => w.circuit === c).map((w) => w.points) })).filter((g) => g.paths.length > 0);
  }, [key]);
  return groups.map((g) => <Dots key={`${g.c}-${key}`} paths={g.paths} color={CIRCUITS[g.c].color} size={0.12} gap={0.9} pace={20} tension={0} phase={phase} />);
}

/** Câblage pédagogique : un tracé par circuit, visible dans l'onglet Électricité. */
export function Wiring() {
  const shown = useWorkshop((s) => s.focus === "electricite" && s.isolated === null && s.section === null && s.explode.electricite === 0);
  const circuit = useWorkshop((s) => s.circuit);
  const unwired = useWorkshop((s) => s.unwired);
  const zone = useWorkshop((s) => s.zone);
  const active = useWorkshop((s) => s.anim !== null);
  useEffect(() => {
    if (!active) clock = 0;
  }, [active]);
  if (!shown) return null;
  return (
    <OnBody>
      {DRAWN.map((c) => {
        const geo = (circuit === null ? !unwired.includes(c) : circuit === c) ? brins(c, zone) : null;
        return (
          geo && (
            <mesh key={c} geometry={geo} raycast={() => null}>
              <meshStandardMaterial color={CIRCUITS[c].color} roughness={0.5} metalness={0.05} />
            </mesh>
          )
        );
      })}
      {active && <Signals />}
    </OnBody>
  );
}
