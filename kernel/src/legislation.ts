// LIFE PROJECT — KERNEL
// Le Système Politique (V1.1 §5, V1.6) :
//   COMPILE (1 PA → objet LAW_DRAFT) → Primaires (enchères de CS, cut-off, mises perdantes détruites)
//   → Référendum (OUI > 50 %) → validation de compatibilité Physique → loi ACTIVE.

import {
  COUT_ACTION_PA,
  INVENTAIRE_MAX,
  STATUT_CREDIBILITE_PERDUE,
  STATUT_LOI_ACTIVE,
} from "./constantes";
import { journaliser } from "./etat";
import { ErreurGrammaire, parserLoi } from "./grammaire";
import type { EtatMonde, Loi, Objet, RegleLoi, Resultat } from "./types";

function prochainIdLoi(etat: EtatMonde): string {
  let n = 1;
  while (`LAW_${n}` in etat.lois) n++;
  return `LAW_${n}`;
}

export function compilerLoi(
  etat: EtatMonde,
  auteurId: string,
  nom: string,
  texte: string,
): Resultat<Loi> {
  const auteur = etat.citoyens[auteurId];
  if (!auteur || !auteur.vivant) return { ok: false, erreur: "CITOYEN_ABSENT" };
  if (auteur.pa < COUT_ACTION_PA) return { ok: false, erreur: "PA_INSUFFISANTS" };
  if (auteur.inventaire.length >= INVENTAIRE_MAX) return { ok: false, erreur: "INVENTAIRE_PLEIN" };

  let regle: RegleLoi;
  try {
    regle = parserLoi(texte);
  } catch (erreur) {
    if (erreur instanceof ErreurGrammaire) {
      return { ok: false, erreur: `GRAMMAIRE_INVALIDE : ${erreur.message}` };
    }
    throw erreur;
  }

  auteur.pa -= COUT_ACTION_PA;
  const id = prochainIdLoi(etat);
  const loi: Loi = {
    id,
    nom,
    auteur: auteurId,
    texte,
    regle,
    statut: "BROUILLON",
    mises: {},
    votes: {},
    cycleDepot: null,
    raisonRejet: null,
  };
  etat.lois[id] = loi;
  auteur.inventaire.push({ id: `DRAFT_${id}`, type: "LAW_DRAFT", nom });
  journaliser(etat, "ACTION", `${auteurId} compile la loi « ${nom} » (${id}) : -${COUT_ACTION_PA} PA.`);
  return { ok: true, valeur: loi };
}

/** Dépôt sur le Mur des Propositions — gratuit (V1.1 §5), mais l'Artefact doit être dans l'inventaire du porteur. */
export function deposerLoi(etat: EtatMonde, porteurId: string, loiId: string): Resultat<Loi> {
  const loi = etat.lois[loiId];
  if (!loi) return { ok: false, erreur: "LOI_ABSENTE" };
  if (loi.statut !== "BROUILLON") return { ok: false, erreur: "STATUT_INVALIDE" };

  const porteur = etat.citoyens[porteurId];
  if (!porteur || !porteur.vivant) return { ok: false, erreur: "CITOYEN_ABSENT" };
  if (porteur.statuts.has("HS")) {
    return { ok: false, erreur: "HS_HORS_MESH : un citoyen H.S. ne peut pas se connecter au MESH (V1.1 scénario B)." };
  }
  const rangArtefact = porteur.inventaire.findIndex((objet) => objet.id === `DRAFT_${loiId}`);
  if (rangArtefact === -1) {
    return { ok: false, erreur: "ARTEFACT_ABSENT : le brouillon LAW_DRAFT n'est pas dans cet inventaire." };
  }

  porteur.inventaire.splice(rangArtefact, 1);
  loi.statut = "DEPOSEE";
  loi.cycleDepot = etat.monde.cycle;
  journaliser(etat, "ACTION", `${porteurId} dépose la loi « ${loi.nom} » (${loiId}) sur le Mur des Propositions.`);
  return { ok: true, valeur: loi };
}

/** Vol / troc : un Artefact de loi se déplace d'inventaire en inventaire (V1.1 §5 note). */
export function transfererObjet(
  etat: EtatMonde,
  sourceId: string,
  cibleId: string,
  objetId: string,
): Resultat<Objet> {
  const source = etat.citoyens[sourceId];
  const cible = etat.citoyens[cibleId];
  if (!source || !source.vivant || !cible || !cible.vivant) return { ok: false, erreur: "CITOYEN_ABSENT" };
  const rang = source.inventaire.findIndex((objet) => objet.id === objetId);
  if (rang === -1) return { ok: false, erreur: "OBJET_ABSENT" };
  if (cible.inventaire.length >= INVENTAIRE_MAX) return { ok: false, erreur: "INVENTAIRE_PLEIN" };

  const [objet] = source.inventaire.splice(rang, 1);
  cible.inventaire.push(objet);
  journaliser(etat, "ACTION", `Transfert ${objetId} : ${sourceId} → ${cibleId}.`);
  return { ok: true, valeur: objet };
}

/** Mise de CS sur une proposition déposée (V1.1 §5 : « tous les joueurs peuvent miser »). */
export function miserCS(etat: EtatMonde, miseurId: string, loiId: string, montant: number): Resultat<Loi> {
  const loi = etat.lois[loiId];
  if (!loi) return { ok: false, erreur: "LOI_ABSENTE" };
  if (loi.statut !== "DEPOSEE") return { ok: false, erreur: "STATUT_INVALIDE" };

  const miseur = etat.citoyens[miseurId];
  if (!miseur || !miseur.vivant) return { ok: false, erreur: "CITOYEN_ABSENT" };
  if (!Number.isInteger(montant) || montant < 1) return { ok: false, erreur: "MISE_INVALIDE" };
  if (miseur.cs < montant) return { ok: false, erreur: "CS_INSUFFISANTS" };

  miseur.cs -= montant;
  loi.mises[miseurId] = (loi.mises[miseurId] ?? 0) + montant;
  journaliser(etat, "ACTION", `${miseurId} mise ${montant} CS sur « ${loi.nom} » (${loiId}).`);
  return { ok: true, valeur: loi };
}

/**
 * Cut-off des Primaires (20h00) : la proposition au plus gros cumul de CS gagne.
 * Les mises de la gagnante sont remboursées ; celles des perdantes sont déjà déduites = DÉTRUITES (V1.1 §5).
 */
export function cloturerPrimaires(etat: EtatMonde): Resultat<Loi | null> {
  const candidates = Object.values(etat.lois).filter((loi) => loi.statut === "DEPOSEE");
  if (candidates.length === 0) return { ok: true, valeur: null };

  const cumul = (loi: Loi) => Object.values(loi.mises).reduce((somme, mise) => somme + mise, 0);
  candidates.sort(
    (a, b) =>
      cumul(b) - cumul(a) ||
      (a.cycleDepot ?? 0) - (b.cycleDepot ?? 0) ||
      a.id.localeCompare(b.id),
  );
  const [gagnante] = candidates;
  if (!gagnante) return { ok: true, valeur: null };

  for (const [miseurId, mise] of Object.entries(gagnante.mises)) {
    const miseur = etat.citoyens[miseurId];
    if (miseur && miseur.vivant) {
      miseur.cs += mise;
      journaliser(etat, "ACTION", `Primaires (${gagnante.id}) : mise de ${miseurId} remboursée (+${mise} CS).`);
    }
  }
  gagnante.statut = "AU_VOTE";
  journaliser(
    etat,
    "ACTION",
    `Primaires (${gagnante.id}) : « ${gagnante.nom} » remporte le cut-off avec ${cumul(gagnante)} CS cumulés.`,
  );

  for (const perdante of candidates.slice(1)) {
    perdante.statut = "REJETEE";
    perdante.raisonRejet = "PRIMAIRES_PERDUES";
    journaliser(
      etat,
      "ACTION",
      `Primaires (${perdante.id}) : « ${perdante.nom} » perd — ses mises sont détruites.`,
    );
  }
  return { ok: true, valeur: gagnante };
}

/** Vote civique instantané et gratuit (V1.1 §5). Un seul vote par citoyen [À TRANCHER]. */
export function voter(etat: EtatMonde, citoyenId: string, loiId: string, oui: boolean): Resultat<Loi> {
  const loi = etat.lois[loiId];
  if (!loi) return { ok: false, erreur: "LOI_ABSENTE" };
  if (loi.statut !== "AU_VOTE") return { ok: false, erreur: "STATUT_INVALIDE" };

  const citoyen = etat.citoyens[citoyenId];
  if (!citoyen || !citoyen.vivant) return { ok: false, erreur: "CITOYEN_ABSENT" };
  if (loi.votes[citoyenId] !== undefined) return { ok: false, erreur: "DEJA_VOTE" };

  loi.votes[citoyenId] = oui;
  journaliser(etat, "ACTION", `${citoyenId} vote ${oui ? "OUI" : "NON"} sur « ${loi.nom} » (${loiId}).`);
  return { ok: true, valeur: loi };
}

/**
 * Invariant structurel de la Physique (V1.6 §2) : la Constante de Capacité est immuable.
 * Une loi ne peut ni créer ni détruire des PA — seulement en transférer (somme des deltas = 0).
 */
export function violationsPhysique(regle: RegleLoi): string[] {
  const violations: string[] = [];
  const sommePA = regle.effets
    .filter((effet) => effet.genre === "MODIFY_PA")
    .reduce((somme, effet) => somme + (effet.genre === "MODIFY_PA" ? effet.delta : 0), 0);
  if (sommePA !== 0) {
    violations.push(
      `CAPACITE_PA : la règle ${sommePA > 0 ? "crée" : "détruit"} ${Math.abs(sommePA)} PA ; la Constante de Capacité est immuable, seuls les transferts sont permis.`,
    );
  }
  return violations;
}

/**
 * Dépouillement du Référendum. OUI > 50 % strict (V1.1 §5), puis gate Physique.
 * `architecte` : hook optionnel de validation sémantique (l'ARCHITECT, LLM — hors noyau déterministe).
 */
export function depouillerReferendum(
  etat: EtatMonde,
  loiId: string,
  architecte?: (loi: Loi) => boolean,
): Resultat<Loi> {
  const loi = etat.lois[loiId];
  if (!loi) return { ok: false, erreur: "LOI_ABSENTE" };
  if (loi.statut !== "AU_VOTE") return { ok: false, erreur: "STATUT_INVALIDE" };

  const suffrages = Object.values(loi.votes);
  if (suffrages.length === 0) return { ok: false, erreur: "AUCUN_VOTE" };
  const oui = suffrages.filter((vote) => vote).length;
  if (oui * 2 <= suffrages.length) {
    loi.statut = "REJETEE";
    loi.raisonRejet = "MAJORITE_ABSENTE";
    journaliser(
      etat,
      "ACTION",
      `Référendum (${loi.id}) : ${oui}/${suffrages.length} OUI — la loi est rejetée.`,
    );
    return { ok: true, valeur: loi };
  }

  const violations = violationsPhysique(loi.regle);
  if (violations.length > 0) {
    loi.statut = "REJETEE";
    loi.raisonRejet = `VETO_PHYSIQUE : ${violations.join(" ; ")}`;
    const auteur = etat.citoyens[loi.auteur];
    if (auteur) {
      auteur.statuts.add(STATUT_CREDIBILITE_PERDUE);
    }
    journaliser(
      etat,
      "ACTION",
      `Référendum (${loi.id}) : vote majoritaire mais veto Physique — « ${loi.nom} » rejetée.`,
    );
    return { ok: true, valeur: loi };
  }

  if (architecte && !architecte(loi)) {
    loi.statut = "REJETEE";
    loi.raisonRejet = "VETO_ARCHITECTE";
    journaliser(
      etat,
      "ACTION",
      `Référendum (${loi.id}) : l'ARCHITECTE refuse « ${loi.nom} » (validation sémantique).`,
    );
    return { ok: true, valeur: loi };
  }

  loi.statut = STATUT_LOI_ACTIVE;
  journaliser(
    etat,
    "ACTION",
    `Référendum (${loi.id}) : ${oui}/${suffrages.length} OUI — « ${loi.nom} » est intégrée aux Protocoles.`,
  );
  return { ok: true, valeur: loi };
}
