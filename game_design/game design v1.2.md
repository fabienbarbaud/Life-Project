Voici la version **1.3** de ton Master Design Document. 

Cette version marque un tournant majeur : le passage d'un jeu de gestion à un **jeu de manipulation sociale et d'asymétrie d'information**. L'introduction du `MESH` et la distinction entre l'information globale et l'expérience personnelle créent le moteur de tension nécessaire à un MMO politique.

***

# LIFE PROJECT : MASTER DESIGN DOCUMENT (V1.3)

## 1. ARCHITECTURE TRIPARTITE & VISION
Le projet repose sur une séparation des pouvoirs pour garantir la stabilité mathématique et une narration riche par l'asymétrie.

| COMPOSANT | RÔLE | NATURE | RESPONSABILITÉ |
|---|---|---|---|
| **SYSTEM** | L'Assistant | LLM (Fine-tuné) | **Vision Partielle.** Traduit les intentions ; agit comme compagnon personnel ; raconte l'histoire subjective. |
| **KERNEL** | L'Arbitre | Python (Code) | **Vision Totale.** Applique la physique, les lois et les résultats mathématiques du monde. |
| **ARCHITECT**| L'Évolution | LLM + Humain | **Vision Meta.** Analyse les patterns ; propose des mutations de règles (patchs). |

## 2. LA BOUCLE TEMPORELLE & LES RAPPORTS
Le cycle de 24h définit le rythme de la tension et de la révélation.

* **PHASE JOUR (08h-20h) [SYSTEM] :** Planification. Le joueur interagit avec son assistant et le MESH.
* **PHASE NUIT (20h-08h) [KERNEL] :** Résolution. Le serveur exécute les intentions et applique les lois.
* **PHASE AUBE (08h) [SYSTEM] :** Le rapport double. Le joueur reçoit deux flux d'informations distincts :
    1.  **Le Bulletin du Secteur (Objectif) :** Données globales issues du Kernel (Flux, morts, lois votées, événements communautaires). Ton neutre et factuel.
    2.  **La Chronique Personnelle (Subjective) :** Récit de l'expérience vécue par le joueur, généré par son System (ses actions, ses blessures, ses perceptions). Ton narratif et immersif.

## 3. L'ÉCOSYSTÈME DE COMMUNICATION (LE MESH)
Le `MESH` est le canal de communication entre citoyens. Sa structure est la clé de l'asymétrie d'information.

| CANAL | VISIBILITÉ | ACCÈS AU [SYSTEM] | USAGE GAMEPLAY |
|---|---|---|---|
| **MESH PUBLIC** | Tous les citoyens | **OUI** | Annonces, débats, lobbying, propagande, appels à l'aide. |
| **MESH PRIVÉ** | Citoyen $\leftrightarrow$ Citoyen | **NON** | Complots, transactions secrètes, alliances, mensonges, espionnage. |

**Note sur l'Asymétrie :** Le `SYSTEM` est aveugle aux échanges privés. Un joueur peut mourir ou être trahi sans que son assistant ne puisse l'anticiper, créant un sentiment de vulnérabilité et de paranoïa. L'information ne devient "visible" pour le System que si un joueur décide de la lui transmettre volontairement.

## 4. LE CITOYEN (JOUEUR)
* **PA (Points d'Action) :** 2 / Cycle. Utilisés pour soumettre une **Intention**.
* **CS (Crédit Social) :** Monnaie du pouvoir (Enchères, Troc).
* **Inventaire :** 5 emplacements (Objets physiques ou conceptuels).

## 5. LE SYSTÈME D'INTENTION (INTERFACE SYSTEM $\rightarrow$ KERNEL)
Le joueur exprime une intention naturelle, le `SYSTEM` la structure en JSON pour le `KERNEL`.

**Structure de l'Intention :**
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

## 6. LE KERNEL (RÈGLES ET LOIS)

**A. Lois Immuables (Physique - Python)**
* **Loi du Flux :** Production (+20) vs Consommation (-15 actif / -5 veille).
* **Loi du Délestage :** Si Flux < 0 $\rightarrow$ Sanctions massives.

**B. Lois Dynamiques (Société - Modulaires)**
Structure : **`SI [Condition] ALORS [Effet]`**.
* **Processus Législatif :** 
    1. **COMPILE :** Création d'un artefact `LAW_DRAFT` (1 PA).
    2. **PRIMAIRES :** Enchères de CS sur le MESH Public. La plus haute mise à 20h00 gagne.
    3. **RÉFÉRENDUM :** Vote global (OUI/NON). Si OUI > 50%, la loi est injectée au Kernel.

## 7. MOTEUR DE RÉSOLUTION (LA STACK)
Ordre de traitement nocturne par le `KERNEL` :
1. **Priorité 1 : Survie & Défense** (Standby, Verrouillages, Cachettes).
2. **Priorité 2 : Conflits & Interactions** (Combats, Vols, Sabotages).
3. **Priorité 3 : Production & Travail** (Cycle, Rédaction de lois, Exploration).

## 8. ÉVOLUTION (L'ARCHITECT)
Le jeu évolue par cycles de fine-tuning :
* **Analyse :** L'Architect détecte les tendances (ex: monopole de CS, manque de conflit).
* **Mutation :** Proposition de nouveaux modules de règles (ex: ajouter une variable de "Température").
* **Validation :** Le Maître du Jeu valide le patch.
* **Fine-Tuning :** Le `SYSTEM` est ré-entraîné pour intégrer ces nouvelles réalités dans sa narration et ses rapports.

***

**Note de design :** *Le joueur ne joue pas seulement contre le monde, il joue contre l'incertitude. Le véritable ennemi n'est pas le manque de ressources, mais ce qu'il ne sait pas sur les autres.*