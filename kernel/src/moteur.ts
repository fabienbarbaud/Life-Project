// LIFE PROJECT — KERNEL
// Le moteur : Physique immuable (V1.6 §2, V1.1 §3-4), cycle JOUR → NUIT → AUBE, exécution des lois actives.
// Déterministe par construction : aucun hasard, aucun appel réseau, aucune date système.

import {
  COMPTAGE_MAX_EVENEMENTS_FLUX,
  CONSOMMATION_ACTIF_FLUX,
  CONSOMMATION_VEILLE_FLUX,
  COUT_ACTION_PA,
  PA_PAR_CYCLE,
  PRODUCTION_CYCLE_FLUX,
  SALAIRE_CYCLE_CS,
  STATUT_HS,
  STATUT_SALAIRE_DU,
  STATUT_VEILLE,
} from "./constantes";
import { citoyensVivants, journaliser } from "./etat";
import { appliquerEffets, conditionsRemplies, type ContexteEvaluation } from "./grammaire";
import { compilerLoi } from "./legislation";
import type {
  Citoyen,
  ContexteEvenement,
  EntreeJournal,
  EtatMonde,
  Evenement,
  Identifiant,
  Objet,
  Resultat,
} from "./types";

const EVENEMENTS_MONDIAUX = new Set<Evenement>(["ON_CYCLE_START", "ON_FLUX_CHANGE", "ON_TIME_THRESHOLD"]);

export function creerEtat(fluxInitial: number): EtatMonde {
  return {
    monde: { cycle: 1, phase: "JOUR", fluxGlobal: fluxInitial },
    citoyens: {},
    lois: {},
    messagerie: {},
    journal: [],
    effondrement: false,
  };
}

export function ajouterCitoyen(
  etat: EtatMonde,
  id: Identifiant,
  nom: string,
  alignement = "NEUTRE",
): Resultat<Citoyen> {
  if (etat.citoyens[id]) return { ok: false, erreur: "CITOYEN_EXISTANT" };
  const citoyen: Citoyen = {
    id,
    nom,
    pa: PA_PAR_CYCLE,
    cs: 0,
    flux: 0,
    alignement,
    statuts: new Set(),
    inventaire: [],
    vivant: true,
  };
  etat.citoyens[id] = citoyen;
  journaliser(etat, "ACTION", `${id} (${nom}) rejoint le Secteur avec ${PA_PAR_CYCLE} PA.`);
  return { ok: true, valeur: citoyen };
}

/**
 * Déclenche un événement sur toutes les lois actives.
 * Événement d'acteur (ON_ACTION_*, ON_PLAYER_DEATH) : évalué une fois avec le contexte fourni.
 * Événement mondial (ON_CYCLE_START, ON_FLUX_CHANGE, ON_TIME_THRESHOLD) : évalué pour CHAQUE citoyen
 * vivant comme ACTOR (lecture retenue : la « Taxe Oxygène » v1.1 vise chaque joueur riche) [À TRANCHER].
 */
export function declencherEvenement(
  etat: EtatMonde,
  evenement: Evenement,
  contexte: ContexteEvenement,
  profondeur = 0,
): void {
  if (profondeur > COMPTAGE_MAX_EVENEMENTS_FLUX) {
    journaliser(etat, "EVENEMENT", `Cascade d'événements arrêtée (profondeur ${profondeur} > ${COMPTAGE_MAX_EVENEMENTS_FLUX}).`);
    return;
  }
  const acteurs = EVENEMENTS_MONDIAUX.has(evenement) ? citoyensVivants(etat) : [contexte.acteur];
  for (const loi of Object.values(etat.lois)) {
    if (loi.statut !== "ACTIVE" || loi.regle.quand !== evenement) continue;
    for (const acteur of acteurs) {
      const ctx: ContexteEvaluation = {
        monde: etat.monde,
        acteur,
        cible: contexte.cible,
        action: contexte.action,
        seuil: contexte.seuil,
      };
      if (!conditionsRemplies(loi.regle, ctx)) continue;
      const fluxGlobalTouche = appliquerEffets(etat, loi.regle, ctx, loi.id);
      if (fluxGlobalTouche) {
        declencherEvenement(etat, "ON_FLUX_CHANGE", {}, profondeur + 1);
      }
    }
  }
}

export interface OrdreCitoyen {
  citoyenId: Identifiant;
  actionId: string;
  /** Pour COMPILE : texte de la proposition (grammaire complète). */
  texteLoi?: string;
  nomLoi?: string;
  /** Pour les conditions ACTION.INTENSITY. */
  intensite?: number;
}

/** V1.1 §6 : ordre de résolution nocturne — État&Défense avant Agression avant Production. */
const PRIORITE_ACTION: Record<string, number> = {
  STANDBY: 1,
  ATTAQUER: 2,
  VOLER: 2,
  SABOTER: 2,
  CYCLE: 3,
  COMPILE: 3,
  EXPLORER: 3,
};

export function resoudreOrdre(etat: EtatMonde, ordre: OrdreCitoyen): Resultat<{ actionId: string }> {
  const citoyen = etat.citoyens[ordre.citoyenId];
  if (!citoyen || !citoyen.vivant) return { ok: false, erreur: "CITOYEN_ABSENT" };
  const intensite = ordre.intensite ?? 1;

  if (citoyen.pa < COUT_ACTION_PA) {
    journaliser(etat, "ACTION", `${citoyen.id} : ${ordre.actionId} refusé — PA insuffisants.`);
    declencherEvenement(etat, "ON_ACTION_FAIL", {
      acteur: citoyen,
      action: { id: ordre.actionId, intensite, succes: false, raison: "PA_INSUFFISANTS" },
    });
    return { ok: false, erreur: "PA_INSUFFISANTS" };
  }

  switch (ordre.actionId) {
    case "CYCLE": {
      citoyen.pa -= COUT_ACTION_PA;
      etat.monde.fluxGlobal += PRODUCTION_CYCLE_FLUX;
      citoyen.statuts.add(STATUT_SALAIRE_DU);
      journaliser(
        etat,
        "ACTION",
        `${citoyen.id} : CYCLE (+${PRODUCTION_CYCLE_FLUX} Flux au Secteur, salaire dû).`,
      );
      declencherEvenement(etat, "ON_ACTION_SUCCESS", {
        acteur: citoyen,
        action: { id: "CYCLE", intensite, succes: true },
      });
      declencherEvenement(etat, "ON_FLUX_CHANGE", {});
      return { ok: true, valeur: { actionId: "CYCLE" } };
    }
    case "STANDBY": {
      citoyen.pa -= COUT_ACTION_PA;
      citoyen.statuts.add(STATUT_VEILLE);
      journaliser(etat, "ACTION", `${citoyen.id} : STANDBY (consommation réduite cette nuit).`);
      declencherEvenement(etat, "ON_ACTION_SUCCESS", {
        acteur: citoyen,
        action: { id: "STANDBY", intensite, succes: true },
      });
      return { ok: true, valeur: { actionId: "STANDBY" } };
    }
    case "COMPILE": {
      if (!ordre.texteLoi) return { ok: false, erreur: "TEXTE_LOI_REQUIS" };
      const compile = compilerLoi(etat, citoyen.id, ordre.nomLoi ?? "Proposition", ordre.texteLoi);
      if (!compile.ok) return compile;
      declencherEvenement(etat, "ON_ACTION_SUCCESS", {
        acteur: citoyen,
        action: { id: "COMPILE", intensite, succes: true },
      });
      return { ok: true, valeur: { actionId: "COMPILE" } };
    }
    default:
      return {
        ok: false,
        erreur: `ACTION_NON_DETERMINISTE : « ${ordre.actionId} » est une ACT narrative, résolue par [RESOLVER] la nuit — hors noyau déterministe v0.`,
      };
  }
}

/** Résolution d'une file d'ordres, dans l'ordre de priorité v1.1 §6 (stable : égalité = ordre d'arrivée). */
export function resoudreOrdres(etat: EtatMonde, ordres: OrdreCitoyen[]): Resultat<{ actionId: string }>[] {
  const tries = ordres
    .map((ordre, rang) => ({ ordre, rang }))
    .sort(
      (a, b) =>
        (PRIORITE_ACTION[a.ordre.actionId] ?? 3) - (PRIORITE_ACTION[b.ordre.actionId] ?? 3) || a.rang - b.rang,
    )
    .map(({ ordre }) => ordre);
  return tries.map((ordre) => resoudreOrdre(etat, ordre));
}

function consommationTotale(etat: EtatMonde): number {
  return citoyensVivants(etat).reduce(
    (somme, citoyen) =>
      somme + (citoyen.statuts.has(STATUT_VEILLE) ? CONSOMMATION_VEILLE_FLUX : CONSOMMATION_ACTIF_FLUX),
    0,
  );
}

/**
 * Loi du Flux + Loi du Délestage (V1.6 : « si le Flux global est inférieur à la consommation totale,
 * le système exécute automatiquement le Recyclage de citoyens pour stabiliser le système »).
 * Politique de Recyclage déterministe v0 : Flux personnel croissant, départage par id [À TRANCHER].
 */
export function passerNUIT(etat: EtatMonde): Resultat<void> {
  if (etat.monde.phase !== "JOUR") return { ok: false, erreur: "PHASE_INVALIDE" };
  etat.monde.phase = "NUIT";

  let aPayer = consommationTotale(etat);
  if (etat.monde.fluxGlobal >= aPayer) {
    etat.monde.fluxGlobal -= aPayer;
    journaliser(etat, "CONSOMMATION", `Nuit : -${aPayer} Flux pour ${citoyensVivants(etat).length} citoyens.`);
  } else {
    journaliser(
      etat,
      "RECYCLAGE",
      `Flux global (${etat.monde.fluxGlobal}) inférieur à la consommation (${aPayer}) : Délestage.`,
    );
    while (citoyensVivants(etat).length > 0 && etat.monde.fluxGlobal < consommationTotale(etat)) {
      const victime = citoyensVivants(etat).sort(
        (a, b) => a.flux - b.flux || a.id.localeCompare(b.id),
      )[0];
      victime.vivant = false;
      etat.monde.fluxGlobal += victime.flux;
      journaliser(
        etat,
        "RECYCLAGE",
        `${victime.id} recyclé : ${victime.flux} Flux personnels rendus au Secteur.`,
      );
      victime.flux = 0;
      declencherEvenement(etat, "ON_PLAYER_DEATH", { acteur: victime });
    }
    aPayer = consommationTotale(etat);
    if (citoyensVivants(etat).length === 0) {
      etat.effondrement = true;
      journaliser(etat, "RECYCLAGE", "Le Secteur est vide : effondrement (cf. V1.0 §3.I).");
    } else {
      etat.monde.fluxGlobal -= aPayer;
      journaliser(etat, "CONSOMMATION", `Nuit : -${aPayer} Flux pour ${citoyensVivants(etat).length} citoyens.`);
    }
  }
  declencherEvenement(etat, "ON_FLUX_CHANGE", {});
  return { ok: true, valeur: undefined };
}

/** Loi par défaut (V1.1 §4.1) : les citoyens ayant CYCLE encaissent leur salaire. */
export function passerAUBE(etat: EtatMonde): Resultat<void> {
  if (etat.monde.phase !== "NUIT") return { ok: false, erreur: "PHASE_INVALIDE" };
  etat.monde.phase = "AUBE";
  for (const citoyen of citoyensVivants(etat)) {
    if (citoyen.statuts.has(STATUT_SALAIRE_DU)) {
      citoyen.statuts.delete(STATUT_SALAIRE_DU);
      citoyen.cs += SALAIRE_CYCLE_CS;
      journaliser(etat, "SALAIRE", `${citoyen.id} : +${SALAIRE_CYCLE_CS} CS (salaire CYCLE).`);
    }
  }
  return { ok: true, valeur: undefined };
}

/** Nouveau matin : allocation de la Constante de Capacité, effacement de la Veille, événement ON_CYCLE_START. */
export function demarrerCycleSuivant(etat: EtatMonde): Resultat<void> {
  if (etat.monde.phase !== "AUBE") return { ok: false, erreur: "PHASE_INVALIDE" };
  etat.monde.cycle += 1;
  etat.monde.phase = "JOUR";
  for (const citoyen of citoyensVivants(etat)) {
    citoyen.pa = citoyen.statuts.has(STATUT_HS) ? 0 : PA_PAR_CYCLE;
    citoyen.statuts.delete(STATUT_VEILLE);
  }
  journaliser(etat, "EVENEMENT", `Cycle ${etat.monde.cycle} : JOUR. PA alloués.`);
  declencherEvenement(etat, "ON_CYCLE_START", {});
  return { ok: true, valeur: undefined };
}

export interface BulletinSecteur {
  cycle: number;
  phase: string;
  fluxGlobal: number;
  citoyensVivants: number;
  citoyensRecycles: number;
  loisActives: Identifiant[];
  effondrement: boolean;
}

export function bulletinDuSecteur(etat: EtatMonde): BulletinSecteur {
  const tous = Object.values(etat.citoyens);
  return {
    cycle: etat.monde.cycle,
    phase: etat.monde.phase,
    fluxGlobal: etat.monde.fluxGlobal,
    citoyensVivants: tous.filter((citoyen) => citoyen.vivant).length,
    citoyensRecycles: tous.filter((citoyen) => !citoyen.vivant).length,
    loisActives: Object.values(etat.lois)
      .filter((loi) => loi.statut === "ACTIVE")
      .map((loi) => loi.id),
    effondrement: etat.effondrement,
  };
}

export interface ChroniquePersonnelle {
  pa: number;
  cs: number;
  flux: number;
  statuts: string[];
  inventaire: Objet[];
  messages: string[];
  journal: EntreeJournal[];
}

export function chroniquePersonnelle(etat: EtatMonde, citoyenId: Identifiant): Resultat<ChroniquePersonnelle> {
  const citoyen = etat.citoyens[citoyenId];
  if (!citoyen) return { ok: false, erreur: "CITOYEN_ABSENT" };
  return {
    ok: true,
    valeur: {
      pa: citoyen.pa,
      cs: citoyen.cs,
      flux: citoyen.flux,
      statuts: [...citoyen.statuts],
      inventaire: [...citoyen.inventaire],
      messages: etat.messagerie[citoyenId] ?? [],
      journal: etat.journal.filter(
        (entree) => entree.detail.includes(citoyenId) || entree.detail.includes(citoyen.nom),
      ),
    },
  };
}
