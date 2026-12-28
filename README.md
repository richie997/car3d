# Clio 2 Virtual Workshop

Atelier pédagogique en 3D consacré à la mécanique, à l'électricité, à l'habitacle et aux simulations de conduite d'une Renault Clio II 1.5 dCi de 2003. Une même scène réunit quinze ensembles, 463 repères et vingt-huit scénarios :

| Onglet | Repères | Contenu |
| --- | --- | --- |
| Structure | CA-01 à CA-19 | Caisse autoporteuse : planchers, longerons, traverses, ancrages |
| Train avant | AV-01 à AV-29 | Train MacPherson, freins à disque, roues |
| Train arrière | AR-01 à AR-24 | Essieu à traverse déformable, freins à tambour, frein de stationnement |
| Direction | DIR-01 à DIR-10 | Crémaillère, pignon, biellettes, rotules, bras, soufflets, colonne, cardans, volant, assistance |
| Freinage | FR-01 à FR-41 | Pédale, servo-frein, circuits, disques, tambours, ABS, frein à main |
| Transmission | TR-01 à TR-51 | Embrayage à câble, boîte 5 rapports, différentiel ouvert, demi-arbres |
| Moteur K9K | MO-01 à MO-38 | Bloc, équipage mobile, culasse, soupapes, lubrification |
| Distribution | DI-01 à DI-08 | Courroie crantée, pignons, galets, pompe à eau, carter |
| Injection | IN-09 à IN-25 | Réservoir, filtre, pompe haute pression, rampe commune, injecteurs, préchauffage |
| Admission/Turbo | AD-26 à AD-39 | Filtre à air, turbo, wastegate, échangeur, collecteur, EGR |
| Refroidissement | RF-40 à RF-50 | Pompe, thermostat, radiateur, durites, vase, ventilateur, chauffage |
| Échappement | EC-51 à EC-58 | Collecteur, flexible, catalyseur, silencieux |
| Soubassement et réseaux | SB-01 à SB-30 | Carburant, freins, câbles, échappement, faisceaux extérieurs, protections |
| Électricité | EL-01 à EL-88 | Charge et démarrage, protection, gestion moteur, sécurité, éclairage, habitacle, diagnostic |
| Habitacle | HA-01 à HA-75 | Planche de bord, sièges, ceintures, garnitures et coffre d'une cinq portes, conduite à gauche |
| Véhicule complet | Les 463 | Les quinze ensembles dans la même scène |
| Simulations de conduite | Les 463 | Vingt-huit scénarios : démarrage, cycle diesel, circuits, conduite, diagnostic pédagogique |

## Lancer le projet

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

Autres commandes :

```bash
pnpm build && pnpm start   # version de production
pnpm test                  # cinématique, repères, état de l'interface
pnpm typecheck
pnpm lint
```

Un navigateur avec WebGL 2 est nécessaire. Sans lui, la liste et les fiches restent consultables. Les polices Barlow sont téléchargées pendant le build.

## Utilisation

| Action | Commande |
| --- | --- |
| Tourner, zoomer, déplacer | Glisser, molette, clic droit |
| Sélectionner une pièce | Clic dans la scène ou dans la liste |
| Cadrer une pièce | Double-clic, ou « Cadrer » dans la fiche |
| Éclater un ensemble | « Vue éclatée » ou son curseur, de 0 à 100 % |
| Voir l'intérieur | Coupes de l'amortisseur, de la crémaillère, du servo-frein, de l'étrier, du tambour, de l'embrayage, de la boîte, du différentiel, des joints, du moteur (longitudinale et transversale), du turbo, de la pompe haute pression et de l'injecteur |
| Braquer | Onglet Direction : faire tourner le volant à la souris, ou déplacer le curseur |
| Freiner | Onglet Freinage : curseur de pédale, « Régulation ABS » ou « Frein à main » |
| Débrayer, changer de rapport | Onglet Transmission : curseur de pédale, boutons R, N, 1 à 5 |
| Voir à travers les carters | Onglet Freinage : « Transparence » ; onglets Transmission, moteur, circuits et Électricité : « Carters transparents » |
| Suivre un fluide ou un cycle | Boutons « Animations » des onglets moteur et circuits |
| Isoler un réseau sous la caisse | Onglet Soubassement et réseaux : « Réseau à isoler », opacité du plancher, « Trains roulants » |
| Isoler ou masquer un circuit électrique | Onglet Électricité : le nom isole, l'œil masque |
| Lire des défauts d'exercice | Onglet Électricité : « Valise virtuelle » |
| Voir l'habitacle | Onglet Habitacle : vues conducteur, passager, banquette et coffre ; réglage des sièges, banquette, pédales, boîte à gants, vitres et plafonnier |
| Lancer une simulation | Onglet Simulations de conduite : scénario, mode automatique ou conduite, vues extérieure, intérieure, transparente, en coupe et éclatée |
| Conduire à la souris | Mode Conduire : bouton gauche pour accélérer, bouton droit pour freiner, déplacement pour braquer, molette pour les rapports |
| Observer la caisse | Onglet Structure : caisse nue, assemblée ou transparente, points de fixation, chemin des efforts |
| Tout remettre à zéro | « Réinitialiser » |

Lancer une animation réassemble le véhicule, et éclater un ensemble arrête l'animation : les liaisons ne sont calculées que sur des pièces montées.

## Pièces communes à plusieurs onglets

DIR-01, DIR-02 et DIR-03 désignent les mêmes objets de la scène que AV-21, AV-22 et AV-23. Les sélectionner, les masquer ou les isoler sous un repère agit donc aussi sous l'autre. Les disques, étriers, tambours, mâchoires, capteurs et câbles déjà présents dans les trains reçoivent de même un repère FR, et la chapelle AV-18 devient CA-13. Les moyeux et les roues avant portent aussi TR-50 et TR-51. La scène contient 393 objets principaux pour 463 repères. Les repères HA réutilisent notamment le volant, les pédales, le levier, le combiné, les airbags et les commandes déjà présentes. Les onglets moteur, circuits, soubassement et électricité suivent la même règle : EL-26 est le calculateur IN-23, EL-45 le bloc ABS du freinage, EL-46 les capteurs de roue des trains. AV-21 comprend les soufflets et le pignon, que la direction présente à part sous DIR-04 et DIR-09.

Huit repères désignent une partie qui ne se démonte pas seule : le bras de direction (DIR-10, avec le porte-fusée), les ressorts du disque (TR-04), le pignon d'attaque (TR-32), les cannelures (TR-41), les passages d'huile, tourillons et manetons du vilebrequin (MO-05, MO-07, MO-08) et les cames (MO-20). Isolés, ils gardent leur support en transparence ; masqués, ils le masquent aussi.

La correspondance se trouve dans `src/lib/parts.ts` (`bodyOf`, `bodiesOf`, `markerOf`, `twinOf`).

## Organisation du code

- `src/lib/kinematics.ts` : points d'articulation et solveur du demi-train avant.
- `src/lib/rear.ts` : solveur de l'essieu arrière et profil de la bosse.
- `src/lib/steering.ts` : volant, colonne, cardans, pignon et crémaillère.
- `src/lib/brakes.ts` : pédale, pression, cycle ABS, flexibles et plans de coupe.
- `src/lib/driveline.ts` : embrayage, engrenages, sélection, différentiel et demi-arbres.
- `src/lib/structure.ts` : points de fixation et chemins d'efforts.
- `src/lib/engine.ts` : cycle à quatre temps, soupapes, courroies, implantation et plans de coupe du moteur.
- `src/lib/wiring.ts` : circuits électriques, liaisons, scénarios et défauts fictifs.
- `src/lib/parts.ts`, `rearParts.ts`, `steeringParts.ts`, `brakeParts.ts`, `structureParts.ts`, `drivelineParts.ts`, `engineParts.ts`, `systemParts.ts`, `underbodyParts.ts`, `electricParts.ts`, `cabinParts.ts` : fiches, repères et recherche.
- `src/lib/driveSim.ts` : moteur commun des vingt-huit simulations pédagogiques.
- `src/lib/store.ts` : état de l'interface.
- `src/components/scene/` : géométries, pièces, caisse, caméra et animations.
- `src/components/ui/` : onglets, liste, fiche et commandes.
- `tests/model.test.mts` : liaisons sur toute la course, repères et règles de l'interface.

## Fidélité du modèle

- Aucun modèle GLB n'est utilisé. Toutes les géométries sont originales et générées par le code.
- Aucune dimension ne provient de Renault. Les proportions sont plausibles, sans valeur de cote.
- Les pièces cachées ou variables selon le montage sont signalées dans leur fiche, rubrique « Fidélité de la représentation ».
- À confirmer sur le véhicule : freins à tambour et ABS à l'arrière, type d'assistance de direction. Une assistance électrique sur colonne est représentée à titre illustratif.
- À confirmer aussi : présence et type d'ABS, répartition des circuits en diagonale, tracé des canalisations, disques pleins ou ventilés, traverses avant vissées ou soudées.
- La caisse est soudée. Sa vue éclatée écarte les zones pour montrer leur forme, pas une procédure de démontage. Aucune conclusion n'est possible sur un choc.
- Les pressions, vitesses et phases ABS sont relatives et qualitatives.
- La traverse arrière et ses bras forment un seul ensemble soudé, jamais montré comme démontable.
- Les animations respectent les liaisons : biellettes de longueur constante, croisillons perpendiculaires à leurs arbres, crémaillère sans glissement sur le pignon. Course du volant, démultiplication et angles de braquage sont illustratifs.
- Aucun effort, contrainte, raideur ni température n'est calculé. La couleur de torsion est un simple indicateur visuel.
- Le K9K 702 est la référence pédagogique probable du moteur. Proportions, calage, levées et trajets internes sont illustratifs. À confirmer : échangeur d'air selon la puissance, entraînement de la pompe à eau, galet enrouleur fixe, volant moteur.
- Les fluides suivent des trajets qualitatifs, sans pression, température ni débit. Ni AdBlue, ni filtre à particules.
- Les réseaux du soubassement ne sont pas des tracés certifiés. Le faisceau électrique principal passe dans la caisse ; seuls les faisceaux extérieurs figurent dessous.
- Les circuits électriques montrent quels organes sont reliés. Leurs couleurs désignent des familles, pas des fils. Aucun brochage, section ni calibre de fusible n'est donné. Les 88 repères EL sont des catégories pédagogiques.
- Les codes, états et valeurs de la valise virtuelle sont inventés. Airbags et prétensionneurs sont statiques, sans procédure de déclenchement.
- L'habitacle est une finition pédagogique cinq places. Afficheur, radio, réglage en hauteur, ISOFIX, airbag passager, airbags latéraux, lève-vitres électriques, haut-parleurs, roue de secours et outillage sont signalés selon équipement ou finition. Aucun matériau, aucune référence ni aucune cote constructeur n'est affirmé.
- Les simulations de conduite réutilisent le même véhicule. Vitesses, régimes, pentes, adhérence et codes OBD sont illustratifs. Ni antipatinage ni ESP ne sont représentés. La climatisation n'est montrée que comme équipement à confirmer. Ces scénarios ne sont pas des instructions de conduite réelle.
- Nombres de dents, rapports et vitesses de la transmission sont illustratifs.
- À confirmer pour la transmission : type de boîte, volant rigide ou bimasse, rattrapage du câble, commande de sélection, type des joints intérieurs, présence de l'arbre intermédiaire droit.
- Embrayage à commande par câble : aucun organe hydraulique d'embrayage n'est représenté. Traction avant seule : ni arbre longitudinal, ni différentiel central, ni pont arrière, ni glissement limité.
- Les cardans de colonne (DIR-06) ne sont pas les cardans de transmission.

Ce modèle ne convient ni au dimensionnement, ni à la commande de pièces, ni à la réparation.
