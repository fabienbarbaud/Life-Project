import { describe, expect, test } from "bun:test";
import { COMPTAGE_MAX_EVENEMENTS_FLUX, PRODUCTION_CYCLE_FLUX, SALAIRE_CYCLE_CS } from "../src/constantes";
import { cloturerPrimaires, compilerLoi, deposerLoi, depouillerReferendum, miserCS, voter } from "../src/legislation";
import { parserLoi } from "../src/grammaire";
import {
  ajouterCitoyen,
  bulletinDuSecteur,
  chroniquePersonnelle,
  creerEtat,
  demarrerCycleSuivant,
  passerAUBE,
  passerNUIT,
  resoudreOrdres,
} from "../src/moteur";

const TAXE_OXYGENE =
  "QUAND ON_CYCLE_START + SI ACTOR.CS > 100 → ALORS MODIFY_CS(ACTOR, -10) ET MODIFY_FLUX(MONDE, +50)";

describe("cycle législatif complet (V1.6)", () => {
  test("COMPILE → Primaires → Référendum → loi exécutée au cycle suivant", () => {
    const etat = creerEtat(100);
    ajouterCitoyen(etat, "solon", "Solon");
    ajouterCitoyen(etat, "tyrell", "Tyrell");
    ajouterCitoyen(etat, "rebelle", "Rebelle");
    etat.citoyens["solon"].cs = 150;
    etat.citoyens["tyrell"].cs = 20;

    const compile = compilerLoi(etat, "solon", "Taxe Oxygène", TAXE_OXYGENE);
    expect(compile.ok).toBe(true);
    expect(deposerLoi(etat, "solon", "LAW_1").ok).toBe(true);
    expect(miserCS(etat, "solon", "LAW_1", 50).ok).toBe(true);

    const cloture = cloturerPrimaires(etat);
    expect(cloture).toMatchObject({ ok: true, valeur: { statut: "AU_VOTE" } });

    voter(etat, "solon", "LAW_1", true);
    voter(etat, "tyrell", "LAW_1", true);
    voter(etat, "rebelle", "LAW_1", false);
    expect(depouillerReferendum(etat, "LAW_1").ok).toBe(true);
    expect(etat.lois["LAW_1"]?.statut).toBe("ACTIVE");

    const resultats = resoudreOrdres(etat, [
      { citoyenId: "solon", actionId: "CYCLE" },
      { citoyenId: "tyrell", actionId: "STANDBY" },
      { citoyenId: "rebelle", actionId: "CAMPAIGN" },
    ]);
    expect(resultats[0]).toMatchObject({ ok: true, valeur: { actionId: "STANDBY" } });
    expect(resultats[1]).toMatchObject({ ok: true, valeur: { actionId: "CYCLE" } });
    expect(resultats[2].ok).toBe(false);
    expect(etat.monde.fluxGlobal).toBe(100 + PRODUCTION_CYCLE_FLUX);

    expect(passerNUIT(etat).ok).toBe(true);
    expect(etat.monde.fluxGlobal).toBe(120 - 15 - 5 - 15);

    expect(passerAUBE(etat).ok).toBe(true);
    expect(etat.citoyens["solon"].cs).toBe(150 + SALAIRE_CYCLE_CS);

    expect(demarrerCycleSuivant(etat).ok).toBe(true);

    expect(etat.monde.cycle).toBe(2);
    expect(etat.monde.fluxGlobal).toBe(85 + 50);
    expect(etat.citoyens["solon"].cs).toBe(160 - 10);
    expect(etat.citoyens["tyrell"].cs).toBe(20);
    expect(bulletinDuSecteur(etat)).toMatchObject({
      cycle: 2,
      phase: "JOUR",
      fluxGlobal: 135,
      citoyensVivants: 3,
      loisActives: ["LAW_1"],
      effondrement: false,
    });
    expect(chroniquePersonnelle(etat, "solon")).toMatchObject({
      ok: true,
      valeur: { pa: 2, cs: 150, flux: 0 },
    });
  });

  test("la taxe épargne les citoyens pauvres", () => {
    const etat = creerEtat(500);
    ajouterCitoyen(etat, "pauvre", "Pauvre");
    etat.lois["LAW_1"] = {
      id: "LAW_1",
      nom: "Taxe Oxygène",
      auteur: "pauvre",
      texte: TAXE_OXYGENE,
      regle: parserLoi(TAXE_OXYGENE),
      statut: "ACTIVE",
      mises: {},
      votes: {},
      cycleDepot: 1,
      raisonRejet: null,
    };
    etat.monde.phase = "AUBE";
    demarrerCycleSuivant(etat);
    expect(etat.citoyens["pauvre"].cs).toBe(0);
    expect(etat.monde.fluxGlobal).toBe(500);
  });
});

describe("garde de cascade ON_FLUX_CHANGE", () => {
  test("une loi auto-alimentée est bornée par COMPTAGE_MAX_EVENEMENTS_FLUX", () => {
    const etat = creerEtat(100);
    ajouterCitoyen(etat, "seul", "Seul");
    etat.lois["LAW_1"] = {
      id: "LAW_1",
      nom: "Poussette perpétuelle",
      auteur: "seul",
      texte: "QUAND ON_FLUX_CHANGE → ALORS MODIFY_FLUX(MONDE, +1)",
      regle: parserLoi("QUAND ON_FLUX_CHANGE → ALORS MODIFY_FLUX(MONDE, +1)"),
      statut: "ACTIVE",
      mises: {},
      votes: {},
      cycleDepot: 1,
      raisonRejet: null,
    };

    expect(passerNUIT(etat).ok).toBe(true);

    expect(etat.monde.fluxGlobal).toBe(100 - 15 + COMPTAGE_MAX_EVENEMENTS_FLUX + 1);
    expect(etat.journal.some((entree) => entree.detail.includes("Cascade d'événements arrêtée"))).toBe(true);
  });
});
