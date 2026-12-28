import type { Group, PartInfo } from "./parts.ts";

/** Premier identifiant interne de chaque ensemble, moins un. Vérifié par les tests. */
export const BASE = { av: 0, ar: 29, dir: 53, fr: 63, ca: 104, tr: 123, mo: 174, sy: 212, sb: 270, el: 300, ha: 388 } as const;

/** Liaison vers une pièce d'un autre ensemble : un numéro négatif désigne un identifiant interne. */
export const to = Object.fromEntries(Object.entries(BASE).map(([key, start]) => [key, (n: number) => -(start + n)])) as Record<
  keyof typeof BASE,
  (n: number) => number
>;

type Extra = Pick<PartInfo, "caution" | "unsure" | "joint">;
/** Repère, nom, quantité, fonction, emplacement, liaisons, principe, matière, réserves. */
export type Row = [number, string, string, string, string, [number, string][], string, string, Extra?];

/** Fiches d'une même famille, écrites sous forme compacte. */
export const sheets = (group: Group, rows: Row[]): PartInfo[] =>
  rows.map(([id, name, count, role, position, links, principle, material, extra]) => ({
    id,
    name,
    group,
    count,
    role,
    position,
    links: links.map(([target, how]) => ({ id: target, how })),
    principle,
    material,
    ...extra,
  }));
