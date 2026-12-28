"use client";

import { useEffect, useState } from "react";
import { rig } from "@/components/scene/rig";
import { CYLINDERS, STROKES, strokeOf, thermostatAt, wastegateAt } from "@/lib/engine";
import { code, elec, motor, partById, sys } from "@/lib/parts";
import { type Anim, type Focus, useWorkshop, type View, type Zone } from "@/lib/store";
import { type Fluid, FLUIDS } from "@/lib/systemParts";
import { NETWORKS } from "@/lib/underbodyParts";
import { CIRCUIT_KEYS, CIRCUITS, LIGHT_STEPS, lightStep, LOCK_STEPS, lockAt, START_STEPS, startAt, startStep, TELLTALE_STEPS, telltaleStep, UNITS } from "@/lib/wiring";
import { Button, Icon } from "./controls";

/** Textes et commandes des onglets moteur, circuits, soubassement et électricité. */

export const SYSTEM_ANIMS = {
  cycle: {
    label: "Cycle à quatre temps",
    hint: "Admission, compression, combustion, échappement : un cycle dure deux tours de vilebrequin, soit 720°. L'arbre à cames tourne deux fois moins vite. Les couleurs dans les cylindres indiquent le temps en cours. Mouvement ralenti, sans valeur de performance.",
    low: "0°",
    high: "1440°",
  },
  distribution: {
    label: "Distribution",
    hint: "La courroie crantée entraîne l'arbre à cames, la pompe haute pression et la pompe à eau. Les repères blancs suivent le défilement. L'arbre à cames fait un tour quand le vilebrequin en fait deux. Aucun calage réel n'est indiqué.",
    low: "Début",
    high: "Quatre tours",
  },
  huile: {
    label: "Circuit d'huile",
    hint: "La crépine aspire l'huile, la pompe la pousse dans le filtre, puis les galeries l'amènent aux paliers, à la culasse et au turbo. Elle retombe ensuite par gravité. Trajet qualitatif, sans pression ni débit.",
    low: "Début",
    high: "Fin",
  },
  injection: {
    label: "Circuit de gazole",
    hint: "Du réservoir au filtre, puis à la pompe haute pression et à la rampe commune. Chaque injecteur s'ouvre à son tour dans l'ordre 1-3-4-2, le surplus revient au réservoir. Aucune pression n'est chiffrée.",
    low: "Début",
    high: "Fin",
  },
  air: {
    label: "Air et turbo",
    hint: "Les gaz d'échappement font tourner la turbine, qui entraîne le compresseur par le même arbre. L'air comprimé passe dans l'échangeur puis dans le collecteur. La wastegate détourne ensuite une partie des gaz. Vitesse illustrative.",
    low: "Début",
    high: "Fin",
  },
  refroidissement: {
    label: "Circuit de liquide",
    hint: "Thermostat fermé, le liquide circule seulement dans le moteur et le chauffage. Quand il s'ouvre, le radiateur entre dans la boucle et le ventilateur l'aide. Aucune température n'est indiquée.",
    low: "Moteur froid",
    high: "Moteur chaud",
  },
  echappement: {
    label: "Gaz d'échappement",
    hint: "Du collecteur à la turbine, puis au catalyseur, au tube intermédiaire, au silencieux et à la sortie. Un conduit recycle une partie des gaz vers l'admission. Ce véhicule est représenté sans filtre à particules ni AdBlue.",
    low: "Début",
    high: "Fin",
  },
  demarrage: {
    label: "Démarrage",
    hint: "Clé de contact, autorisation de l'antidémarrage, lanceur, démarreur, rotation du moteur, puis recharge par l'alternateur. Durées et niveau de batterie sont relatifs.",
    low: "Contact coupé",
    high: "Moteur tournant",
  },
  eclairage: {
    label: "Éclairage",
    hint: "Chaque étape allume un groupe de feux et montre les liaisons parcourues. Les faisceaux sont symboliques : ils ne servent pas au réglage des projecteurs.",
    low: "Position",
    high: "Plafonnier",
  },
  essuyage: {
    label: "Essuie-glaces",
    hint: "Le moteur tourne toujours dans le même sens : une bielle transforme cette rotation en balayage des deux bras. L'essuie-glace arrière a son propre moteur.",
    low: "Repos",
    high: "Un aller-retour",
  },
  verrouillage: {
    label: "Verrouillage",
    hint: "La télécommande envoie un ordre à l'unité centrale, qui commande les moteurs de serrure. Les tirettes rouges descendent et les clignotants confirment.",
    low: "Ouvert",
    high: "Rouvert",
  },
  voyants: {
    label: "Voyants",
    hint: "Séquence d'apprentissage de huit voyants. La dernière étape montre une alerte inventée. Le combiné réel peut en comporter d'autres.",
    low: "Contact",
    high: "Alerte fictive",
  },
  diagnostic: {
    label: "Diagnostic virtuel",
    hint: "La tablette interroge les calculateurs par la prise de diagnostic. Tous les codes et toutes les valeurs sont inventés pour l'exercice.",
    low: "Début",
    high: "Fin",
  },
} satisfies Partial<Record<Anim, { label: string; hint: string; low: string; high: string }>>;

const isSystem = (anim: Anim): anim is keyof typeof SYSTEM_ANIMS => anim in SYSTEM_ANIMS;

/** Lecture instantanée ; rien pour les animations des trains. */
export function systemReadout(anim: Anim) {
  if (anim === "sieges") return `Sièges avancés ${Math.round(rig.cabin.slide * 100)} %, dossiers inclinés`;
  if (anim === "banquette") return rig.cabin.fold > 0.5 ? "Dossiers arrière rabattus" : "Dossiers arrière relevés";
  if (anim === "pedales") return `Pédales enfoncées ${Math.round(rig.cabin.throttle * 100)} %`;
  if (anim === "boiteGants") return rig.cabin.glove > 0.5 ? "Boîte à gants ouverte" : "Boîte à gants fermée";
  if (anim === "vitres") return `Vitres descendues ${Math.round(rig.cabin.glass * 100)} %`;
  if (anim === "plafonnier") return (rig.lamps.plafonnier ?? 0) > 0.4 ? "Plafonnier allumé" : "Plafonnier éteint";
  if (!isSystem(anim)) return null;
  const v = Math.max(0, rig.value);
  const crank = rig.drive.engine;
  const turn = Math.round((((crank % (4 * Math.PI)) + 4 * Math.PI) % (4 * Math.PI)) * (180 / Math.PI));
  switch (anim) {
    case "cycle":
      return `${turn}° sur 720. Cylindre 1 : ${STROKES[strokeOf(crank, 0)].toLowerCase()}`;
    case "distribution":
      return `Vilebrequin ${turn}°, arbre à cames ${Math.round(turn / 2)}°`;
    case "injection": {
      const i = CYLINDERS.findIndex((_, c) => strokeOf(crank, c) === 2);
      return `Cylindre ${i + 1} en combustion. Ordre 1-3-4-2`;
    }
    case "air":
      return wastegateAt(v) > 0.4 ? "Wastegate ouverte : la turbine est ménagée" : "Wastegate fermée : tous les gaz poussent la turbine";
    case "refroidissement":
      return thermostatAt(v) > 0.4 ? "Thermostat ouvert : radiateur en circuit" : "Thermostat fermé : petite boucle";
    case "demarrage": {
      const s = START_STEPS[Math.max(0, startStep(v))];
      return `${s.name}. Batterie : ${Math.round(startAt(v).charge * 100)} % (relatif)`;
    }
    case "eclairage":
      return lightStep(v).name;
    case "essuyage":
      return `Balayage ${Math.round(rig.wipe * 100)} %`;
    case "verrouillage":
      return LOCK_STEPS[lockAt(v).step];
    case "voyants":
      return `${telltaleStep(v).name} : ${telltaleStep(v).text}`;
    case "diagnostic":
      return "Échange fictif entre la tablette et les calculateurs";
    case "huile":
      return "De la crépine aux paliers, puis retour au carter";
    default:
      return "Du moteur vers l'arrière";
  }
}

const s = (list: number[]) => list.map(sys);
const m = (list: number[]) => list.map(motor);
const e = (list: number[]) => list.map(elec);
/** Pièces traversées, dans l'ordre. */
export const SYSTEM_CHAINS: Partial<Record<Anim, number[]>> = {
  cycle: m([21, 12, 9, 6, 19, 22]),
  distribution: s([2, 1, 3, 4, 7]),
  huile: m([27, 29, 30, 33, 32, 7, 19]),
  injection: s([9, 11, 12, 13, 14, 16, 17, 19, 20, 22]),
  air: s([26, 27, 28, 34, 35, 37]),
  refroidissement: s([7, 41, 43, 45, 44, 47]),
  echappement: s([51, 29, 54, 55, 56, 58]),
  demarrage: e([14, 58, 19, 12, 11, 13, 6, 1]),
  eclairage: e([59, 19, 15, 60, 61, 63]),
  verrouillage: e([77, 19, 76, 61]),
  essuyage: e([72, 19, 73]),
  diagnostic: e([88, 86, 87, 26, 45, 19, 53]),
};

/** Étapes directement accessibles. */
export function Steps({ anim }: { anim: Anim }) {
  const hold = useWorkshop((st) => st.hold);
  const setAnim = useWorkshop((st) => st.setAnim);
  const running = useWorkshop((st) => st.anim === anim);
  const [now, setNow] = useState(-1);
  const list =
    anim === "demarrage"
      ? START_STEPS.map((step, i) => ({ name: step.name, at: ((i ? START_STEPS[i - 1].until : 0) + step.until) / 2 }))
      : anim === "eclairage"
        ? LIGHT_STEPS.map((step, i) => ({ name: step.name, at: (i + 0.5) / LIGHT_STEPS.length }))
        : anim === "voyants"
          ? TELLTALE_STEPS.map((step, i) => ({ name: step.name, at: (i + 0.5) / TELLTALE_STEPS.length }))
          : [];
  useEffect(() => {
    const timer = setInterval(() => {
      const v = Math.max(0, rig.value);
      setNow(anim === "demarrage" ? startStep(v) : anim === "eclairage" ? LIGHT_STEPS.indexOf(lightStep(v)) : TELLTALE_STEPS.indexOf(telltaleStep(v)));
    }, 150);
    return () => clearInterval(timer);
  }, [anim]);
  if (list.length === 0) return null;
  return (
    <ol aria-label="Étapes" className="flex basis-full flex-wrap gap-1.5">
      {list.map((step, i) => (
        <li key={step.name}>
          <Button
            active={running && now === i}
            className="h-8 px-2 text-[13px]"
            onClick={() => {
              if (!running) setAnim(anim);
              hold(Math.round(step.at * 100));
            }}
          >
            {anim === "demarrage" && `${i + 1}. `}
            {step.name}
          </Button>
        </li>
      ))}
    </ol>
  );
}

const Swatch = ({ color, name }: { color: string; name: string }) => (
  <span className="flex items-center gap-1.5">
    <span className="size-2.5 rounded-full" style={{ background: color }} /> {name}
  </span>
);
const FLUIDS_OF: Partial<Record<Focus, Fluid[]>> = {
  moteur: ["huile"],
  injection: ["gazole"],
  air: ["air", "gaz", "huile"],
  refroidissement: ["eau"],
  echappement: ["gaz"],
  complet: Object.keys(FLUIDS) as Fluid[],
  simulations: Object.keys(FLUIDS) as Fluid[],
};
export const hasLegend = (focus: Focus) => focus === "soubassement" || FLUIDS_OF[focus] !== undefined;
/** Couleurs des fluides, ou des réseaux dans l'onglet du soubassement. */
export function Legend() {
  const focus = useWorkshop((st) => st.focus);
  const rows = focus === "soubassement" ? Object.values(NETWORKS) : (FLUIDS_OF[focus] ?? []).map((f) => FLUIDS[f]);
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-soft">
      {rows.map((r) => <Swatch key={r.name} color={r.color} name={r.name} />)}
    </span>
  );
}

export const SYSTEM_VIEWS: Partial<Record<Focus, { id: View; label: string; zone?: Zone[] }[]>> = {
  injection: [{ id: "reservoir", label: "Réservoir" }, { id: "compartiment", label: "Compartiment moteur" }],
  echappement: [{ id: "ligne", label: "Ligne complète" }],
  soubassement: [
    { id: "reservoir", label: "Réservoir et essieu", zone: ["carburant", "cables", "reseau", "protections"] },
    { id: "ligne", label: "Ligne d'échappement", zone: ["echap", "protections"] },
    { id: "main", label: "Palonnier", zone: ["cables"] },
  ],
  electricite: [
    { id: "compartiment", label: "Compartiment moteur", zone: ["alimentation", "commande", "gestion"] },
    { id: "demarreur", label: "Démarreur", zone: ["alimentation"] },
    { id: "planche", label: "Planche de bord", zone: ["commande", "securite", "habitacle", "diagnostic"] },
  ],
  habitacle: [
    { id: "conducteur", label: "Conducteur" },
    { id: "passager", label: "Passager" },
    { id: "banquette", label: "Banquette arrière" },
    { id: "coffre", label: "Coffre" },
  ],
  complet: [
    { id: "conducteur", label: "Conducteur" },
    { id: "passager", label: "Passager" },
    { id: "banquette", label: "Banquette arrière" },
    { id: "coffre", label: "Coffre" },
  ],
};

/** Circuits électriques : le nom isole, l'œil masque. */
export function CircuitChips() {
  const circuit = useWorkshop((st) => st.circuit);
  const unwired = useWorkshop((st) => st.unwired);
  const { setCircuit, toggleCircuit } = useWorkshop.getState();
  return CIRCUIT_KEYS.map((c) => {
    const off = unwired.includes(c);
    const on = circuit === c;
    return (
      <span key={c} className={`inline-flex h-9 items-stretch overflow-hidden rounded border ${on ? "border-ink bg-ink text-white" : "border-line bg-field"}`}>
        <button type="button" aria-pressed={on} title={on ? "Quitter l'isolation du circuit" : "Isoler ce circuit"} onClick={() => setCircuit(on ? null : c)} className={`flex items-center gap-1.5 pl-2.5 pr-1.5 text-sm font-medium ${off ? "line-through" : ""}`}>
          <span className="size-2.5 rounded-full" style={{ background: CIRCUITS[c].color }} />
          {CIRCUITS[c].name}
        </button>
        <button type="button" aria-label={`${off ? "Afficher" : "Masquer"} le circuit ${CIRCUITS[c].name}`} onClick={() => toggleCircuit(c)} className="grid w-8 place-items-center">
          <Icon name={off ? "eyeOff" : "eye"} />
        </button>
      </span>
    );
  });
}

type Page = "defauts" | "etats" | "valeurs";
const PAGES: { id: Page; label: string }[] = [
  { id: "defauts", label: "Défauts" },
  { id: "etats", label: "États" },
  { id: "valeurs", label: "Valeurs" },
];

/** Valise virtuelle : exercice de lecture, sans lien avec un véhicule. */
export function ScanTool() {
  const [key, setKey] = useState(UNITS[0].key);
  const [page, setPage] = useState<Page>("defauts");
  const [cleared, setCleared] = useState<string[]>([]);
  const [time, setTime] = useState(0);
  const select = useWorkshop((st) => st.select);
  useEffect(() => {
    if (page !== "valeurs") return;
    const timer = setInterval(() => setTime((t) => t + 0.4), 400);
    return () => clearInterval(timer);
  }, [page]);
  const unit = UNITS.find((u) => u.key === key) ?? UNITS[0];
  const faults = unit.faults.filter((f) => !cleared.includes(f.code));
  return (
    <section aria-label="Valise de diagnostic virtuelle" className="shrink-0 border-t border-line px-4 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <h2 className="font-cond text-lg font-semibold leading-none">Valise virtuelle</h2>
        <p className="rounded bg-pick-wash px-2 py-0.5 text-[13px] font-medium text-pick">Exercice fictif : ni diagnostic réel, ni codes constructeur</p>
        <div role="group" aria-label="Calculateur interrogé" className="flex flex-wrap gap-1">
          {UNITS.map((u) => (
            <Button key={u.key} active={u.key === key} className="h-8 px-2" onClick={() => setKey(u.key)}>
              {u.name}
            </Button>
          ))}
        </div>
        <div role="group" aria-label="Page" className="flex gap-1">
          {PAGES.map((p) => (
            <Button key={p.id} active={p.id === page} className="h-8 px-2" onClick={() => setPage(p.id)}>
              {p.label}
            </Button>
          ))}
        </div>
      </div>
      <div className="mt-2 min-h-14">
        {page === "defauts" &&
          (faults.length ? (
            faults.map((f) => (
              <div key={f.code} className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="font-medium tabular-nums">{f.code}</span>
                <span>{f.text}</span>
                <span className="text-soft">{f.hint}</span>
                <button type="button" onClick={() => select(elec(f.part))} className="font-medium text-pick underline underline-offset-2">
                  {code(elec(f.part))}, {partById(elec(f.part)).name}
                </button>
                <Button className="h-8 px-2" onClick={() => setCleared([...cleared, f.code])}>
                  Effacer dans l&apos;exercice
                </Button>
              </div>
            ))
          ) : (
            <p>
              Aucun défaut fictif enregistré.{" "}
              {unit.faults.length > 0 && (
                <button type="button" className="font-medium text-pick underline underline-offset-2" onClick={() => setCleared([])}>
                  Recommencer l&apos;exercice
                </button>
              )}
            </p>
          ))}
        {page === "etats" && (
          <ul className="grid gap-x-5 gap-y-1 sm:grid-cols-2 xl:grid-cols-4">
            {UNITS.map((u) => (
              <li key={u.key}>
                <span className="font-medium">{u.name}</span> : <span className="text-soft">{u.state}</span>
              </li>
            ))}
          </ul>
        )}
        {page === "valeurs" && (
          <dl className="flex flex-wrap gap-x-6 gap-y-1">
            {unit.values.map((v) => (
              <div key={v.name} className="flex gap-2">
                <dt className="text-soft">{v.name}</dt>
                <dd className="min-w-14 font-medium tabular-nums">{v.at(time)}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
