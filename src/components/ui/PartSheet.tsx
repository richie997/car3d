"use client";

import type { ReactNode } from "react";
import { type Axle, axleOf, bodyOf, brake, code, drive, elec, hab, hull, motor, partById, PARTS, piecesOf, rear, steer, sys, twinsOf, under, wholeOf } from "@/lib/parts";
import { type Focus, type Section, useWorkshop, type Zone } from "@/lib/store";
import { CIRCUIT_PARTS, CIRCUITS } from "@/lib/wiring";
import { Button, Icon } from "./controls";

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line px-5 py-4">
      <h3 className="mb-1 text-[13px] font-semibold text-soft">{title}</h3>
      {children}
    </section>
  );
}

const INTROS: Record<Focus, { title: string; path: number[] }> = {
  avant: { title: "Pour comprendre le train MacPherson, suivez ces quatre pièces :", path: [2, 4, 11, 5] },
  arriere: { title: "Pour comprendre l'essieu à traverse déformable, suivez ces quatre pièces :", path: [3, 2, 1, 5].map(rear) },
  direction: { title: "Pour suivre le mouvement du volant jusqu'aux roues, dans l'ordre :", path: [8, 5, 6, 9, 1, 2, 3, 10].map(steer) },
  freinage: { title: "Pour suivre la pression, de la pédale aux roues :", path: [1, 3, 8, 32, 15, 24].map(brake) },
  structure: { title: "Pour voir comment la caisse relie les deux trains :", path: [15, 13, 3, 18, 5, 4, 16].map(hull) },
  transmission: { title: "Pour suivre le mouvement, du moteur aux roues :", path: [1, 2, 3, 16, 17, 33, 34, 40, 50, 51].map(drive) },
  moteur: { title: "Pour suivre l'effort, de la combustion à l'embrayage :", path: [12, 13, 9, 8, 6, 15].map(motor) },
  distribution: { title: "Pour suivre la courroie, du vilebrequin aux soupapes :", path: [...[2, 1, 5, 3].map(sys), motor(19), motor(26), motor(21), sys(7)] },
  injection: { title: "Pour suivre le gazole, du réservoir au cylindre :", path: [9, 11, 13, 14, 17, 20, 22, 23].map(sys) },
  air: { title: "Pour suivre l'air, du filtre au cylindre :", path: [26, 27, 28, 29, 33, 34, 35, 37, 38].map(sys) },
  refroidissement: { title: "Pour suivre le liquide autour de la boucle :", path: [40, 41, 42, 45, 44, 47, 46, 49].map(sys) },
  echappement: { title: "Pour suivre les gaz, du moteur à la sortie :", path: [51, 52, 53, 54, 55, 56, 58].map(sys) },
  soubassement: { title: "Une pièce pour découvrir chaque réseau :", path: [1, 8, 11, 17, 22, 26].map(under) },
  electricite: { title: "Pour suivre un démarrage, de la clé à la recharge :", path: [1, 14, 58, 19, 12, 11, 26, 6].map(elec) },
  habitacle: { title: "Pour découvrir le poste de conduite, dans l'ordre :", path: [6, 7, 4, 11, 12, 13, 15, 32].map(hab) },
  complet: { title: "Pour comparer les deux trains, suivez ces quatre pièces :", path: [2, 14, rear(2), rear(1)] },
  simulations: { title: "Pour suivre une simulation, du poste de conduite aux roues :", path: [hab(6), brake(2), drive(11), motor(12), drive(16), drive(33), 5] },
};

/** Point de départ propre à chaque sous-rubrique. */
const ZONE_INTROS: Record<Zone, { title: string; path: number[] }> = {
  embrayage: { title: "Pour suivre le débrayage, de la pédale à l'arbre primaire :", path: [13, 11, 9, 7, 6, 5, 3, 2, 16].map(drive) },
  boite: { title: "Pour suivre un changement de rapport :", path: [30, 31, 27, 25, 26, 17].map(drive) },
  differentiel: { title: "Pour suivre le mouvement jusqu'aux deux sorties :", path: [32, 33, 34, 36, 35, 37].map(drive) },
  arbres: { title: "Pour suivre le mouvement du différentiel à la roue :", path: [43, 44, 40, 42, 50, 51].map(drive) },
  bloc: { title: "Pour comprendre le bas du moteur :", path: [1, 2, 3, 4].map(motor) },
  equipage: { title: "Pour suivre l'effort du piston au volant moteur :", path: [12, 13, 9, 11, 8, 6, 15].map(motor) },
  culasse: { title: "Pour comprendre le haut du moteur :", path: [16, 17, 18].map(motor) },
  soupapes: { title: "Pour suivre l'ouverture d'une soupape :", path: [19, 20, 26, 24, 21, 23].map(motor) },
  lubrification: { title: "Pour suivre l'huile, du carter aux paliers :", path: [27, 29, 31, 30, 33, 32].map(motor) },
  carburant: { title: "Pour suivre le gazole sous la voiture :", path: [2, 1, 6, 3, 4, 5].map(under) },
  freins: { title: "Pour suivre la pression jusqu'aux roues :", path: [8, 9, 10].map(under) },
  cables: { title: "Pour suivre la traction du levier :", path: [13, 11, 12].map(under) },
  echap: { title: "Pour suivre les gaz sous la voiture :", path: [14, 15, 16, 17, 18, 19].map(under) },
  reseau: { title: "Les seuls faisceaux présents sous la caisse :", path: [22, 23, 24, 25].map(under) },
  protections: { title: "Ce qui protège et tient les réseaux :", path: [26, 27, 28, 21, 29, 30].map(under) },
  alimentation: { title: "Pour suivre le courant, de la batterie à la recharge :", path: [1, 4, 14, 12, 11, 13, 6, 9].map(elec) },
  commande: { title: "Pour suivre une commande protégée :", path: [15, 17, 18, 19, 20, 25].map(elec) },
  gestion: { title: "Des capteurs aux actionneurs :", path: [27, 28, 29, 30, 26, 37, 38, 42].map(elec) },
  securite: { title: "Freinage et protection des occupants :", path: [46, 45, 48, 52, 53, 54, 56].map(elec) },
  eclairage: { title: "Du commodo aux feux :", path: [59, 60, 61, 63, 64, 69].map(elec) },
  habitacle: { title: "Quelques équipements à observer :", path: [70, 72, 76, 75, 83, 80].map(elec) },
  diagnostic: { title: "De la prise aux calculateurs :", path: [88, 86, 87].map(elec) },
  poste: { title: "Du volant aux pédales :", path: [6, 7, 10, 11, 12, 13, 15].map(hab) },
  places: { title: "Des armatures aux appuie-têtes :", path: [26, 28, 32, 33, 35, 36, 37].map(hab) },
  retenue: { title: "De la ceinture aux airbags :", path: [42, 43, 44, 48, 51].map(hab) },
  garniture: { title: "Des portes au pavillon :", path: [52, 54, 58, 60, 62, 66].map(hab) },
  bagages: { title: "Du plancher au hayon :", path: [68, 70, 72, 75].map(hab) },
};

/** Pièces internes, mieux visibles dans une coupe. */
const INSIDE: Record<Section, { ids: number[]; label: string }> = {
  amortisseur: { ids: [5, 9, 10, 19, 20], label: "Observer dans la vue en coupe" },
  tambour: { ids: [...[7, 8, 9, 14, 15, 16, 17, 18, 19, 22].map(rear), ...[20, 21, 22, 23, 24, 25, 26, 27, 28, 41].map(brake)], label: "Observer dans la coupe du tambour" },
  cremaillere: { ids: [21, ...[1, 2, 4, 9].map(steer)], label: "Observer dans la coupe de crémaillère" },
  servo: { ids: [2, 3, 4, 8, 9].map(brake), label: "Observer dans la coupe du servo-frein" },
  etrier: { ids: [14, 15, 16, 17, 18, 19].map(brake), label: "Observer dans la coupe de l'étrier" },
  embrayage: { ids: [2, 3, 4, 5, 6, 7, 8, 9, 10, 14].map(drive), label: "Observer dans la coupe d'embrayage" },
  boite: { ids: [15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29].map(drive), label: "Observer dans la coupe de boîte" },
  differentiel: { ids: [32, 33, 34, 35, 36, 37, 38, 39].map(drive), label: "Observer dans la coupe du différentiel" },
  joint: { ids: [40, 41, 42, 43, 44, 45, 46, 47, 48].map(drive), label: "Observer dans la coupe des joints" },
  moteurLong: { ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16, 18, 19, 20, 27, 29, 30, 31, 32, 34, 35, 36].map(motor), label: "Observer dans la coupe longitudinale" },
  moteurTrans: { ids: [13, 14, 17, 21, 22, 23, 24, 25, 26].map(motor), label: "Observer dans la coupe transversale" },
  turbo: { ids: [28, 29, 30, 33, 52].map(sys), label: "Observer dans la coupe du turbo" },
  pompeHP: { ids: [4, 14, 15].map(sys), label: "Observer dans la coupe de la pompe" },
  injecteur: { ids: [20, 21].map(sys), label: "Observer dans la coupe de l'injecteur" },
};

const TAB_NAMES: Record<Axle, string> = {
  avant: "Train avant",
  arriere: "Train arrière",
  direction: "Direction",
  freinage: "Freinage",
  structure: "Structure",
  transmission: "Transmission",
  moteur: "Moteur K9K",
  distribution: "Distribution",
  injection: "Injection",
  air: "Admission et turbo",
  refroidissement: "Refroidissement",
  echappement: "Échappement",
  soubassement: "Soubassement et réseaux",
  electricite: "Électricité",
  habitacle: "Habitacle",
};

/** Repères cliquables au fil d'une phrase. */
function Refs({ ids, tab = false }: { ids: number[]; tab?: boolean }) {
  const select = useWorkshop((s) => s.select);
  return ids.map((id, i) => (
    <span key={id}>
      {i > 0 && (i === ids.length - 1 ? " et " : ", ")}
      <button
        type="button"
        onClick={() => select(id)}
        title={partById(id).name}
        className="font-medium text-pick underline underline-offset-2"
      >
        {code(id)}
      </button>
      {tab && `, onglet ${TAB_NAMES[axleOf(id)]}`}
    </span>
  ));
}

const JOINTS = {
  soudé: { badge: "Élément soudé", note: "Soudé au reste de la caisse : la vue éclatée l'écarte pour montrer sa forme, pas parce qu'il se démonte." },
  mixte: { badge: "Partie soudée, partie vissée", note: "Le renfort est soudé à la caisse. Seul le palier se démonte." },
  intégré: { badge: "Partie intégrée", note: "Fait corps avec la pièce qui la porte et ne se démonte pas seule. Isolée, elle garde cette pièce en transparence ; masquée, elle la masque aussi." },
} as const;

function Badge({ children }: { children: ReactNode }) {
  return <span className="rounded border border-line bg-field px-2 py-0.5 text-[13px] font-medium">{children}</span>;
}

/** Fiche d'un circuit électrique isolé. */
function CircuitSheet() {
  const circuit = useWorkshop((s) => s.circuit);
  const off = useWorkshop((s) => s.circuit !== null && s.unwired.includes(s.circuit));
  const { setCircuit, toggleCircuit } = useWorkshop.getState();
  if (!circuit) return null;
  const info = CIRCUITS[circuit];
  return (
    <article className="text-[15px] leading-relaxed">
      <header className="px-5 pb-4 pt-5">
        <h2 className="flex items-center gap-3 font-cond text-2xl font-semibold leading-tight">
          <span className="size-4 shrink-0 rounded-full" style={{ background: info.color }} /> Circuit : {info.name.toLowerCase()}
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button onClick={() => setCircuit(null)}>Tous les circuits</Button>
          <Button active={off} onClick={() => toggleCircuit(circuit)}>
            <Icon name="eyeOff" /> Masquer
          </Button>
        </div>
      </header>
      <Block title="Fonction">
        <p>{info.role}</p>
      </Block>
      <Block title="Principe de fonctionnement">
        <p>{info.how}</p>
      </Block>
      <Block title="Organes reliés">
        <p>
          <Refs ids={CIRCUIT_PARTS[circuit].map(elec)} />
        </p>
      </Block>
      <Block title="Fidélité de la représentation">
        <p>
          Les trajets montrent quels organes sont reliés. Les couleurs désignent des familles de circuits, pas des fils. Ce n&apos;est pas un schéma constructeur : ni brochage, ni section, ni calibre de fusible.
        </p>
      </Block>
    </article>
  );
}

function Welcome() {
  const select = useWorkshop((s) => s.select);
  const zone = useWorkshop((s) => s.zone);
  const focus = useWorkshop((s) => s.focus);
  const intro = zone ? ZONE_INTROS[zone] : INTROS[focus];
  return (
    <div className="px-5 py-5 text-[15px] leading-relaxed">
      <h2 className="font-cond text-2xl font-semibold leading-tight">Choisissez une pièce</h2>
      <p className="mt-2">
        Cliquez dans la scène ou dans la liste : la fiche explique à quoi sert la pièce, où elle se trouve et comment elle fonctionne.
      </p>
      <p className="mt-4 font-medium">{intro.title}</p>
      <ol className="mt-2 space-y-1">
        {intro.path.map((id) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => select(id)}
              className="flex w-full items-baseline gap-3 rounded border border-line bg-field px-3 py-2 text-left hover:border-soft"
            >
              <span className="shrink-0 whitespace-nowrap font-cond font-semibold tabular-nums text-soft">{code(id)}</span>
              {partById(id).name}
            </button>
          </li>
        ))}
      </ol>
      <h3 className="mt-6 font-semibold">Limites du modèle</h3>
      <p className="mt-1 text-soft">
        Toutes les formes sont des géométries originales, dessinées pour l&apos;enseignement sans plan ni cote Renault. Elles ne conviennent ni au dimensionnement, ni à la commande de pièces, ni à la réparation. Le moteur K9K 702 est la référence pédagogique probable : proportions, calage et trajets internes sont approximatifs. Les faisceaux, conduites et circuits montrent des liaisons, pas un tracé certifié. Aucun code de défaut n&apos;est réel. Rapports de boîte, nombres de dents, type de boîte et joints de transmission ne sont pas des données du véhicule. L&apos;assistance de direction dépend de la version. Les tambours arrière, l&apos;ABS, la répartition des circuits et le tracé des canalisations sont à confirmer sur le véhicule. La caisse est simplifiée : aucune conclusion n&apos;est possible sur sa résistance ou son comportement en cas de choc.
      </p>
    </div>
  );
}

export function PartSheet() {
  const selected = useWorkshop((s) => s.selected);
  const hidden = useWorkshop((s) => s.selected !== null && s.hidden.includes(bodyOf(s.selected)));
  const isolated = useWorkshop((s) => s.isolated !== null && s.isolated === s.selected);
  const circuit = useWorkshop((s) => s.circuit);
  const { select, isolate, toggleHidden, goTo, setSection } = useWorkshop.getState();
  if (selected === null) return circuit ? <CircuitSheet /> : <Welcome />;

  const part = partById(selected);
  const step = (d: number) => select(((part.id - 1 + d + PARTS.length) % PARTS.length) + 1);
  const twins = twinsOf(part.id);
  const pieces = piecesOf(part.id);
  const whole = wholeOf(part.id);
  const section = (Object.keys(INSIDE) as Section[]).find((key) => INSIDE[key].ids.includes(part.id));

  return (
    <article key={part.id} className="text-[15px] leading-relaxed">
      <header className="px-5 pb-4 pt-5">
        <div className="flex items-start gap-4">
          <span className="font-cond whitespace-nowrap text-4xl font-semibold leading-none tabular-nums text-pick">{code(part.id)}</span>
          <div className="min-w-0 flex-1">
            <h2 className="text-balance font-cond text-2xl font-semibold leading-[1.1]">{part.name}</h2>
            <p className="mt-1 text-sm text-soft">
              {part.group}, quantité : {part.count}
            </p>
            {(part.unsure || part.joint) && (
              <p className="mt-2 flex flex-wrap gap-1.5">
                {part.joint && <Badge>{JOINTS[part.joint].badge}</Badge>}
                {part.unsure && <Badge>{/optionnel|selon équipement|selon finition/i.test(`${part.caution ?? ""} ${part.count}`) ? "Équipement optionnel" : "Variante à confirmer"}</Badge>}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => select(null)}
            aria-label="Fermer la fiche"
            className="-mr-2 -mt-1 grid size-9 shrink-0 place-items-center text-soft hover:text-ink"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <Button className="px-1" active={isolated} onClick={() => isolate(isolated ? null : part.id)}>
            <Icon name="isolate" /> Isoler
          </Button>
          <Button className="px-1" active={hidden} onClick={() => toggleHidden(part.id)}>
            <Icon name={hidden ? "eyeOff" : "eye"} /> Masquer
          </Button>
          <Button className="px-1" disabled={hidden} onClick={() => goTo("piece", part.id)}>
            <Icon name="frame" /> Cadrer
          </Button>
        </div>
        {section && (
          <Button className="mt-2 w-full" onClick={() => setSection(section)}>
            {INSIDE[section].label}
          </Button>
        )}
        {twins.length > 0 && (
          <p className="mt-3 text-sm leading-snug text-soft">
            {twins.length > 1 ? "Désigne aussi les pièces " : "La même pièce porte aussi le repère "}
            <Refs ids={twins} tab />.
          </p>
        )}
        {pieces.length > 0 && (
          <p className="mt-3 text-sm leading-snug text-soft">
            Cet ensemble comprend les sous-pièces <Refs ids={pieces} />.
          </p>
        )}
        {whole !== null && (
          <p className="mt-3 text-sm leading-snug text-soft">
            Sous-pièce de l&apos;ensemble <Refs ids={[whole]} tab />.
          </p>
        )}
        {part.joint && (
          <p className="mt-3 text-sm leading-snug text-soft">
            {JOINTS[part.joint].note}
          </p>
        )}
      </header>

      <Block title="Fonction">
        <p>{part.role}</p>
      </Block>
      <Block title="Emplacement">
        <p>{part.position}</p>
      </Block>
      <Block title="Liaisons">
        <ul className="-mx-2">
          {part.links.map((l) => (
            <li key={l.id}>
              <button
                type="button"
                onClick={() => select(l.id)}
                className="flex w-full items-baseline gap-3 rounded px-2 py-1.5 text-left hover:bg-wash"
              >
                <span className="shrink-0 whitespace-nowrap font-cond font-semibold tabular-nums text-pick">{code(l.id)}</span>
                <span>
                  <span className="font-medium">{partById(l.id).name}</span>
                  <span className="block text-sm leading-snug text-soft">{l.how}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Block>
      <Block title="Principe de fonctionnement">
        <p>{part.principle}</p>
      </Block>
      <Block title="Matière habituelle">
        <p>{part.material}</p>
      </Block>
      {part.caution && (
        <Block title="Fidélité de la représentation">
          <p>{part.caution}</p>
        </Block>
      )}

      <nav className="flex gap-2 border-t border-line px-5 py-4" aria-label="Parcourir les fiches">
        <Button className="flex-1" onClick={() => step(-1)}>
          Précédente
        </Button>
        <Button className="flex-1" onClick={() => step(1)}>
          Suivante
        </Button>
      </nav>
    </article>
  );
}
