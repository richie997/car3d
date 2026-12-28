"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { axleOf, bodiesOf, bodyOf, code, elec, GROUPS, markerOf, searchParts } from "@/lib/parts";
import { useWorkshop, ZONE_GROUP } from "@/lib/store";
import { STRUCTURE_COLORS } from "@/lib/structureParts";
import { CIRCUIT_PARTS, CIRCUITS } from "@/lib/wiring";
import { Icon } from "./controls";

export function PartsList({ onPick }: { onPick?: () => void }) {
  const [query, setQuery] = useState("");
  const focus = useWorkshop((s) => s.focus);
  const zone = useWorkshop((s) => s.zone);
  const circuit = useWorkshop((s) => s.circuit);
  const selected = useWorkshop((s) => s.selected);
  const hovered = useWorkshop((s) => s.hovered);
  const hidden = useWorkshop((s) => s.hidden);
  const isolated = useWorkshop((s) => s.isolated);
  const { select, hover, toggleHidden, showAll } = useWorkshop.getState();
  const list = useRef<HTMLDivElement>(null);

  const groups = useMemo(() => {
    // Sans recherche, la liste suit le train affiché ; une recherche porte sur tous les ensembles.
    const found = searchParts(query).filter(
      (p) =>
        query.trim() !== "" ||
        focus === "complet" ||
        focus === "simulations" ||
        (axleOf(p.id) === focus &&
          (zone === null || p.group === ZONE_GROUP[zone]) &&
          (circuit === null || CIRCUIT_PARTS[circuit].includes(p.id - elec(0)))),
    );
    return GROUPS.map((name) => ({ name, parts: found.filter((p) => p.group === name) })).filter(
      (g) => g.parts.length > 0,
    );
  }, [query, focus, zone, circuit]);
  const masked = new Set(hidden.map((id) => markerOf(id, focus))).size;
  const total = groups.reduce((n, g) => n + g.parts.length, 0);

  // Une sélection faite dans la scène amène la ligne correspondante à l'écran.
  useEffect(() => {
    if (selected === null) return;
    list.current?.querySelector(`[data-part="${selected}"]`)?.scrollIntoView({ block: "nearest" });
  }, [selected, focus]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-line p-3">
        <label className="flex h-10 items-center gap-2 rounded border border-line bg-field px-3 focus-within:border-ink">
          <Icon name="search" />
          <span className="sr-only">Rechercher une pièce</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && groups[0]) {
                select(groups[0].parts[0].id);
                onPick?.();
              }
            }}
            placeholder="Nom ou repère, ex. TR-03"
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-soft"
          />
        </label>
        <div className="mt-2 flex min-h-6 items-center justify-between text-[13px] text-soft">
          <span aria-live="polite">
            {total} {total > 1 ? "pièces" : "pièce"}
            {circuit && `, circuit ${CIRCUITS[circuit].name.toLowerCase()}`}
            {masked > 0 && `, ${masked} masquée${masked > 1 ? "s" : ""}`}
          </span>
          {(hidden.length > 0 || isolated !== null) && (
            <button type="button" onClick={showAll} className="font-medium text-pick underline underline-offset-2">
              Tout afficher
            </button>
          )}
        </div>
      </div>

      <div ref={list} className="scroll min-h-0 flex-1 overflow-y-auto pb-4">
        {groups.map((g) => (
          <section key={g.name}>
            <h2 className="sticky top-0 z-10 bg-panel px-4 pb-1 pt-3 text-[13px] font-semibold text-soft">
              {STRUCTURE_COLORS[g.name] && (
                <span className="mr-2 inline-block size-2.5 rounded-sm" style={{ background: STRUCTURE_COLORS[g.name] }} />
              )}
              {g.name}
            </h2>
            <ul>
              {g.parts.map((p) => {
                const active = selected === p.id;
                const masked = hidden.includes(bodyOf(p.id));
                const off = isolated !== null ? !bodiesOf(isolated).includes(bodyOf(p.id)) : masked;
                return (
                  <li
                    key={p.id}
                    data-part={p.id}
                    onPointerEnter={() => hover(p.id)}
                    onPointerLeave={() => hover(null)}
                    className={`flex items-stretch ${
                      active ? "bg-pick-wash" : hovered === p.id ? "bg-wash" : ""
                    }`}
                  >
                    <button
                      type="button"
                      aria-current={active || undefined}
                      onClick={() => {
                        select(p.id);
                        onPick?.();
                      }}
                      className="flex min-w-0 flex-1 items-baseline gap-3 py-2 pl-4 text-left text-[15px] leading-snug"
                    >
                      <span
                        className={`w-12 shrink-0 font-cond text-base font-semibold tabular-nums ${active ? "text-pick" : "text-soft"}`}
                      >
                        {code(p.id)}
                      </span>
                      <span className={off ? "text-soft line-through decoration-1" : active ? "font-medium" : ""}>
                        {p.name}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleHidden(p.id)}
                      aria-label={`${masked ? "Afficher" : "Masquer"} : ${p.name}`}
                      className="grid w-11 shrink-0 place-items-center text-soft hover:text-ink"
                    >
                      <Icon name={masked ? "eyeOff" : "eye"} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {total === 0 && (
          <p className="px-4 py-6 text-[15px] text-soft">
            Aucune pièce ne correspond à « {query} ». Essayez un autre mot, par exemple « rotule », ou un repère, comme AV-05, AR-16, DIR-05, FR-15, TR-33, MO-06, IN-20 ou EL-11.
          </p>
        )}
      </div>
    </div>
  );
}
