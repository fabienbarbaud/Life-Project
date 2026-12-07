import { describe, expect, test } from "bun:test";
import {
  CONSOMMATION_ACTIF_FLUX,
  CONSOMMATION_VEILLE_FLUX,
  PA_PAR_CYCLE,
  PRODUCTION_CYCLE_FLUX,
  SALAIRE_CYCLE_CS,
} from "../src/constantes";
import { parserLoi } from "../src/grammaire";
import {
  ajouterCitoyen,
  creerEtat,
  demarrerCycleSuivant,
  passerAUBE,
  passerNUIT,
  resoudreOrdre,
  resoudreOrdres,
} from "../src/moteur";

function etatAvecTroisCitoyens(fluxInitial: number) {
  const etat = creerEtat(fluxInitial);
  ajouterCitoyen(etat, "A", "Alta");
  ajouterCitoyen(etat, "B", "Bart");
  ajouterCitoyen(etat, "C", "Clio");
  return etat;
}

describe("allocation des PA (Constante de Capacité)", () => {
  test("2 PA pour chaque citoyen à l'arrivée", () => {
    const etat = etatAvecTroisCitoyens(100);
    for (const citoyen of Object.values(etat.citoyens)) {
      expect(citoyen.pa).toBe(PA_PAR_CYCLE);
    }
  });

  test("un citoyen H.S. reçoit 0 PA le matin suivant", () => {
    const etat = etatAvecTroisCitoyens(100);
    etat.citoyens["A"].statuts.add("HS");
    etat.monde.phase = "NUIT";
    passerAUBE(etat);
    demarrerCycleSuivant(etat);
    expect(etat.citoyens["A"].pa).toBe(0);
    expect(etat.citoyens["B"].pa).toBe(PA_PAR_CYCLE);
  });
});

describe("loi du Flux — consommation nocturne", () => {
  test("trois citoyens actifs : -15 chacun", () => {
    const etat = etatAvecTroisCitoyens(100);
    passerNUIT(etat);
    expect(etat.monde.fluxGlobal).toBe(100 - 3 * CONSOMMATION_ACTIF_FLUX);
  });

  test("STANDBY réduit la consommation à 5", () => {
    const etat = etatAvecTroisCitoyens(100);
    etat.citoyens["A"].statuts.add("VEILLE");
    passerNUIT(etat);
    expect(etat.monde.fluxGlobal).toBe(
      100 - CONSOMMATION_VEILLE_FLUX - 2 * CONSOMMATION_ACTIF_FLUX,
    );
  });
});

describe("loi du Délestage (Recyclage)", () => {
  test("recycle les citoyens au Flux personnel le plus bas jusqu'à équilibrer", () => {
    const etat = etatAvecTroisCitoyens(20);
    etat.citoyens["A"].flux = 2;
    etat.citoyens["B"].flux = 10;
    etat.citoyens["C"].flux = 30;

    passerNUIT(etat);

    expect(etat.citoyens["A"].vivant).toBe(false);
    expect(etat.citoyens["B"].vivant).toBe(false);
    expect(etat.citoyens["C"].vivant).toBe(true);
    expect(etat.monde.fluxGlobal).toBe(20 + 2 + 10 - CONSOMMATION_ACTIF_FLUX);
    expect(etat.journal.filter((entree) => entree.type === "RECYCLAGE")).toHaveLength(3);
  });

  test("Recyclage rend les Flux personnels au Secteur", () => {
    const etat = etatAvecTroisCitoyens(20);
    etat.citoyens["A"].flux = 40;
    etat.citoyens["B"].flux = 0;
    etat.citoyens["C"].flux = 10;

    passerNUIT(etat);

    expect(etat.citoyens["A"].vivant).toBe(true);
    expect(etat.citoyens["B"].vivant).toBe(false);
    expect(etat.citoyens["C"].vivant).toBe(false);
    expect(etat.monde.fluxGlobal).toBe(20 + 0 + 10 - CONSOMMATION_ACTIF_FLUX);
  });

  test("Secteur vide → effondrement", () => {
    const etat = etatAvecTroisCitoyens(0);
    passerNUIT(etat);
    expect(etat.effondrement).toBe(true);
    expect(etat.citoyens["C"].vivant).toBe(false);
  });

  test("ON_PLAYER_DEATH déclenche les lois actives", () => {
    const etat = etatAvecTroisCitoyens(0);
    etat.lois["LAW_1"] = {
      id: "LAW_1",
      nom: "Éloge funèbre",
      auteur: "C",
      texte: "QUAND ON_PLAYER_DEATH → ALORS SEND_MESSAGE(ACTOR, \"Recyclage enregistré.\")",
      regle: parserLoi("QUAND ON_PLAYER_DEATH → ALORS SEND_MESSAGE(ACTOR, \"Recyclage enregistré.\")"),
      statut: "ACTIVE",
      mises: {},
      votes: {},
      cycleDepot: 1,
      raisonRejet: null,
    };
    passerNUIT(etat);
    expect(etat.messagerie["A"]).toEqual(["Recyclage enregistré."]);
  });
});

describe("résolution des ordres", () => {
  test("CYCLE : -1 PA, +20 Flux, salaire dû", () => {
    const etat = etatAvecTroisCitoyens(100);
    const resultat = resoudreOrdre(etat, { citoyenId: "A", actionId: "CYCLE" });
    expect(resultat.ok).toBe(true);
    expect(etat.citoyens["A"].pa).toBe(PA_PAR_CYCLE - 1);
    expect(etat.monde.fluxGlobal).toBe(100 + PRODUCTION_CYCLE_FLUX);
    expect(etat.citoyens["A"].statuts.has("SALAIRE_DU")).toBe(true);
  });

  test("ACT narrative : rejetée par le noyau déterministe", () => {
    const etat = etatAvecTroisCitoyens(100);
    const resultat = resoudreOrdre(etat, { citoyenId: "A", actionId: "ATTAQUER" });
    expect(resultat.ok).toBe(false);
    if (!resultat.ok) expect(resultat.erreur).toContain("ACTION_NON_DETERMINISTE");
    expect(etat.citoyens["A"].pa).toBe(PA_PAR_CYCLE);
  });

  test("PA insuffisants : ON_ACTION_FAIL déclenché, aucun effet", () => {
    const etat = etatAvecTroisCitoyens(100);
    etat.citoyens["A"].pa = 0;
    etat.lois["LAW_1"] = {
      id: "LAW_1",
      nom: "Refus vocal",
      auteur: "B",
      texte: "QUAND ON_ACTION_FAIL → ALORS SEND_MESSAGE(ACTOR, \"Le Secteur refuse ton ordre.\")",
      regle: parserLoi("QUAND ON_ACTION_FAIL → ALORS SEND_MESSAGE(ACTOR, \"Le Secteur refuse ton ordre.\")"),
      statut: "ACTIVE",
      mises: {},
      votes: {},
      cycleDepot: 1,
      raisonRejet: null,
    };
    const resultat = resoudreOrdre(etat, { citoyenId: "A", actionId: "CYCLE" });
    expect(resultat.ok).toBe(false);
    expect(etat.monde.fluxGlobal).toBe(100);
    expect(etat.messagerie["A"]).toEqual(["Le Secteur refuse ton ordre."]);
  });

  test("priorités v1.1 §6 : STANDBY (état) avant CYCLE (production) à PA égal", () => {
    const etat = etatAvecTroisCitoyens(100);
    etat.citoyens["A"].pa = 1;
    const resultats = resoudreOrdres(etat, [
      { citoyenId: "A", actionId: "CYCLE" },
      { citoyenId: "A", actionId: "STANDBY" },
    ]);
    expect(resultats[0]).toMatchObject({ ok: true, valeur: { actionId: "STANDBY" } });
    expect(resultats[1]).toMatchObject({ ok: false, erreur: "PA_INSUFFISANTS" });
    expect(etat.citoyens["A"].statuts.has("VEILLE")).toBe(true);
    expect(etat.monde.fluxGlobal).toBe(100);
  });
});

describe("salaire (loi par défaut)", () => {
  test("seul le CYCLE donne droit au salaire à l'AUBE", () => {
    const etat = etatAvecTroisCitoyens(100);
    resoudreOrdres(etat, [
      { citoyenId: "A", actionId: "CYCLE" },
      { citoyenId: "B", actionId: "STANDBY" },
    ]);
    passerNUIT(etat);
    passerAUBE(etat);
    expect(etat.citoyens["A"].cs).toBe(SALAIRE_CYCLE_CS);
    expect(etat.citoyens["B"].cs).toBe(0);
    expect(etat.citoyens["C"].cs).toBe(0);
  });
});

describe("phases du cycle", () => {
  test("les transitions hors séquence sont refusées", () => {
    const etat = etatAvecTroisCitoyens(100);
    expect(passerAUBE(etat).ok).toBe(false);
    expect(demarrerCycleSuivant(etat).ok).toBe(false);
  });

  test("JOUR → NUIT → AUBE → cycle suivant", () => {
    const etat = etatAvecTroisCitoyens(100);
    expect(passerNUIT(etat).ok).toBe(true);
    expect(etat.monde.phase).toBe("NUIT");
    expect(passerAUBE(etat).ok).toBe(true);
    expect(etat.monde.phase).toBe("AUBE");
    expect(demarrerCycleSuivant(etat).ok).toBe(true);
    expect(etat.monde.phase).toBe("JOUR");
    expect(etat.monde.cycle).toBe(2);
    expect(etat.citoyens["A"].pa).toBe(PA_PAR_CYCLE);
  });

  test("la Veille est effacée au nouveau matin", () => {
    const etat = etatAvecTroisCitoyens(100);
    resoudreOrdre(etat, { citoyenId: "A", actionId: "STANDBY" });
    passerNUIT(etat);
    passerAUBE(etat);
    demarrerCycleSuivant(etat);
    expect(etat.citoyens["A"].statuts.has("VEILLE")).toBe(false);
  });
});
