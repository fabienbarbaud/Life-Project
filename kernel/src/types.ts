// LIFE PROJECT — KERNEL
// Types fondamentaux.
// Terminologie alignée sur le GDD V1.6 (game_design/game design v1.6.md, fait foi)
// et la base mécanique V1.1 (game_design/game design v1.1.md).

/** Identifiant stable (citoyen, loi, objet). */
export type Identifiant = string;

/** Objet d'inventaire (V1.1 §2.B — liste d'objets, limite de 5 emplacements). */
export interface Objet {
  id: Identifiant;
  type: string;
  nom: string;
}

/** Un Citoyen (V1.1 §2 : Tabula Rasa — pas de niveau, pas de classe). */
export interface Citoyen {
  id: Identifiant;
  nom: string;
  /** Points d'Action — alloués par le Secteur (Physique : 2 par cycle). */
  pa: number;
  /** Crédit Social — monnaie du Pouvoir (enchères, troc). Stock illimité. */
  cs: number;
  /** Flux personnel (énergie vitale de l'individu). */
  flux: number;
  /** Alignement libre (ex. "OUVRIER", "TECHNOCRATE"). */
  alignement: string;
  /** Statuts actifs (ex. "HS", "VEILLE", "SALAIRE_DU", "CREDIBILITE_PERDUE"). */
  statuts: Set<string>;
  inventaire: Objet[];
  /** false une fois recyclé (retiré du Secteur). */
  vivant: boolean;
}

/** Phases de la Boucle Temporelle (V1.1 §1 : 24h réelles = 1 cycle). */
export type Phase = "JOUR" | "NUIT" | "AUBE";

export interface Monde {
  cycle: number;
  phase: Phase;
  /** Réserve d'énergie du Secteur (le compteur global de Flux). */
  fluxGlobal: number;
}

/** Entrée du journal du Secteur (trace déterministe de tout ce que le KERNEL a fait). */
export interface EntreeJournal {
  cycle: number;
  phase: Phase;
  /** Ex. "ACTION", "EFFET_LOI", "CONSOMMATION", "RECYCLAGE", "MESSAGE", "SALAIRE", "EVENEMENT". */
  type: string;
  detail: string;
}

/** État complet du monde, sérialisable, propriété exclusive du KERNEL. */
export interface EtatMonde {
  monde: Monde;
  citoyens: Record<Identifiant, Citoyen>;
  lois: Record<Identifiant, Loi>;
  /** Messagerie MESH — boîte de réception par citoyen (effet SEND_MESSAGE). */
  messagerie: Record<Identifiant, string[]>;
  journal: EntreeJournal[];
  /** true si le Secteur s'est vidé de tout citoyen (collapse, cf. V1.0 §3.I). */
  effondrement: boolean;
}

// ─── Grammaire de l'Invention (V1.6 : QUAND [Événement] + SI [Condition] → ALORS [Effet]) ───

/** Déclencheurs officiels (V1.6). */
export type Evenement =
  | "ON_ACTION_SUCCESS"
  | "ON_ACTION_FAIL"
  | "ON_CYCLE_START"
  | "ON_FLUX_CHANGE"
  | "ON_PLAYER_DEATH"
  | "ON_TIME_THRESHOLD";

/** Champs de filtrage officiels (V1.6) + extension v0 : ACTOR.FLUX, TARGET.CS, TARGET.PA, TARGET.FLUX. */
export type ChampCondition =
  | "ACTOR.CS"
  | "ACTOR.PA"
  | "ACTOR.FLUX"
  | "ACTOR.ALIGNMENT"
  | "TARGET.CS"
  | "TARGET.PA"
  | "TARGET.FLUX"
  | "TARGET.TYPE"
  | "ACTION.INTENSITY"
  | "WORLD.FLUX";

export type Operateur = "<" | "<=" | ">" | ">=" | "==" | "!=";

export interface Condition {
  champ: ChampCondition;
  op: Operateur;
  valeur: number | string;
}

/** Cible d'un effet : l'auteur de l'action, sa victime/cible, ou (MODIFY_FLUX seul) le Secteur. */
export type CibleEffet = "ACTOR" | "TARGET" | "MONDE";

export type Effet =
  | { genre: "MODIFY_CS"; cible: "ACTOR" | "TARGET"; delta: number }
  | { genre: "MODIFY_PA"; cible: "ACTOR" | "TARGET"; delta: number }
  | { genre: "MODIFY_FLUX"; cible: CibleEffet; delta: number }
  | { genre: "SET_STATUS"; cible: "ACTOR" | "TARGET"; statut: string }
  | { genre: "ADD_ITEM"; cible: "ACTOR" | "TARGET"; objetType: string; objetNom: string }
  | { genre: "SEND_MESSAGE"; cible: "ACTOR" | "TARGET"; message: string };

/** Une règle de loi, forme structurée issue du parsing du texte. */
export interface RegleLoi {
  quand: Evenement;
  conditions: Condition[];
  effets: Effet[];
}

export type StatutLoi =
  | "BROUILLON" // objet LAW_DRAFT, encore dans l'inventaire de quelqu'un
  | "DEPOSEE" // sur le Mur des Propositions, ouverte aux mises de CS
  | "AU_VOTE" // gagnante des Primaires, soumise au Référendum
  | "ACTIVE" // votée et compatible Physique : exécutée par le moteur
  | "REJETEE";

/** Une loi, du brouillon à l'adoption. */
export interface Loi {
  id: Identifiant;
  nom: string;
  auteur: Identifiant;
  /** Texte canonique de la grammaire (source de vérité affichée). */
  texte: string;
  regle: RegleLoi;
  statut: StatutLoi;
  /** Primaires : citoyenId → CS misés. */
  mises: Record<Identifiant, number>;
  /** Référendum : citoyenId → true (OUI) / false (NON). */
  votes: Record<Identifiant, boolean>;
  cycleDepot: number | null;
  raisonRejet: string | null;
}

/** Contexte d'un événement déclenché — fourni par le moteur ou l'orchestrateur. */
export interface ContexteEvenement {
  /** Auteur de l'action / citoyen concerné par un événement mondial. */
  acteur?: Citoyen;
  /** Victime / récipiendaire. */
  cible?: Citoyen;
  action?: {
    id: string;
    intensite: number;
    succes: boolean;
    raison?: string;
  };
  /** Pour ON_TIME_THRESHOLD : le seuil franchi (ex. { type: "HEURE", valeur: 20 }). */
  seuil?: { type: string; valeur: number };
}

/** Résultat d'une opération du KERNEL : soit une valeur, soit une erreur explicite. */
export type Resultat<T> = { ok: true; valeur: T } | { ok: false; erreur: string };
