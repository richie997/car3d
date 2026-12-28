import { BRAKE_ALSO_OWN, BRAKE_PARTS, BRAKE_SHARES, BRAKE_SPLITS } from "./brakeParts.ts";
import { CABIN_PARTS, CABIN_SHARES } from "./cabinParts.ts";
import { DRIVELINE_FUSED, DRIVELINE_PARTS, DRIVELINE_SHARES } from "./drivelineParts.ts";
import { ELECTRIC_ALSO_OWN, ELECTRIC_PARTS, ELECTRIC_SHARES } from "./electricParts.ts";
import { ENGINE_FUSED, ENGINE_PARTS, ENGINE_SHARES } from "./engineParts.ts";
import { REAR_PARTS } from "./rearParts.ts";
import { SHARED_WITH_FRONT, STEERING_PARTS } from "./steeringParts.ts";
import { STRUCTURE_ALSO_OWN, STRUCTURE_PARTS, STRUCTURE_SHARES } from "./structureParts.ts";
import { SYSTEM_PARTS, SYSTEM_SHARES, SYSTEM_SPLITS } from "./systemParts.ts";
import { UNDERBODY_PARTS, UNDERBODY_SHARES } from "./underbodyParts.ts";

/** Ensemble auquel appartient un repère. */
export type Axle =
  | "avant"
  | "arriere"
  | "direction"
  | "freinage"
  | "structure"
  | "transmission"
  | "moteur"
  | "distribution"
  | "injection"
  | "air"
  | "refroidissement"
  | "echappement"
  | "soubassement"
  | "electricite"
  | "habitacle";
/** Dans l'ordre des identifiants internes. */
export const AXLES: Axle[] = ["avant", "arriere", "direction", "freinage", "structure", "transmission", "moteur", "distribution", "injection", "air", "refroidissement", "echappement", "soubassement", "electricite", "habitacle"];

export type Group =
  | "Structure"
  | "Liaison au sol"
  | "Jambe de force"
  | "Anti-roulis"
  | "Direction"
  | "Moyeu et freinage"
  | "Roue"
  | "Essieu déformable"
  | "Liaison à la caisse"
  | "Suspension arrière"
  | "Moyeu arrière"
  | "Frein à tambour"
  | "Mesure de vitesse"
  | "Roue arrière"
  | "Crémaillère et biellettes"
  | "Colonne et assistance"
  | "Commande et assistance"
  | "Circuit hydraulique"
  | "Freins à disque avant"
  | "Freins à tambour arrière"
  | "Système ABS"
  | "Frein de stationnement"
  | "Planchers"
  | "Longerons et bas de caisse"
  | "Traverses"
  | "Cloisons et passages de roue"
  | "Ancrages"
  | "Renforts et superstructure"
  | "Embrayage"
  | "Boîte de vitesses"
  | "Couple final et différentiel"
  | "Transmissions aux roues"
  | "Bloc-moteur"
  | "Équipage mobile"
  | "Culasse"
  | "Distribution"
  | "Lubrification"
  | "Entraînement de distribution"
  | "Alimentation en gazole"
  | "Injection haute pression"
  | "Gestion de l'injection"
  | "Admission d'air"
  | "Turbocompresseur"
  | "Circuit de refroidissement"
  | "Ligne d'échappement"
  | "Réseau de carburant"
  | "Freinage hydraulique"
  | "Câbles de frein à main"
  | "Réseau électrique"
  | "Protections et fixations"
  | "Alimentation, charge et démarrage"
  | "Distribution, protection et commande"
  | "Gestion électronique du moteur"
  | "Sécurité, direction et freinage"
  | "Éclairage et signalisation"
  | "Équipements de l'habitacle"
  | "Diagnostic"
  | "Planche de bord et poste de conduite"
  | "Sièges et banquette"
  | "Sécurité des occupants"
  | "Garnitures et ouvrants"
  | "Coffre";

export interface PartLink {
  id: number;
  how: string;
}

export interface PartInfo {
  id: number;
  name: string;
  group: Group;
  /** Quantité représentée dans la scène. */
  count: string;
  role: string;
  position: string;
  links: PartLink[];
  principle: string;
  material: string;
  /** Renseigné quand la forme ou l'implantation est particulièrement incertaine. */
  caution?: string;
  /** Présence, type ou montage à confirmer sur le véhicule réel. */
  unsure?: boolean;
  /** Mode d'assemblage des éléments de caisse, ou partie qui ne se sépare pas de la pièce qui la porte. */
  joint?: "soudé" | "mixte" | "intégré";
}

export const GROUPS: Group[] = [
  "Structure",
  "Liaison au sol",
  "Jambe de force",
  "Anti-roulis",
  "Direction",
  "Moyeu et freinage",
  "Roue",
  "Essieu déformable",
  "Liaison à la caisse",
  "Suspension arrière",
  "Moyeu arrière",
  "Frein à tambour",
  "Mesure de vitesse",
  "Roue arrière",
  "Crémaillère et biellettes",
  "Colonne et assistance",
  "Commande et assistance",
  "Circuit hydraulique",
  "Freins à disque avant",
  "Freins à tambour arrière",
  "Système ABS",
  "Frein de stationnement",
  "Planchers",
  "Longerons et bas de caisse",
  "Traverses",
  "Cloisons et passages de roue",
  "Ancrages",
  "Renforts et superstructure",
  "Embrayage",
  "Boîte de vitesses",
  "Couple final et différentiel",
  "Transmissions aux roues",
  "Bloc-moteur",
  "Équipage mobile",
  "Culasse",
  "Distribution",
  "Lubrification",
  "Entraînement de distribution",
  "Alimentation en gazole",
  "Injection haute pression",
  "Gestion de l'injection",
  "Admission d'air",
  "Turbocompresseur",
  "Circuit de refroidissement",
  "Ligne d'échappement",
  "Réseau de carburant",
  "Freinage hydraulique",
  "Câbles de frein à main",
  "Réseau électrique",
  "Protections et fixations",
  "Alimentation, charge et démarrage",
  "Distribution, protection et commande",
  "Gestion électronique du moteur",
  "Sécurité, direction et freinage",
  "Éclairage et signalisation",
  "Équipements de l'habitacle",
  "Diagnostic",
  "Planche de bord et poste de conduite",
  "Sièges et banquette",
  "Sécurité des occupants",
  "Garnitures et ouvrants",
  "Coffre",
];

const FRONT_PARTS: PartInfo[] = [
  {
    id: 1,
    name: "Berceau avant (berceau moteur)",
    group: "Structure",
    count: "1",
    role: "Porter les triangles, la crémaillère et la barre stabilisatrice, et transmettre leurs efforts à la caisse.",
    position: "Sous le compartiment moteur, entre les deux roues, fixé sous les longerons avant.",
    links: [
      { id: 2, how: "Articulation des triangles par leurs silentblocs" },
      { id: 21, how: "Support du carter de crémaillère" },
      { id: 15, how: "Appui des brides de barre stabilisatrice" },
    ],
    principle: "Ce cadre rigide regroupe les points d'ancrage du train. Sa rigidité conserve la position relative des articulations, donc la géométrie des roues, quand les efforts de freinage et de virage s'appliquent.",
    material: "Tôle d'acier emboutie et soudée",
    caution: "Contour et découpes simplifiés : la forme réelle n'a pas été relevée.",
  },
  {
    id: 2,
    name: "Triangle inférieur de suspension",
    group: "Liaison au sol",
    count: "2 (gauche et droit)",
    role: "Guider le bas du porte-fusée latéralement et longitudinalement, en laissant la roue monter et descendre.",
    position: "En bas du train, entre le berceau et le porte-fusée, presque à l'horizontale.",
    links: [
      { id: 3, how: "Deux silentblocs forment l'axe de pivotement" },
      { id: 4, how: "Rotule à son extrémité extérieure" },
      { id: 17, how: "Reçoit la liaison de barre stabilisatrice" },
    ],
    principle: "Les deux points côté berceau définissent un axe. Le triangle tourne autour de lui et son extrémité décrit un arc de cercle : c'est le mouvement que suit le bas de la roue.",
    material: "Tôle d'acier emboutie",
  },
  {
    id: 3,
    name: "Silentblocs de triangle",
    group: "Liaison au sol",
    count: "4 (2 par triangle)",
    role: "Articuler le triangle sur le berceau tout en filtrant les vibrations de la route.",
    position: "Dans les deux paliers intérieurs de chaque triangle.",
    links: [
      { id: 2, how: "Emmanchés dans les paliers du triangle" },
      { id: 1, how: "Bague centrale serrée sur le berceau" },
    ],
    principle: "Le caoutchouc est placé entre deux bagues métalliques. Quand le triangle pivote, l'élastomère se déforme en torsion : il n'y a pas de glissement, donc pas de graissage.",
    material: "Élastomère et bagues en acier",
  },
  {
    id: 4,
    name: "Rotule de suspension",
    group: "Liaison au sol",
    count: "2",
    role: "Relier le triangle au porte-fusée en autorisant à la fois le débattement et le braquage.",
    position: "À l'extrémité extérieure du triangle, sous le porte-fusée.",
    links: [
      { id: 2, how: "Boîtier fixé au bout du triangle" },
      { id: 11, how: "Queue serrée dans le bas du porte-fusée" },
    ],
    principle: "Une sphère tourne dans une cuvette. Avec l'appui supérieur de la jambe de force, son centre définit l'axe de pivot autour duquel la roue braque.",
    material: "Acier, coussinet et soufflet de protection",
  },
  {
    id: 5,
    name: "Amortisseur avant",
    group: "Jambe de force",
    count: "2",
    role: "Freiner les oscillations du ressort et guider la roue : dans un train MacPherson, il est aussi un élément de structure.",
    position: "Presque vertical, du porte-fusée à la chapelle de suspension.",
    links: [
      { id: 11, how: "Corps bridé dans le collier du porte-fusée" },
      { id: 6, how: "Coupelle inférieure soudée au corps" },
      { id: 20, how: "Tige coulissante guidée en haut du corps" },
      { id: 19, how: "Piston immergé dans l'huile du corps" },
    ],
    principle: "Le corps suit la roue et la tige reste liée à la caisse. Leur mouvement relatif force l'huile à traverser les orifices du piston : l'énergie du mouvement devient de la chaleur.",
    material: "Tube d'acier peint, huile",
    caution: "Intérieur schématique : un seul tube est représenté, sans clapet de fond ni réserve de gaz.",
  },
  {
    id: 6,
    name: "Ressort hélicoïdal",
    group: "Jambe de force",
    count: "2",
    role: "Porter le poids de l'avant du véhicule et absorber les inégalités de la route.",
    position: "Autour de la tige d'amortisseur, entre la coupelle inférieure du corps et l'appui supérieur.",
    links: [
      { id: 5, how: "Appui bas sur la coupelle du corps" },
      { id: 7, how: "Appui haut sous la coupelle supérieure" },
    ],
    principle: "Le fil travaille surtout en torsion quand les spires se rapprochent. Il restitue ensuite l'énergie stockée ; sans amortisseur, la caisse continuerait à osciller.",
    material: "Acier à ressort revêtu",
    caution: "Nombre de spires et diamètre du fil illustratifs.",
  },
  {
    id: 7,
    name: "Coupelle d'amortisseur",
    group: "Jambe de force",
    count: "2",
    role: "Fixer le haut de la jambe de force à la caisse et filtrer les vibrations.",
    position: "En haut de la jambe de force, contre la face inférieure de la chapelle.",
    links: [
      { id: 18, how: "En appui dans la chapelle" },
      { id: 20, how: "Reçoit l'extrémité filetée de la tige" },
      { id: 8, how: "Repose sur le roulement" },
    ],
    principle: "Un bloc d'élastomère armé laisse la tige s'incliner légèrement pendant le débattement et amortit les chocs avant qu'ils n'atteignent la caisse.",
    material: "Acier et élastomère",
  },
  {
    id: 8,
    name: "Roulement de coupelle",
    group: "Jambe de force",
    count: "2",
    role: "Laisser le ressort et le corps d'amortisseur tourner avec la roue pendant le braquage.",
    position: "Entre la coupelle d'amortisseur et l'appui supérieur du ressort.",
    links: [
      { id: 7, how: "Bague supérieure immobile côté caisse" },
      { id: 6, how: "Bague inférieure tournante côté ressort" },
    ],
    principle: "C'est une butée à billes : elle supporte la charge verticale du ressort tout en tournant librement. Usée, elle rend la direction dure ou bruyante.",
    material: "Acier et cage",
    caution: "Pièce cachée : forme et nombre de billes approximatifs.",
  },
  {
    id: 9,
    name: "Soufflet d'amortisseur",
    group: "Jambe de force",
    count: "2",
    role: "Protéger la tige chromée et le joint d'étanchéité de l'eau, du sable et des gravillons.",
    position: "Autour de la partie visible de la tige, à l'intérieur du ressort.",
    links: [
      { id: 20, how: "Enveloppe la tige" },
      { id: 5, how: "Extrémité basse sur le haut du corps" },
      { id: 10, how: "Entoure la butée de choc" },
    ],
    principle: "Ses plis se resserrent en compression et s'étirent en détente. La tige reste couverte sur toute la course.",
    material: "Élastomère",
  },
  {
    id: 10,
    name: "Butée de choc",
    group: "Jambe de force",
    count: "2",
    role: "Limiter progressivement la course en fin de compression et éviter un choc métal contre métal.",
    position: "Enfilée sur la tige, sous l'appui supérieur, à l'intérieur du soufflet.",
    links: [
      { id: 20, how: "Enfilée sur la tige" },
      { id: 5, how: "Touche le haut du corps en fin de course" },
      { id: 9, how: "Protégée par le soufflet" },
    ],
    principle: "Libre en roulage normal, elle s'écrase quand le corps remonte jusqu'à elle. Sa raideur augmente avec l'écrasement, ce qui arrête la roue en douceur.",
    material: "Mousse de polyuréthane",
  },
  {
    id: 11,
    name: "Porte-fusée",
    group: "Moyeu et freinage",
    count: "2",
    role: "Relier la roue à la suspension, à la direction et au frein.",
    position: "Au centre de la roue, côté intérieur, entre la rotule et le bas de l'amortisseur.",
    links: [
      { id: 5, how: "Collier serré sur le corps d'amortisseur" },
      { id: 4, how: "Articulation basse par rotule" },
      { id: 13, how: "Alésage recevant le roulement" },
      { id: 23, how: "Bras de direction relié à la rotule" },
      { id: 25, how: "Fixation de la chape d'étrier" },
    ],
    principle: "Il se déplace avec la roue en débattement et tourne avec elle en braquage, mais il ne tourne pas autour de l'essieu. Son bras de direction convertit la poussée de la biellette en rotation.",
    material: "Fonte",
    caution: "Silhouette simplifiée ; seuls les points de liaison sont représentatifs.",
  },
  {
    id: 12,
    name: "Moyeu de roue",
    group: "Moyeu et freinage",
    count: "2",
    role: "Porter la roue et le disque, et leur transmettre la rotation.",
    position: "Au centre du porte-fusée, tourné vers l'extérieur.",
    links: [
      { id: 13, how: "Tourne dans le roulement" },
      { id: 24, how: "Le disque s'appuie sur son plateau" },
      { id: 28, how: "La jante est vissée contre le disque" },
    ],
    principle: "Sa partie cylindrique tourne dans le roulement, son plateau centre le disque et la jante. Son centre cannelé reçoit la fusée du joint de transmission, visible dans l'onglet Transmission.",
    material: "Acier forgé",
  },
  {
    id: 13,
    name: "Roulement de roue",
    group: "Moyeu et freinage",
    count: "2",
    role: "Laisser tourner le moyeu avec très peu de frottement tout en supportant les charges de la roue.",
    position: "Dans l'alésage du porte-fusée, autour du moyeu.",
    links: [
      { id: 11, how: "Bague extérieure fixe dans le porte-fusée" },
      { id: 12, how: "Bague intérieure tournant avec le moyeu" },
    ],
    principle: "Des billes roulent entre deux bagues. Deux rangées permettent d'encaisser le poids du véhicule et les efforts latéraux en virage.",
    material: "Acier à roulement",
    caution: "Pièce cachée : type, nombre de billes et étanchéité non vérifiés.",
  },
  {
    id: 14,
    name: "Barre stabilisatrice (anti-roulis)",
    group: "Anti-roulis",
    count: "1",
    role: "Réduire l'inclinaison de la caisse en virage.",
    position: "En travers du véhicule, à l'arrière du berceau, avec un bras vers chaque triangle.",
    links: [
      { id: 16, how: "Tourne dans deux silentblocs" },
      { id: 15, how: "Maintenue au berceau par deux brides" },
      { id: 17, how: "Extrémités reliées aux triangles" },
    ],
    principle: "Si les deux roues montent ensemble, elle pivote librement. Si une seule monte, ses bras tournent en sens opposés : la partie centrale se tord et s'oppose à l'écart.",
    material: "Acier à ressort",
    caution: "Tracé et position longitudinale approximatifs.",
  },
  {
    id: 15,
    name: "Fixations de la barre stabilisatrice",
    group: "Anti-roulis",
    count: "2 brides",
    role: "Maintenir la barre et ses silentblocs sur le berceau.",
    position: "À l'arrière du berceau, de part et d'autre du centre.",
    links: [
      { id: 16, how: "Serrent les silentblocs" },
      { id: 1, how: "Vissées sur le berceau" },
    ],
    principle: "Chaque bride en forme d'oméga comprime légèrement le silentbloc. Elle bloque la barre en translation, sans l'empêcher de tourner sur elle-même.",
    material: "Acier embouti",
    caution: "Forme et visserie approximatives.",
  },
  {
    id: 16,
    name: "Silentblocs de barre stabilisatrice",
    group: "Anti-roulis",
    count: "2",
    role: "Servir de paliers souples à la barre et supprimer les bruits de contact.",
    position: "Autour de la barre, à l'intérieur des deux brides.",
    links: [
      { id: 14, how: "Entourent la barre" },
      { id: 15, how: "Tenus par les brides" },
    ],
    principle: "L'élastomère accompagne la rotation de la barre tout en filtrant les vibrations. Un jeu à cet endroit provoque souvent un claquement sur petites bosses.",
    material: "Élastomère",
  },
  {
    id: 17,
    name: "Biellette ou liaison de barre stabilisatrice",
    group: "Anti-roulis",
    count: "2",
    role: "Transmettre le mouvement du triangle à l'extrémité de la barre.",
    position: "Entre l'extrémité de la barre et le dessus du triangle.",
    links: [
      { id: 14, how: "Extrémité haute sur le bras de la barre" },
      { id: 2, how: "Extrémité basse sur le triangle" },
    ],
    principle: "Cette liaison courte garde une longueur constante. Des rondelles en élastomère absorbent les petits écarts d'angle entre la barre et le triangle.",
    material: "Tige d'acier et rondelles en élastomère",
    caution: "Selon le montage : une liaison courte sur triangle est représentée. Vérifiez le type exact sur le véhicule.",
  },
  {
    id: 18,
    name: "Chapelle de suspension",
    group: "Structure",
    count: "2",
    role: "Recevoir l'appui supérieur de la jambe de force et répartir ses efforts dans la caisse.",
    position: "En haut du passage de roue, de chaque côté du compartiment moteur.",
    links: [{ id: 7, how: "Loge la coupelle d'amortisseur" }],
    principle: "Ce dôme en tôle fait partie de la caisse. Il encaisse la charge du ressort et les chocs ; il fixe aussi le point haut de l'axe de pivot.",
    material: "Tôle d'acier de caisse",
  },
  {
    id: 19,
    name: "Piston d'amortisseur",
    group: "Jambe de force",
    count: "2",
    role: "Créer la résistance hydraulique qui freine le mouvement de la suspension.",
    position: "Dans le corps d'amortisseur, à l'extrémité basse de la tige.",
    links: [
      { id: 20, how: "Fixé au bout de la tige" },
      { id: 5, how: "Coulisse dans le corps" },
    ],
    principle: "En se déplaçant, il pousse l'huile à travers des orifices et des clapets. Plus il va vite, plus l'huile résiste ; détente et compression peuvent être réglées différemment.",
    material: "Acier fritté et segment",
    caution: "Pièce interne : orifices et clapets schématiques. Utilisez la vue en coupe pour l'observer.",
  },
  {
    id: 20,
    name: "Tige d'amortisseur",
    group: "Jambe de force",
    count: "2",
    role: "Relier le piston à la caisse et guider le coulissement de la jambe de force.",
    position: "Dans l'axe de l'amortisseur, du piston à la coupelle supérieure.",
    links: [
      { id: 19, how: "Porte le piston à sa base" },
      { id: 7, how: "Fixée en haut à la coupelle" },
      { id: 10, how: "Traverse la butée de choc" },
      { id: 9, how: "Couverte par le soufflet" },
    ],
    principle: "Elle reste liée à la caisse pendant que le corps monte et descend autour d'elle. Sa surface chromée, très lisse, préserve le joint d'étanchéité.",
    material: "Acier chromé",
  },
  {
    id: 21,
    name: "Crémaillère de direction",
    group: "Direction",
    count: "1",
    role: "Transformer la rotation du volant en déplacement latéral.",
    position: "En travers du véhicule, fixée sur le berceau, derrière l'axe des roues.",
    links: [
      { id: 1, how: "Carter fixé au berceau" },
      { id: 22, how: "Une biellette à chaque extrémité" },
    ],
    principle: "Un pignon lié à la colonne engrène sur une barre dentée. Quand il tourne, la barre glisse dans son carter et pousse une biellette pendant qu'elle tire l'autre.",
    material: "Carter en aluminium, barre en acier, soufflets",
    caution: "Pignon, colonne, cardans et assistance se consultent dans l'onglet Direction. Denture et démultiplication schématiques.",
  },
  {
    id: 22,
    name: "Biellette de direction",
    group: "Direction",
    count: "2",
    role: "Transmettre le mouvement de la crémaillère au porte-fusée.",
    position: "Entre l'extrémité de la crémaillère et la rotule de direction.",
    links: [
      { id: 21, how: "Rotule intérieure en bout de crémaillère" },
      { id: 23, how: "Vissée dans la rotule de direction" },
    ],
    principle: "Elle travaille en traction et en compression, à longueur constante. Son filetage permet de régler le parallélisme.",
    material: "Acier",
  },
  {
    id: 23,
    name: "Rotule de direction",
    group: "Direction",
    count: "2",
    role: "Relier la biellette au bras du porte-fusée en suivant le braquage et le débattement.",
    position: "Au bout de la biellette, sous le bras de direction du porte-fusée.",
    links: [
      { id: 22, how: "Vissée sur la biellette" },
      { id: 11, how: "Queue fixée au bras de direction" },
    ],
    principle: "Comme la rotule de suspension, elle associe une sphère et une cuvette. Elle transmet l'effort sans jeu alors que l'angle entre les pièces varie en permanence.",
    material: "Acier et soufflet de protection",
  },
  {
    id: 24,
    name: "Disque de frein",
    group: "Moyeu et freinage",
    count: "2",
    role: "Fournir la surface de frottement qui ralentit la roue.",
    position: "Entre le moyeu et la jante, traversant l'étrier.",
    links: [
      { id: 12, how: "Plaqué sur le moyeu" },
      { id: 26, how: "Pincé par les plaquettes" },
      { id: 28, how: "Serré par la jante" },
    ],
    principle: "Il tourne avec la roue. Le frottement des plaquettes convertit l'énergie du véhicule en chaleur, que le disque évacue dans l'air.",
    material: "Fonte",
    caution: "Représenté plein : le type exact, plein ou ventilé, est à vérifier sur le véhicule.",
  },
  {
    id: 25,
    name: "Étrier de frein",
    group: "Moyeu et freinage",
    count: "2",
    role: "Presser les plaquettes contre le disque quand on appuie sur la pédale.",
    position: "À cheval sur le disque, fixé au porte-fusée.",
    links: [
      { id: 11, how: "Chape fixée au porte-fusée" },
      { id: 26, how: "Pousse les deux plaquettes" },
    ],
    principle: "L'étrier est flottant : son piston pousse la plaquette intérieure, puis la réaction fait coulisser le corps, qui tire la plaquette extérieure. Le disque est pincé des deux côtés.",
    material: "Fonte, piston en acier",
    caution: "Position angulaire autour du disque approximative. Support, piston, colonnettes et joints se consultent un par un dans l'onglet Freinage.",
  },
  {
    id: 26,
    name: "Plaquettes de frein",
    group: "Moyeu et freinage",
    count: "4 (2 par roue)",
    role: "Frotter sur le disque pour ralentir la roue.",
    position: "Dans l'étrier, de part et d'autre du disque.",
    links: [
      { id: 24, how: "Frottent sur ses deux faces" },
      { id: 25, how: "Guidées et poussées par l'étrier" },
    ],
    principle: "La garniture s'use volontairement à la place du disque. Le support en acier répartit la pression du piston sur toute sa surface.",
    material: "Garniture de friction sur support en acier",
    caution: "Le jeu avec le disque est exagéré pour rendre le mouvement visible.",
  },
  {
    id: 27,
    name: "Capteur ABS",
    group: "Moyeu et freinage",
    count: "2",
    role: "Mesurer la vitesse de rotation de la roue.",
    position: "Sur le porte-fusée, pointé vers la partie tournante.",
    links: [
      { id: 11, how: "Logé dans le porte-fusée" },
      { id: 13, how: "Placé près de la partie tournante, selon le montage" },
    ],
    principle: "Il produit un signal au rythme du passage d'une cible tournante. Le calculateur compare les roues et détecte celle qui commence à se bloquer.",
    material: "Boîtier plastique et câble",
    caution: "Présence, emplacement et type de cible selon l'équipement. Implantation approximative.",
  },
  {
    id: 28,
    name: "Jante",
    group: "Roue",
    count: "2",
    role: "Porter le pneumatique et le relier au moyeu.",
    position: "Vissée sur le moyeu, autour du frein.",
    links: [
      { id: 12, how: "Vissée sur le moyeu" },
      { id: 24, how: "Plaquée contre le disque" },
      { id: 29, how: "Reçoit les talons du pneumatique" },
    ],
    principle: "Le serrage des vis plaque la jante sur le moyeu : c'est l'adhérence entre ces surfaces qui transmet le couple. Ses ouvertures aident à refroidir le frein.",
    material: "Alliage d'aluminium",
    caution: "Dessin original : il ne reproduit pas une jante du catalogue Renault.",
  },
  {
    id: 29,
    name: "Pneumatique",
    group: "Roue",
    count: "2",
    role: "Assurer le contact avec la route et transmettre les efforts de freinage, d'accélération et de virage.",
    position: "Monté sur la jante, seul élément du train en contact avec le sol.",
    links: [{ id: 28, how: "Talons plaqués sur la jante par la pression" }],
    principle: "L'air sous pression porte la charge et la carcasse se déforme pour épouser le sol. C'est le premier étage de filtration, avant le ressort.",
    material: "Gomme et carcasse armée",
    caution: "Sculpture illustrative. Référez-vous à l'étiquette du véhicule pour la dimension et la pression.",
  },
];

export const FRONT_COUNT = FRONT_PARTS.length;

/** Identifiant interne du repère arrière n : les pièces arrière suivent les 29 pièces avant. */
export const rear = (n: number) => FRONT_COUNT + n;
const STEERING_START = FRONT_COUNT + REAR_PARTS.length;
/** Identifiant interne du repère de direction n. */
export const steer = (n: number) => STEERING_START + n;
const BRAKE_START = STEERING_START + STEERING_PARTS.length;
/** Identifiant interne du repère de freinage n. */
export const brake = (n: number) => BRAKE_START + n;
const STRUCTURE_START = BRAKE_START + BRAKE_PARTS.length;
/** Identifiant interne du repère de caisse n. */
export const hull = (n: number) => STRUCTURE_START + n;
const DRIVELINE_START = STRUCTURE_START + STRUCTURE_PARTS.length;
/** Identifiant interne du repère de transmission n. */
export const drive = (n: number) => DRIVELINE_START + n;
const ENGINE_START = DRIVELINE_START + DRIVELINE_PARTS.length;
/** Identifiant interne du repère de moteur n. */
export const motor = (n: number) => ENGINE_START + n;
const SYSTEM_START = ENGINE_START + ENGINE_PARTS.length;
/** Identifiant interne du repère n des cinq systèmes, numérotés à la suite de 1 à 58. */
export const sys = (n: number) => SYSTEM_START + n;
const UNDERBODY_START = SYSTEM_START + SYSTEM_PARTS.length;
/** Identifiant interne du repère de soubassement n. */
export const under = (n: number) => UNDERBODY_START + n;
const ELECTRIC_START = UNDERBODY_START + UNDERBODY_PARTS.length;
/** Identifiant interne du repère électrique n. */
export const elec = (n: number) => ELECTRIC_START + n;
const CABIN_START = ELECTRIC_START + ELECTRIC_PARTS.length;
/** Identifiant interne du repère d'habitacle n. */
export const hab = (n: number) => CABIN_START + n;

/** Décale les fiches d'un ensemble ; une liaison négative vise directement un identifiant interne. */
const place = (parts: PartInfo[], shift: (n: number) => number) =>
  parts.map((p) => ({
    ...p,
    id: shift(p.id),
    links: p.links.map((l) => ({ ...l, id: l.id < 0 ? -l.id : shift(l.id) })),
  }));

export const PARTS: PartInfo[] = [
  ...FRONT_PARTS,
  ...place(REAR_PARTS, rear),
  ...place(STEERING_PARTS, steer),
  ...place(BRAKE_PARTS, brake),
  ...place(STRUCTURE_PARTS, hull),
  ...place(DRIVELINE_PARTS, drive),
  ...place(ENGINE_PARTS, motor),
  ...place(SYSTEM_PARTS, sys),
  ...place(UNDERBODY_PARTS, under),
  ...place(ELECTRIC_PARTS, elec),
  ...place(CABIN_PARTS, hab),
];

const START: Record<Axle, number> = {
  avant: 0,
  arriere: FRONT_COUNT,
  direction: STEERING_START,
  freinage: BRAKE_START,
  structure: STRUCTURE_START,
  transmission: DRIVELINE_START,
  moteur: ENGINE_START,
  distribution: SYSTEM_START,
  injection: sys(8),
  air: sys(25),
  refroidissement: sys(39),
  echappement: sys(50),
  soubassement: UNDERBODY_START,
  electricite: ELECTRIC_START,
  habitacle: CABIN_START,
};
const PREFIX: Record<Axle, string> = {
  avant: "AV",
  arriere: "AR",
  direction: "DIR",
  freinage: "FR",
  structure: "CA",
  transmission: "TR",
  moteur: "MO",
  distribution: "DI",
  injection: "IN",
  air: "AD",
  refroidissement: "RF",
  echappement: "EC",
  soubassement: "SB",
  electricite: "EL",
  habitacle: "HA",
};
/** Les cinq systèmes se partagent une seule numérotation, de 1 à 58. */
const RUNNING: Axle[] = ["distribution", "injection", "air", "refroidissement", "echappement"];

export const partById = (id: number) => PARTS[id - 1];
export const axleOf = (id: number): Axle => AXLES.findLast((axle) => id > START[axle]) ?? "avant";
export const partsOf = (axle: Axle) => PARTS.filter((p) => axleOf(p.id) === axle);
const numberOf = (id: number) => id - (RUNNING.includes(axleOf(id)) ? SYSTEM_START : START[axleOf(id)]);

/** Repère affiché : AV-01 à AV-29, AR-01 à AR-24, DIR-01 à DIR-10, FR-01 à FR-41, CA-01 à CA-19, TR-01 à TR-51, etc. */
export const code = (id: number) => `${PREFIX[axleOf(id)]}-${String(numberOf(id)).padStart(2, "0")}`;

/* ---------- Repères et objets de la scène ---------- */

const entries = <T, U>(record: Record<number, T>, key: (n: number) => number, value: (v: T) => U) =>
  Object.entries(record).map(([n, v]) => [key(Number(n)), value(v)] as const);
const same = (n: number) => n;

/** Repères qui désignent des objets déjà présents dans un autre ensemble. */
const SHARES = new Map<number, number[]>([
  ...entries(SHARED_WITH_FRONT, steer, (front) => [front]),
  ...entries(BRAKE_SHARES, brake, (list) => list),
  ...entries(STRUCTURE_SHARES, hull, (list) => list),
  ...entries(DRIVELINE_SHARES, drive, (list) => list),
  ...entries(ENGINE_SHARES, motor, (list) => list),
  ...entries(SYSTEM_SHARES, sys, (list) => list),
  ...entries(UNDERBODY_SHARES, under, (list) => list),
  ...entries(ELECTRIC_SHARES, elec, (list) => list),
  ...entries(CABIN_SHARES, hab, (list) => list),
]);
/** Parmi eux, ceux qui possèdent aussi un objet propre. */
const ALSO_OWN = new Set([...BRAKE_ALSO_OWN.map(brake), ...STRUCTURE_ALSO_OWN.map(hull), ...ELECTRIC_ALSO_OWN.map(elec)]);

const RACK = 21;
const KNUCKLE = 11;
export const GAITERS = steer(4);
export const PINION = steer(9);
export const STEERING_ARM = steer(10);
/** Parties qui ne se séparent pas de la pièce qui les porte. */
export const FUSED = new Map<number, number>([
  [STEERING_ARM, KNUCKLE],
  ...DRIVELINE_FUSED.map(([part, host]) => [drive(part), drive(host)] as const),
  ...ENGINE_FUSED.map(([part, host]) => [motor(part), motor(host)] as const),
]);
/** Repères détaillés ailleurs en sous-pièces : l'étrier AV-25 comprend par exemple son piston FR-17. */
const SPLITS = new Map<number, number[]>([
  [RACK, [GAITERS, PINION]],
  ...entries(BRAKE_SPLITS, same, (list) => list.map(brake)),
  ...entries(SYSTEM_SPLITS, sys, (list) => list),
  // Une même pièce peut porter plusieurs parties, comme le vilebrequin et ses manetons.
  ...[...new Set(FUSED.values())].map((host): [number, number[]] => [host, [...FUSED].filter(([, h]) => h === host).map(([part]) => part)]),
]);

/** Tous les objets d'un repère, le principal en premier. */
export function bodiesOf(id: number): number[] {
  const shared = SHARES.get(id);
  if (shared) return ALSO_OWN.has(id) ? [id, ...shared] : shared;
  return [id, ...(SPLITS.get(id) ?? [])];
}

/** Objet principal désigné par un repère. Deux repères peuvent désigner le même objet. */
export const bodyOf = (id: number) => bodiesOf(id)[0];

/** Pour chaque ensemble, le repère sous lequel un objet y est présenté. */
const OWNERS = new Map<Axle, Map<number, number>>(AXLES.map((axle) => [axle, new Map()]));
// Un objet qui a son propre repère le garde, même s'il est aussi compris dans un ensemble plus grand.
for (const { id } of PARTS) if (bodyOf(id) === id) OWNERS.get(axleOf(id))?.set(id, id);
for (const { id } of PARTS) {
  const owners = OWNERS.get(axleOf(id));
  for (const body of bodiesOf(id)) if (owners && !owners.has(body)) owners.set(body, id);
}

/** Repère sous lequel un objet est présenté dans l'onglet affiché. */
export const markerOf = (body: number, focus: Axle | "complet" | "simulations") =>
  focus === "complet" || focus === "simulations" ? body : (OWNERS.get(focus)?.get(body) ?? body);

/** Autres repères de la même pièce. FR-29 en a deux : les capteurs avant et arrière. */
export const twinsOf = (id: number) =>
  SHARES.get(id) ?? [...SHARES].filter(([, bodies]) => bodies.includes(id)).map(([marker]) => marker);
export const twinOf = (id: number) => twinsOf(id)[0] ?? null;

/** Sous-pièces comprises dans un repère, puis repère qui comprend une sous-pièce. */
export const piecesOf = (id: number) => SPLITS.get(id) ?? [];
export const wholeOf = (id: number) => [...SPLITS].find(([, pieces]) => pieces.includes(id))?.[0] ?? null;

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, " ")
    .toLowerCase();

const INDEX = PARTS.map((p) =>
  fold(`${code(p.id)} ${code(p.id).replace("-", "")} ${numberOf(p.id)} ${p.name} ${p.group}`),
);

/** Recherche insensible aux accents dans tous les ensembles, par nom, groupe ou repère. */
export function searchParts(query: string): PartInfo[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return PARTS;
  return PARTS.filter((_, i) => words.every((w) => INDEX[i].includes(w)));
}