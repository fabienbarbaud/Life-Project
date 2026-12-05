# LIFE PROJECT : MASTER DESIGN DOCUMENT (V1.1)
## 1. ARCHITECTURE & TEMPS
Le jeu est un MMO de Stratégie Asynchrone (Tour par Tour Simultané).
La Boucle Temporelle (24h Réelles = 1 Cycle)
Il y a deux temps distincts. Le joueur ne voit jamais le résultat immédiat de ses actions.
| PHASE | ACTEUR | RÔLE |
|---|---|---|
| JOUR (08h-20h) | [SYSTEM] (Frontend) | Planification. Le joueur discute, négocie et enregistre ses ordres. Il peut modifier sa stratégie tant que l'heure limite n'est pas atteinte (Commit/Rollback). |
| NUIT (20h-08h) | [RESOLVER] (Backend) | Résolution. Le serveur ferme les accès. Il exécute les ordres de tous les joueurs, résout les conflits (combats) et applique la physique. |
| AUBE (08h) | [SYSTEM] | Rapport. Le joueur reçoit le récit de sa nuit et l'état du monde (Flux, Morts, Nouvelles Lois). |
## 2. LE CITOYEN (JOUEUR)
Une "Tabula Rasa". Pas de niveau, pas de classe, pas d'attributs.
A. Ressources
 * PA (Points d'Action) :
   * Stock : 2 PA / Cycle.
   * Usage : Agir sur le Monde (Physique) ou sur le Code (Politique).
   * Reset : Remis à 2 chaque matin (sauf si blessure/état critique).
 * CS (Crédit Social) :
   * Stock : Illimité.
   * Usage : La monnaie du Pouvoir (Enchères législatives, Troc).
B. Inventaire Universel
 * Liste d'objets (Strings/JSON) gérée par le LLM.
 * Limite : 5 emplacements.
## 3. LE KERNEL (RÈGLES PHYSIQUES)
Règles immuables codées en Python.
 * Loi du Flux :
   * Production : Action CYCLE = +20 Flux.
   * Consommation : -15 Flux/Joueur (Actif) ou -5 Flux/Joueur (Veille).
 * Loi du Délestage :
   * Si Flux < 0 à la fin de la nuit \rightarrow Exécution aléatoire de X joueurs pour équilibrer.
## 4. LES 4 ACTIONS DU NOYAU (KERNEL ACTIONS)
C'est le cœur du gameplay. Le joueur doit dépenser ses 2 PA parmi ces options strictes.
1. CYCLE (Produire)
 * Commande : /cycle
 * Coût : 1 PA.
 * Effet Physique : +20 Flux au compteur global.
 * Effet Perso : Donne droit au salaire (CS) le lendemain (Loi par défaut).
 * Risque : Moyen (Occupé).
2. STANDBY (Économiser)
 * Commande : /standby
 * Coût : 1 PA.
 * Effet Physique : Réduit la consommation du joueur (5 Flux au lieu de 15).
 * Effet Perso : Aucun salaire.
 * Risque : Élevé (Défense nulle en cas d'attaque).
3. COMPILE (Légiférer)
 * Commande : /compile "[Texte de la proposition]"
 * Coût : 1 PA.
 * Effet Technique : Création d'un Artefact de Loi.
 * Effet Perso : Aucun salaire. Consomme de l'énergie pour "coder" la société.
4. ACT (Action Libre / Narratif)
 * Commande : /act [Description]
 * Coût : 1 PA.
 * Usage : Tout le reste (Attaquer, Voler, Explorer, Construire).
 * Résolution : Gérée par le LLM [RESOLVER] durant la nuit (Probabiliste).
## 5. LE SYSTÈME POLITIQUE (HARD-CODED)
Le processus de création de loi est une mécanique de jeu stricte en 3 étapes.
Étape 1 : Compilation (Action COMPILE)
 * Le joueur dépense 1 PA.
 * Il obtient un objet : Item: {"type": "LAW_DRAFT", "name": "Taxe Oxygène", "id": "LAW_99"}.
 * Note : Tant que la loi est dans l'inventaire, elle n'est qu'un brouillon. Elle peut être volée ou échangée.
Étape 2 : Les Primaires (Enchères sur le MESH)
 * Interface web/terminal accessible sans PA.
 * Le joueur "dépose" son Artefact sur le Mur des Propositions.
 * Mécanique de mise : Tous les joueurs peuvent miser du CS sur une proposition.
 * Cut-off : À 20h00 (début de la nuit), la proposition avec la plus grosse somme de CS cumulée gagne.
 * Sanction : Les CS misés sur les propositions perdantes sont DÉTRUITS.
Étape 3 : Le Référendum (Le Vote)
 * Le lendemain matin, la loi gagnante est présentée à tous.
 * Action : Vote OUI / NON (Gratuit, action civique instantanée).
 * Résultat : Si OUI > 50%, la loi est intégrée au Prompt Système du LLM pour toujours.
## 6. MOTEUR DE RÉSOLUTION (LA STACK)
La nuit, le [RESOLVER] exécute les actions dans cet ordre de priorité absolu :
 * PRIORITÉ 1 : État & Défense
   * Mise en STANDBY.
   * Verrouillage de porte (ACT: Lock).
   * Cachette (ACT: Hide).
 * PRIORITÉ 2 : Agression & Interaction Rapide
   * Combat (ACT: Attack).
   * Vol (ACT: Steal).
   * Sabotage.
   * Note : Si vous êtes tué ici, l'action de Priorité 3 est annulée.
 * PRIORITÉ 3 : Production & Travail Long
   * Génération d'énergie (CYCLE).
   * Rédaction de loi (COMPILE).
   * Exploration (ACT: Explore).
## 7. SCÉNARIOS D'APPLICATION
SCÉNARIO A : LE DILEMME DU POLITICIEN
Situation : Le Flux est bas. Si on ne pédale pas, on meurt.
Joueur : Solon veut passer une loi pour rationner l'énergie.
 * Planification (Jour) :
   * Solon a 2 PA.
   * Il doit utiliser 1 PA pour COMPILE sa loi ("Loi de Rationnement").
   * Il lui reste 1 PA.
   * Choix cornélien :
     * S'il fait CYCLE (Pédaler), il survit socialement (salaire) mais est fatigué.
     * S'il fait STANDBY (Dormir), il économise son énergie mais ne gagne pas d'argent.
     * S'il fait ACT: Campaign (Discuter pour convaincre), il risque de mourir de faim (Déficit énergétique).
 * Résolution (Nuit) :
   * Solon choisit COMPILE + CYCLE.
   * Le [RESOLVER] valide :
     * CYCLE : +20 Flux.
     * COMPILE : L'objet "Loi de Rationnement" apparaît dans son inventaire.
 * Conséquence :
   Le lendemain, Solon a sa loi en main. Mais il est pauvre (un seul salaire). Il va devoir convaincre des joueurs riches de mettre leurs CS sur sa loi lors des Primaires, car lui n'a pas assez de fonds.
SCÉNARIO B : L'ASSASSINAT POLITIQUE
Situation : Tyrell a rédigé une loi horrible ("Esclavage des nouveaux"). Il l'a dans son inventaire. Il compte la déposer aux enchères ce soir à 19h55.
 * Le Complot :
   Le groupe rebelle le sait. Ils ne peuvent pas battre Tyrell aux enchères (il est trop riche). Ils doivent l'empêcher de déposer la loi.
 * Planification :
   * Tyrell : [COMPILE (Fait hier), CYCLE, ACT: Deposit Law] (Note: Déposer est une action gratuite d'interface, mais Tyrell doit être vivant à 20h00).
   * Rebelle A : [ACT: Attack Tyrell]
   * Rebelle B : [ACT: Attack Tyrell]
 * Résolution (Nuit précédente ou Juste avant le cut-off) :
   * La solution des Rebelles : Ils attaquent Tyrell la nuit précédente.
   * [RESOLVER] : Rebelle A + Rebelle B vs Tyrell.
   * Résultat : Tyrell est "H.S." (Hospitalisé/Assommé).
   * Conséquence : Un joueur H.S. perd ses PA pour le tour suivant.
   * Lendemain : Tyrell a 0 PA. Il ne peut pas se connecter au MESH. Il ne peut pas déposer sa loi. La loi reste bloquée dans son inventaire.
SCÉNARIO C : LE VOTE DE LA DERNIÈRE CHANCE
Situation : Le Flux est à 0. C'est la mort assurée ce soir.
 * L'Action Désespérée :
   Un joueur Savant utilise 1 PA pour COMPILE : "Loi de Surcharge : On autorise le Flux à descendre à -100 exceptionnellement, en échange de dégâts permanents sur le Bunker (Murs fissurés)."
 * Le Processus Rapide :
   * Matin : COMPILE -> Artefact créé.
   * Midi : Dépôt sur le MESH.
   * Après-midi : Tout le monde mise ses CS dessus (Panique générale). Elle gagne les Primaires.
   * Urgence Kernel : Normalement, le vote est le lendemain. Mais le Kernel détecte un état "Loi d'Urgence" (Optionnel).
   * Sinon (Standard) : Le vote a lieu le lendemain matin. Trop tard ? Non, car le Délestage a lieu la nuit.
   * Conclusion tragique : Le système législatif est lent (24h). On ne peut pas sauver le monde à 23h59 avec une loi. Il faut anticiper. Le Délestage aura lieu cette nuit. La loi passera demain pour éviter que ça recommence.
