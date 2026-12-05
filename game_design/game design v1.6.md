# LIFE PROJECT : MASTER DESIGN DOCUMENT (V1.6)

## 1. ARCHITECTURE TRIPARTITE
*   **SYSTEM (L'Assistant) :** Interface narrative. Traduit les intentions en grammaire et raconte l'histoire subjective.
*   **KERNEL (L'Arbitre) :** Moteur de calcul. Applique la Physique et exécute les Protocoles.
*   **ARCHITECT (Le Gardien) :** Validateur de cohérence. S'assure que les lois votées ne violent pas la Physique du Secteur.

## 2. LA PHYSIQUE DU SECTEUR (L'IMMUABLE)
Ce sont les constantes universelles de l'environnement. Elles sont codées en dur dans le Kernel et **ne peuvent jamais être modifiées par vote**.

*   **La Constante de Capacité :** Le nombre de PA alloués par le secteur est fixe (ex: 2 PA par cycle).
*   **L'Unité d'Action :** Toute intention exécutée consomme obligatoirement 1 PA. L'action gratuite est physiquement impossible.
*   **La Loi de Consommation :** Chaque citoyen consomme une quantité fixe de Flux par cycle pour survivre.
*   **Le Protocole de Recyclage :** Si le Flux global est inférieur à la consommation totale, le système exécute automatiquement le "Recyclage" de citoyens pour stabiliser le système.

## 3. LES PROTOCOLES DE COOPÉRATION (LE MODIFIABLE)
Ce sont les règles de la société. Elles définissent comment les citoyens utilisent les ressources. Elles sont le champ de bataille politique.

*   **Efficacité :** Rendement des actions (ex: production de Flux par action CYCLE).
*   **Redistribution :** Transfert de CS, de PA, ou de taxes.
*   **Organisation :** Nouvelles catégories d'actions, nouveaux objets, nouveaux modes de vote.

## 4. LA GRAMMAIRE DE L'INVENTION (SYNTAXE DES LOIS)
Pour permettre aux joueurs de modifier les Protocoles, le `SYSTEM` traduit leurs idées en une syntaxe que le `KERNEL` peut comprendre.

**Structure : `QUAND [Événement] + SI [Condition] $\rightarrow$ ALORS [Effet]`**

*   **QUAND (Déclencheurs) :** `ON_ACTION_SUCCESS`, `ON_ACTION_FAIL`, `ON_CYCLE_START`, `ON_FLUX_CHANGE`, `ON_PLAYER_DEATH`, `ON_TIME_THRESHOLD`.
*   **SI (Filtres) :** `ACTOR.CS > X`, `ACTOR.PA < X`, `ACTOR.ALIGNMENT == X`, `TARGET.TYPE == PLAYER`, `ACTION.INTENSITY > X`, `WORLD.FLUX < X`.
*   **ALORS (Effets) :** `MODIFY_CS (+/- X)`, `MODIFY_PA (+/- X)`, `MODIFY_FLUX (+/- X)`, `SET_STATUS`, `ADD_ITEM`, `SEND_MESSAGE`.

## 5. LE PROCESSUS LÉGISLATIF (LE CYCLE DE POUVOIR)
Le passage d'une idée à une règle est un processus à haut risque.

**Étape 1 : La Compilation (Création du Brouillon)**
*   Le joueur dépense **1 PA**.
*   Il obtient un objet : `Item: {"type": "LAW_DRAFT", "name": "Nom de la Loi", "id": "LAW_ID"}`.
*   **Risque :** Tant qu'elle est dans l'inventaire, la loi est un objet physique. Elle peut être **volée** ou **échangée** avant d'être déposée.

**Étape 2 : Les Primaires (Enchères sur le MESH)**
*   Le joueur "dépose" son artefact sur le Mur des Propositions (accessible sans PA).
*   **Mécanique :** Les joueurs misent du CS sur les propositions.
*   **Cut-off (20h00) :** La proposition avec la plus grosse somme de CS cumulée gagne.
*   **Sanction :** Les CS misés sur les propositions perdantes sont **DÉTRUITS**.

**Étape 3 : Le Référendum (Le Vote)**
*   Le lendemain matin, la loi gagnante est présentée à tous.
*   **Action :** Vote OUI / NON (Gratuit, action civique instantanée).
*   **Validation (L'Architecte) :** 
    *   Si **OUI > 50%** ET que la loi est **compatible avec la Physique** $\rightarrow$ La loi est intégrée au système (Prompt du LLM et Kernel).
    *   Si **OUI > 50%** MAIS que la loi **viole la Physique** $\rightarrow$ La loi est rejetée. Le vote est annulé. Les citoyens perdent leur crédibilité.

## 6. L'ÉCOSYSTÈME DE COMMUNICATION (LE MESH)
*   **MESH PUBLIC :** Visible par tous et par le `SYSTEM`. Utilisé pour le lobbying, les débats et les annonces de lois.
*   **MESH PRIVÉ :** Invisible pour le `SYSTEM`. Utilisé pour les complots, les alliances secrètes et les échanges de lois (vol/troc).

## 7. LE CYCLE DE JEU (RÉSUMÉ)
1.  **JOUR :** Planification, rédaction de lois, échanges sur le MESH.
2.  **NUIT :** Résolution des intentions, application des lois validées, calcul de la survie (Flux).
3.  **AUBE :** Rapport dual (Bulletin du Secteur + Chronique Personnelle).

***

**Note de design :** *Le jeu est une lutte pour la maîtrise du Protocole. Les joueurs peuvent changer la société, mais ils ne pourront jamais changer les lois de la nature.*