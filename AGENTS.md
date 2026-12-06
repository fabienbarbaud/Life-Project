# PROJECT KNOWLEDGE BASE

**Generated:** 2026-12-05
**Commit:** aucun (dépôt sans commit à la génération)
**Branch:** main (remote : git@github.com:fabienbarbaud/Life-Project.git)

## OVERVIEW
Projet créatif « LIFE PROJECT » : game design d'un MMO social asynchrone dans un bunker (le Secteur), narration liée, et logs bruts de conversations chatbot. Documents 100% français, aucun code applicatif.

## STRUCTURE
```
Life-Project/
├── game_design/      # GDD itéré par versions : game design.md (V1.0) → v1.1 → … → v1.6 (courant)
├── histoire/         # Narration en chapitres (histoire.md, Chapitres I–V) + histoire.pdf (binaire)
└── chatbot_history/  # Logs bruts de sessions IA (revues du design et du roman) — pas des docs de référence
```
Outillage local gitignore (jamais publié) : .devcontainer/ (environnement omo-kit), .agents/, .senpi/, .vscode/, .omo/, skills-lock.json.

## WHERE TO LOOK
| Task | Location | Notes |
|------|----------|-------|
| Règles actuelles du jeu | game_design/game design v1.6.md | V1.6, version la plus récente qui fait foi |
| Système v1.1 (cycles, PA/CS, politique) | game_design/game design v1.1.md | Base du cadre asynchrone (24h réelles = 1 cycle) |
| Origine du concept | game_design/game design.md | V1.0, format différent des v1.x, sans titre H1 |
| Narration / univers | histoire/histoire.md | Batch #4920, première rencontre avec [SYSTEM] |
| Process créatif (revues IA) | chatbot_history/ | Game Design_2.md (1993 lignes), Roman Jeu.md (1107 lignes) |

## CODE MAP
N/A — aucun code : symboles et centralité non mesurables (dépôt purement rédactionnel).

## CONVENTIONS
- Versionnement PAR COPIE : chaque version = fichier autonome complet ; pas de changelog ni de diff entre versions.
- Noms de fichiers avec espaces (« game design v1.6.md ») → toujours citer les chemins.
- Markdown sans YAML front-matter, sans dates d'en-tête ; H1 titre + H2 sections (7 sections types par GDD, 10 dans la refonte V1.3).
- Mots-clés techniques anglais conservés tels quels dans le texte français : PA, CS, Flux, MESH, SYSTEM, KERNEL, ARCHITECT.
- .gitattributes : *.md et *.sh en LF, *.cmd/*.ps1/*.bat en CRLF (raisons expliquées en commentaires dans le fichier).

## ANTI-PATTERNS (THIS PROJECT)
- NE PAS se fier au nom de fichier pour la version : décalage confirmé — v1.2.md contient la V1.3, v1.3.md la V1.4, v1.4.md la V1.5. Vérifier le titre H1 interne.
- v1.4.md et v1.5.md portent toutes deux la V1.5 (doublon de contenu) : seule v1.6.md fait foi, sinon le H1 interne le plus récent.
- Ne pas éditer une version publiée v1.x pour la corriger : écrire la version suivante.
- Ne pas traiter chatbot_history/ comme source de règles : ce sont des logs de brainstorming, extraire avant d'utiliser.
- Ne rien ajouter aux dossiers gitignorés en pensant que ce sera publié (.devcontainer/, .agents/, .omo/, .senpi/, .vscode/, skills-lock.json).

## UNIQUE STYLES
- Univers : bunker « Secteur », 150 Citoyens amnésiques par Batch, IA [SYSTEM] à vision partielle, KERNEL (vision totale), ARCHITECT validateur de cohérence.
- Ressources : PA (Points d'Action, 2 par cycle), CS (Crédit Social), Flux (énergie vitale et ressource économique).
- Législation : COMPILE → PRIMAIRES (enchères) → RÉFÉRENDUM (vote), puis validation ARCHITECT.
- Grammaire de l'Invention : `QUAND [Événement] + SI [Condition] → ALORS [Effet]` (déclencheurs ON_*, filtres ACTOR.*/WORLD.*, effets MODIFY_*/SET_STATUS/ADD_ITEM/SEND_MESSAGE).
- Dichotomie fondatrice : Physique du Secteur immuable vs Protocoles modifiables par les joueurs.
- Cohérence terminologique design ↔ histoire vérifiée (Secteur, [SYSTEM], Flux, MESH, PA, CS, Architect) : la préserver à toute écriture.

## COMMANDS
Aucun build/test (dépôt documentaire). Tout passe par git ; l'environnement d'exécution est le devcontainer local (gitignored).

## NOTES
- Dépôt sans commit à la génération : tout le contenu est non suivi (untracked) sur la branche main.
- histoire.pdf : binaire (metadata 2026-01-04), non exploitable par les agents.
- game design.md (V1.0) n'a pas de titre H1 : il commence directement par le contenu.
