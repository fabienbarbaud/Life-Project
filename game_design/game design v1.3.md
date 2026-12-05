# LIFE PROJECT : MASTER DESIGN DOCUMENT (V1.4)

## 1. ARCHITECTURE TRIPARTITE
Le projet repose sur une séparation des pouvoirs pour garantir la stabilité mathématique et la richesse narrative.

| COMPOSANT | RÔLE | NATURE | RESPONSABILITÉ |
|---|---|---|---|
| **SYSTEM** | L'Assistant | LLM (Fine-tuné) | **Vision Partielle.** Traduit les intentions ; agit comme compagnon personnel ; raconte l'histoire subjective. |
| **KERNEL** | L'Arbitre | Python (Code) | **Vision Totale.** Applique la physique, les lois et la grammaire de causalité. |
| **ARCHITECT**| L'Évolution | LLM + Humain | **Vision Meta.** Analyse les patterns ; assure l'intégrité du système lors des nouvelles lois. |

## 2. LA BOUCLE TEMPORELLE & LES RAPPORTS
*   **JOUR (08h-20h) [SYSTEM] :** Planification. Interaction via le MESH et soumission des Intentions.
*   **NUIT (20h-08h) [KERNEL] :** Résolution. Calcul de la causalité et application des lois.
*   **AUBE (08h) [SYSTEM] :** Le rapport dual :
    1.  **Bulletin du Secteur (Objectif) :** Données globales (Flux, lois, morts). Ton neutre.
    2.  **Chronique Personnelle (Subjective) :** Récit de l'expérience vécue. Ton immersif.

## 3. LE CITOYEN (JOUEUR)
*   **PA (Points d'Action) :** 2 / Cycle. Pour soumettre une **Intention**.
*   **CS (Crédit Social) :** Monnaie du pouvoir (Enchères, Troc, Lobbying).
*   **Inventaire :** 5 emplacements (Objets physiques ou conceptuels).

## 4. L'INTENTION (INTERFACE SYSTEM $\rightarrow$ KERNEL)
Le `SYSTEM` traduit le langage naturel en un objet structuré pour le `KERNEL`.
```json
{
  "actor_id": "string",
  "intent": {
    "category": "PHYSICAL | SOCIAL | TECHNICAL | MAINTENANCE",
    "sub_type": "string",
    "target": {"id": "string", "type": "PLAYER | OBJECT | ENVIRONMENT"},
    "parameters": {"intensity": 0.0-1.0, "method": "string", "stealth": bool},
    "context_tags": ["string"]
  }
}
```

## 5. LE KERNEL : LE MOTEUR DE CAUSALITÉ
Le Kernel ne contient pas de mécaniques pré-établies, mais un **moteur de règles** capable d'exécuter deux types de lois.

### A. Les Lois Physiques (Immuables)
Règles de base codées en dur pour assurer la survie du système (ex: Loi du Flux, Loi du Délestage).

### B. La Grammaire de l'Invention (Lois Émergentes)
Les joueurs peuvent inventer de nouvelles mécaniques en votant des lois suivant une structure logique universelle. Le Kernel interprète cette grammaire pour créer de nouvelles interactions.

**Syntaxe de la Loi :**
`QUAND [Événement] + SI [Condition] $\rightarrow$ ALORS [Effet]`

*   **L'Événement (Trigger) :** Une action ou un état (ex: `ACTION:STEAL`, `STATE:FLUX_LOW`, `PLAYER_DEATH`).
*   **La Condition (Filter) :** Un critère de sélection (ex: `IF target_type == PLAYER`, `IF player_cs > 100`).
*   **L'Effet (Action) :** Une modification de variable (ex: `ADD CS`, `REMOVE FLUX`, `CHANGE STATUS`).

**Exemples d'inventions par la communauté :**
*   *Invention d'Espionnage :* "QUAND `ACTION:STEAL` + SI `stealth:true` $\rightarrow$ ALORS `SEND_INFO_PARTIAL`."
*   *Invention de Réputation :* "QUAND `ACTION:ATTACK` + SI `success:true` $\rightarrow$ ALORS `MODIFIER_ALIGNMENT`."

## 6. LE MOTEUR POLITIQUE (L'USINE À RÈGLES)
Le processus de création de lois est le moteur de l'évolution du gameplay.
1.  **COMPILE (1 PA) :** Le joueur rédige une proposition de loi (Syntaxe `QUAND/SI/ALORS`).
2.  **PRIMAIRES (MESH Public) :** Enchères de CS. La plus haute mise à 20h00 gagne.
3.  **RÉFÉRENDUM :** Vote global (OUI/NON). Si OUI > 50%, la loi est injectée dans le Kernel.

## 7. LA COMMUNICATION (LE MESH)
*   **MESH PUBLIC :** Visible par tous et par le `SYSTEM`. Utilisé pour le lobbying et les annonces.
*   **MESH PRIVÉ :** Invisible pour le `SYSTEM`. Utilisé pour les complots et les échanges secrets.
*   *Note :* L'asymétrie d'information est la base de la tension sociale.

## 8. ÉVOLUTION (L'ARCHITECT)
L'**ARCHITECT** surveille la santé du système. Son rôle est de s'assurer que les lois votées par les joueurs ne créent pas de paradoxes mathématiques ou de boucles infinies qui pourraient briser le Kernel (ex: une loi qui génère du Flux infini). Il agit comme un garde-fou entre la volonté des joueurs et la stabilité du code.

***

**Note de design :** *Le jeu est une machine à transformer la volonté sociale en réalité mathématique. Le gameplay n'est pas ce que le designer a prévu, mais ce que les joueurs ont réussi à légiférer.*