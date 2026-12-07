// LIFE PROJECT — KERNEL
// PHYSIQUE DU SECTEUR (V1.6 §2 : immuable, jamais modifiable par vote).
// Valeurs issues de la base mécanique V1.1 ; les valeurs marquées [À TRANCHER]
// ne sont pas fixées par le design : défauts d'implémentation v0, à trancher dans le GDD.

/** Constante de Capacité (V1.6 §2) : PA alloués par le Secteur à chaque citoyen, chaque matin. */
export const PA_PAR_CYCLE = 2;

/** Unité d'Action (V1.6 §2) : coût PA de toute action (CYCLE, STANDBY, COMPILE...). */
export const COUT_ACTION_PA = 1;

/** Loi du Flux (V1.1 §3) : production d'une action CYCLE, en Flux global. */
export const PRODUCTION_CYCLE_FLUX = 20;

/** Loi du Flux (V1.1 §3) : consommation d'un citoyen Actif pendant la nuit. */
export const CONSOMMATION_ACTIF_FLUX = 15;

/** Action STANDBY (V1.1 §4.2) : consommation réduite d'un citoyen en Veille. */
export const CONSOMMATION_VEILLE_FLUX = 5;

/** V1.1 §2.B : emplacements d'inventaire par citoyen. */
export const INVENTAIRE_MAX = 5;

/** [À TRANCHER] V1.1 §4.1 fixe le principe du salaire CYCLE (« loi par défaut »), pas le montant. */
export const SALAIRE_CYCLE_CS = 10;

/** [À TRANCHER] Garde anti-récursion : ré-entrées max de ON_FLUX_CHANGE par mutation de Flux. */
export const COMPTAGE_MAX_EVENEMENTS_FLUX = 8;

/** Statut V1.1 scénario B : citoyen assommé/hospitalisé — 0 PA, pas d'accès MESH. */
export const STATUT_HS = "HS";

/** Consommation nuit en cours (STANDBY) — posée au JOUR, consommée à la NUIT. */
export const STATUT_VEILLE = "VEILLE";

/** Loi par défaut V1.1 §4.1 : le CYCLE donne droit au salaire du lendemain. */
export const STATUT_SALAIRE_DU = "SALAIRE_DU";

/** [À TRANCHER] V1.6 : perte de crédibilité en cas de veto Physique — portée par l'auteur. */
export const STATUT_CREDIBILITE_PERDUE = "CREDIBILITE_PERDUE";

/** Statut d'une loi validée par le référendum (V1.1 §5 : « intégrée au Prompt Système pour toujours »). */
export const STATUT_LOI_ACTIVE = "ACTIVE";
