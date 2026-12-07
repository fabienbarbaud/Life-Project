# LIFE PROJECT

> « L'éternité n'est pas un don, c'est une construction. »

MMO social asynchrone de survie et de simulation politique. 150 Citoyens amnésiques se réveillent par Batch dans le **Secteur**, un bunker hermétique régi par une IA à vision partielle, **[SYSTEM]**. Pour survivre, il faut produire du **Flux**. Pour prospérer, il faut légiférer : les joueurs écrivent les règles de leur société avec la **Grammaire de l'Invention**, et le **KERNEL** les applique — sans jamais pouvoir violer la **Physique du Secteur**.

## État du projet

| Composant | État |
|---|---|
| Game design | **V1.6** (`game_design/game design v1.6.md`, fait foi) |
| Narration | Chapitres I–V (`histoire/histoire.md`) |
| KERNEL (moteur de règles) | **v0 en développement** (`kernel/`) |
| [SYSTEM] / ARCHITECT (LLM) | Non commencé — conçu provider-agnostique (API compatible OpenAI) |

Le projet vise l'open source intégral : le code est **agnostique du fournisseur de LLM**, les dépendances minimales, et tout le design est public dans ce dépôt.

## Structure du dépôt

```
Life-Project/
├── game_design/      # GDD itéré par versions — v1.6 = version qui fait foi
├── histoire/         # Narration liée (chapitres I–V)
├── chatbot_history/  # Logs bruts de revues IA — PAS une source de règles
├── kernel/           # Moteur de règles déterministe (TypeScript, zéro dépendance)
└── README.md, LICENSE
```

## Le KERNEL

Le KERNEL est l'arbitre du jeu : un moteur **déterministe** (sans LLM, sans hasard) qui applique la Physique et exécute les Protocoles votés par les joueurs.

### Invariants implémentés

- **Physique immuable** (jamais modifiable par vote) : 2 PA par cycle alloués par le Secteur, toute action coûte 1 PA, consommation fixe de Flux par citoyen, **Recyclage** automatique si le Flux global ne couvre pas la consommation totale.
- **Grammaire de l'Invention** : `QUAND [Événement] + SI [Condition] → ALORS [Effet]` — déclencheurs `ON_*`, filtres `ACTOR.* / TARGET.* / ACTION.* / WORLD.FLUX`, effets `MODIFY_CS / MODIFY_PA / MODIFY_FLUX / SET_STATUS / ADD_ITEM / SEND_MESSAGE`.
- **Processus législatif** : COMPILE (1 PA → objet `LAW_DRAFT` volable/échangeable) → Primaires (enchères de CS, cut-off, mises des perdantes **détruites**) → Référendum (OUI > 50 %) → validation de compatibilité Physique (invariant structurel : conservation des PA) → loi ACTIVE exécutée par le moteur.
- **Cycle de jeu** : JOUR (résolution des ordres par priorité) → NUIT (consommation, Recyclage) → AUBE (salaires, rapports : Bulletin du Secteur + Chronique Personnelle).

### Lancer les tests

```bash
cd kernel
bun test          # suite de tests complète
bun check         # typecheck strict (via bun, sans installer tsc)
```

Zéro dépendance runtime : TypeScript strict + `bun:test`.

### Décisions d'implémentation à trancher (`[À TRANCHER]` dans le code)

Le design V1.6/V1.1 laisse quelques degrés de liberté ; le KERNEL v0 prend des défauts déterministes, tous documentés et centralisés dans `kernel/src/constantes.ts` :

- montant du salaire CYCLE en CS (le principe est posé par la « loi par défaut » V1.1, pas le montant) ;
- politique de Recyclage (V1.1 dit « aléatoire » : le v0 est déterministe — Flux personnel croissant, départage par id — et expose un point d'extension) ;
- un second vote au Référendum écrase le premier ? (v0 : un seul vote par citoyen) ;
- perte de crédibilité en cas de veto Physique : appliquée à l'auteur de la loi (v0) ;
- pour les événements mondiaux (`ON_CYCLE_START`, `ON_FLUX_CHANGE`), la loi est évaluée pour **chaque citoyen** comme `ACTOR` (lecture retenue : la « Taxe Oxygène » v1.1 vise chaque joueur riche).

## Univers — terminologie

| Terme | Définition |
|---|---|
| **Secteur** | Bunker hermétique, seule étendue connue du monde. |
| **[SYSTEM]** | IA narrative à vision partielle, implantée dans chaque citoyen. |
| **KERNEL** | Moteur de calcul déterministe : applique la Physique, exécute les Protocoles. |
| **ARCHITECT** | Validateur de cohérence : refuse les lois qui violent la Physique. |
| **PA / CS / Flux** | Points d'Action / Crédit Social / énergie vitale et ressource économique. |
| **MESH** | Réseau mental des citoyens — canaux public et privé. |
| **Batch** | Fournée de Citoyens bio-imprimés amnésiques. |

## Contribuer

Le dépôt démarre son ouverture. Pour l'instant : lire le GDD V1.6 (source de vérité), ouvrir une issue pour toute incohérence design ↔ implémentation. Les `chatbot_history/` sont des logs de brainstorming, pas des specs.

## Licence

[MIT](LICENSE) — code et documents du dépôt.
