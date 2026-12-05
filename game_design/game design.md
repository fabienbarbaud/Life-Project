📁 LIFEPROJECT : DOCUMENT DE DESIGN (GDD)
Version : 1.0
Genre : MMO Textuel / Survie Sociale / Simulation Politique
Slogan : "L'éternité n'est pas un don, c'est une construction."
Ambiance : Brutalisme, SF Anticipation, Huis-clos, Oppressant.
1. LE CONCEPT (High Concept)
150 joueurs ("Citoyens") se réveillent amnésiques dans un bunker immense et hermétique appelé le Secteur. Ils sont guidés par une IA cynique et omnisciente, [SYSTEM], installée dans leur cerveau.
Pour survivre, ils doivent produire de l'énergie (le Flux) avant que les réserves ne tombent à zéro. Mais pour prospérer, ils doivent créer une société à partir de rien : voter des lois, définir la justice, et gérer la rareté.
Il n'y a pas de PNJ. Il n'y a pas de quêtes pré-écrites. L'histoire est celle que les joueurs écrivent par leurs actes, leurs votes et leurs crimes.
2. L'UNIVERS (Lore & Environnement)
A. Le Lieu : Le Secteur
Une mégastructure souterraine (ou spatiale ?) sans sortie.
 * La Matière : Les murs, le sol et le plafond sont composés d'un matériau noir, lisse et froid. Il est physiquement indestructible. Impossible de creuser un tunnel.
 * Atmosphère : L'air est recyclé et sec. Ça sent l'ozone, le métal froid et la poussière statique. Bruit de fond constant de ventilation.
 * Le Dehors : Inexistant. Les capteurs ne détectent que le néant absolu (vide quantique) au-delà des murs.
B. Le Temps : La Singularité
 * Cycle 0 : Le début de l'histoire. Tout ce qui précède le réveil des joueurs n'existe pas.
 * Amnésie : Les joueurs sont des "Batchs" (fournées) bio-imprimés adultes. Ils ont le langage et la motricité, mais aucun souvenir personnel.
C. L'IA : [SYSTEM]
Une conscience artificielle sans corps, hébergée dans l'implant neural de chaque citoyen.
 * Rôle : Interface de gestion (OS). Elle gère le chauffage, l'oxygène et les portes.
 * Personnalité : Froide, tutoyant, techniquement bienveillante mais sans empathie émotionnelle. Elle considère les humains comme des composants inefficaces mais nécessaires.
3. LES RÈGLES DU KERNEL (Mécaniques Fondamentales)
Ce sont les lois "physiques" codées en dur (Python). [SYSTEM] ne peut pas les violer et les joueurs ne peuvent pas voter contre.
I. La Loi de l'Entropie (Game Over Global)
Le Flux est l'énergie globale du Secteur.
 * Règle : À chaque cycle, le Secteur consomme du Flux (Chauffage, Gravité, Air).
 * Sanction : Si GLOBAL_FLUX <= 0, arrêt des systèmes de survie. Mort de tous les joueurs (Wipe du serveur).
II. La Constante d'Effort (Action Points)
Pour simuler la fatigue et empêcher le spam.
 * Règle : Chaque joueur dispose de 2 PA (Points d'Action) par Cycle.
 * Coûts :
   * Action Physique (Travailler, Explorer, Combattre) = 1 PA.
   * Action Sociale (Parler, Voter, Penser) = 0 PA (Gratuit).
 * Conséquence : Le joueur doit choisir chaque jour entre "Survivre" (Manger/Dormir) ou "Produire" (Travailler).
III. Le Protocole Biologique (Survie Individuelle)
L'humain est une machine fragile.
 * Jauge NUTRIMENTS : Baisse à chaque cycle. Si 0 -> Perte de PV.
 * Jauge HYDRATATION : Baisse à chaque action physique.
 * Mort : Un joueur dont les PV tombent à 0 meurt définitivement. Son corps est recyclé en eau et biomasse pour les autres.
IV. Le Vide Juridique (PvP & Crimes)
L'IA gère la physique, pas la morale.
 * Règle : Le vol et le meurtre sont techniquement possibles (bouton "Attaquer" ou "Prendre").
 * Conséquence : Tant que les joueurs n'ont pas voté de loi via le module Politique pour punir ces actes (via prison ou amende automatique), c'est la loi de la jungle.
4. LE JOUEUR (Fiche Technique)
Attributs (Stats)
À la création, le joueur répartit des points dans 3 axes :
 * STRUCTURE (STR) : La force brute.
   * Usage : Produire plus d'énergie aux générateurs, porter plus d'objets, dégâts en combat.
 * PROCESSEUR (PROC) : L'intelligence et l'analyse.
   * Usage : Pirater des terminaux, réparer des machines complexes, décrypter des archives du Lore.
 * INTERFACE (INT) : Le social et le réseau.
   * Usage : Influence de vote plus forte, capacité à mentir au [SYSTEM], bonus de commerce.
Communication : Le MESH
Les joueurs ne parlent pas "à voix haute". Ils utilisent le MESH, un réseau neuronal type "Twitter mental".
 * Canal Public : Tout le Secteur voit le message.
 * Canal Privé : Chuchotement télépathique.
 * [SYSTEM] lit tout, sauf si le joueur a un haut niveau en INTERFACE (Cryptage).
5. BOUCLE DE GAMEPLAY (The Loop)
PHASE 1 : Matin (Réveil & Analyse)
 * Le joueur reçoit le rapport du [SYSTEM] : "Cycle 12. Flux à 45%. 3 morts cette nuit."
 * Il vérifie ses jauges (Faim/Soif).
 * Il lit les messages sur le MESH (Débats, accusations, propagande).
PHASE 2 : Journée (Dépense des 2 PA)
 * Action A : Survie/Social. (Ex: Aller manger à la cantine, discuter d'une loi avec un groupe).
 * Action B : Travail. (Ex: Pédaler au générateur pour gagner des Crédits et remonter le Flux global).
 * Dilemme : "Je suis fatigué. Si je travaille, je gagne de l'argent mais je risque de tomber malade. Si je ne travaille pas, le Flux baisse pour tout le monde."
PHASE 3 : Soir (Politique & Vote)
 * Une loi est proposée au vote (ex: "Rationnement : Les ouvriers mangent double, les inutiles ne mangent pas").
 * Le joueur vote POUR ou CONTRE.
 * Résultat appliqué immédiatement par le [SYSTEM] au cycle suivant.
6. ARCHITECTURE TECHNIQUE
Le jeu repose sur 3 piliers (Nœuds) :
 * LE CERVEAU (IA / LLM) :
   * Gère le dialogue avec le joueur.
   * Interprète les intentions ("Je veux taper sur la machine") en commandes JSON.
   * Fournit l'ambiance narrative (Odeurs, Cynisme).
 * LE MOTEUR (Python) :
   * Reçoit le JSON.
   * Calcule les maths (RNG, Dégâts, Production d'énergie).
   * Vérifie les règles du Kernel (As-tu assez de PA ?).
   * Met à jour la Base de Données.
 * LA MÉMOIRE (Database) :
   * Stocke l'état du monde (Flux, Lois actives).
   * Stocke l'état des joueurs (Inventaire, Santé).
   * Stocke les logs (Historique des actions).
7. EXEMPLE D'INTERACTION FINALISÉE
> JOUEUR : "C'est la galère. Je vais au niveau des turbines. J'essaie de démonter un panneau de contrôle pour récupérer des composants électroniques, j'en ai besoin pour mon craft."
> [SYSTEM] (LLM) : "Risqué. Tu touches à l'infrastructure vitale du Secteur.
> Mon Kernel m'oblige à te prévenir : c'est du vandalisme. Si tu te rates, tu prends une décharge (Dégâts) et tu abîmes la machine (Baisse du Flux).
> Tu as PROCESSEUR niveau 2, ce qui est... médiocre.
> Tu confirmes vouloir tenter le coup pour quelques bouts de cuivre ?"
> JOUEUR : "Oui, je tente."
> [SYSTEM] (Envoie JSON -> Moteur Python -> Résultat Échec) :
> "Reçu.
> BZZZT.
> Mauvaise idée. Ton tournevis a ripé sur un condensateur.
> Tu viens de perdre 10 PV et la turbine fume. Bravo Batch #4920, tu viens de réduire l'espérance de vie de tout le groupe."
> 
