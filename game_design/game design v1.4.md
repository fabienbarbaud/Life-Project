# LIFE PROJECT : MASTER DESIGN DOCUMENT (V1.5)

## 1. ARCHITECTURE TRIPARTITE
Le projet repose sur une séparation des pouvoirs pour garantir la stabilité mathématique et la richesse narrative.

| COMPOSANT | RÔLE | NATURE | RESPONSABILITÉ |
|---|---|---|---|
| **SYSTEM** | L'Assistant | LLM (Fine-tuné) | **Vision Partielle.** Traduit les intentions ; agit comme compagnon personnel ; raconte l'histoire subjective. |
| **KERNEL** | L'Arbitre | Python (Code) | **Vision Totale.** Applique la Physique (immuable) et les Protocoles (modifiables). |
| **ARCHITECT**| Le Gardien | LLM + Humain | **Validateur.** Vérifie que les lois votées ne violent pas la Physique et maintiennent la tension du jeu. |

## 2. LA BOUCLE TEMPORELLE & LES RAPPORTS
*   **JOUR (08h-20h) [SYSTEM] :** Planification. Interaction via le MESH et soumission des Intentions.
*   **NUIT (20h-08h) [KERNEL] :** Résolution. Calcul de la causalité et application des lois.
*   **AUBE (08h) [SYSTEM] :** Le rapport dual :
    1.  **Bulletin du Secteur (Objectif) :** Données globales (Flux, morts, lois adoptées). Ton neutre.
    2.  **Chronique Personnelle (Subjectif) :** Récit de l'expérience vécue par le joueur. Ton immersif.

## 3. LA PHYSIQUE DU SECTEUR (L'IMMUABLE)
Ce sont les constantes fondamentales du monde. Elles constituent le "contenant". Elles sont codées en dur et **ne peuvent jamais être modifiées par vote**.

*   **Capacité de Travail :** Le nombre de PA accordés par le secteur par cycle est fixe (ex: 2 PA). On ne peut pas créer de temps ou de capacité supplémentaire.
*   **Coût d'Action :** Toute intention exécutée consomme obligatoirement 1 PA. L'action gratuite est physiquement impossible.
*   **Loi de Consommation :** Chaque citoyen consomme une quantité fixe de Flux par cycle pour survivre.
*   **Loi de l'Équilibre (Recyclage) :** Si le Flux global est inférieur à la consommation totale, le système exécute le "Recyclage" de citoyens pour stabiliser le système.

## 4. LES PROTOCOLES DE COOPÉRATION (LE MODIFIABLE)
Ce sont les règles de la société. Elles constituent le "contenu". Elles définissent comment les citoyens utilisent les ressources du secteur. Elles peuvent être modifiées par le processus législatif.

*   **Efficacité des Actions :** Modifier le rendement d'une action (ex: "L'action CYCLE produit 25 Flux au lieu de 20"). *Note : L'Architecte limite ces variations pour éviter l'obsolescence du travail.*
*   **Distribution des Ressources :** Modifier les règles de transfert de CS ou de PA (ex: "Un citoyen peut donner un PA à un autre").
*   **Organisation Sociale :** Créer de nouvelles catégories d'actions, de nouveaux types d'objets, ou modifier les règles de vote.

## 5. LE PROCESSUS LÉGISLATIF
Le passage d'un Protocole à un autre est un acte politique à haut risque.

1.  **COMPILATION (1 PA) :** Le joueur rédige une proposition de loi (Syntaxe `QUAND/SI/ALORS`).
2.  **PRIMAIRES (MESH Public) :** Enchères de CS. La proposition ayant la plus grosse mise à 20h00 gagne.
3.  **RÉFÉRENDUM (Le Vote) :** Les citoyens votent OUI/NON.
4.  **VALIDATION (L'Architecte) :** L'Architecte vérifie la conformité de la loi votée.
    *   **Si la loi est compatible avec la Physique :** Le Protocole est mis à jour.
    *   **Si la loi viole la Physique (ex: "Zéro coût d'action") :** La loi est rejetée. Le vote est annulé. Le joueur perd ses PA et sa crédibilité.

## 6. L'INTENTION & LA COMMUNICATION

**A. L'Intention (Interface SYSTEM $\rightarrow$ KERNEL)**
Le `SYSTEM` traduit le langage naturel en un objet structuré (JSON) :
`{actor_id, intent: {category, sub_type, target, parameters: {intensity, method, stealth}, context_tags}}`

**B. Le MESH (Canaux de communication)**
*   **MESH PUBLIC :** Visible par tous et par le `SYSTEM`. Utilisé pour le lobbying et les annonces.
*   **MESH PRIVÉ :** Invisible pour le `SYSTEM`. Utilisé pour les complots et les échanges secrets.

## 7. ÉVOLUTION (MÉTA-GOUVERNANCE)
Les joueurs peuvent tenter de "détricoter" la structure du jeu en utilisant les protocoles pour modifier les protocoles eux-mêmes (ex: modifier les règles du vote). 
*Cependant, toute tentative de modifier la Physique (les constantes du Secteur) est bloquée par l'Architecte.*

***

**Note de design :** *Le jeu est une lutte permanente entre la volonté de transformer la société (Protocole) et l'immuabilité des limites du monde (Physique). Le travail reste la seule voie de survie, mais la manière de l'organiser est le champ de bataille politique.*