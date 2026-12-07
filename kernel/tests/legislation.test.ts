import { describe, expect, test } from "bun:test";
import {
  cloturerPrimaires,
  compilerLoi,
  deposerLoi,
  depouillerReferendum,
  miserCS,
  transfererObjet,
  voter,
} from "../src/legislation";
import { ajouterCitoyen, creerEtat } from "../src/moteur";

const TAXE = "QUAND ON_CYCLE_START + SI ACTOR.CS > 100 → ALORS MODIFY_CS(ACTOR, -10) ET MODIFY_FLUX(MONDE, +50)";

function etatDeBase() {
  const etat = creerEtat(100);
  ajouterCitoyen(etat, "solon", "Solon");
  ajouterCitoyen(etat, "tyrell", "Tyrell");
  ajouterCitoyen(etat, "rebelle", "Rebelle");
  return etat;
}

function loiVivante(
  etat: ReturnType<typeof creerEtat>,
  auteur: string,
  texte: string,
  nom = "Proposition",
) {
  const compile = compilerLoi(etat, auteur, nom, texte);
  if (!compile.ok) throw new Error(compile.erreur);
  const depot = deposerLoi(etat, auteur, compile.valeur.id);
  if (!depot.ok) throw new Error(depot.erreur);
  return depot.valeur;
}

describe("COMPILE", () => {
  test("1 PA → objet LAW_DRAFT, loi BROUILLON", () => {
    const etat = etatDeBase();
    const resultat = compilerLoi(etat, "solon", "Taxe Oxygène", TAXE);
    expect(resultat.ok).toBe(true);
    expect(etat.citoyens["solon"].pa).toBe(1);
    expect(etat.citoyens["solon"].inventaire[0]).toMatchObject({ type: "LAW_DRAFT", nom: "Taxe Oxygène" });
    expect(etat.lois["LAW_1"]?.statut).toBe("BROUILLON");
  });

  test("refus sans PA", () => {
    const etat = etatDeBase();
    etat.citoyens["solon"].pa = 0;
    expect(compilerLoi(etat, "solon", "Taxe", TAXE)).toMatchObject({ ok: false, erreur: "PA_INSUFFISANTS" });
  });

  test("refus si grammaire invalide", () => {
    const etat = etatDeBase();
    const resultat = compilerLoi(etat, "solon", "N'importe quoi", "N'importe quoi");
    expect(resultat.ok).toBe(false);
    if (!resultat.ok) expect(resultat.erreur).toContain("GRAMMAIRE_INVALIDE");
    expect(etat.citoyens["solon"].pa).toBe(2);
  });

  test("refus si inventaire plein", () => {
    const etat = etatDeBase();
    for (let i = 0; i < 5; i++) {
      etat.citoyens["solon"].inventaire.push({ id: `OBJ_${i}`, type: "CACAHUETES", nom: `P${i}` });
    }
    expect(compilerLoi(etat, "solon", "Taxe", TAXE)).toMatchObject({ ok: false, erreur: "INVENTAIRE_PLEIN" });
  });
});

describe("Dépôt", () => {
  test("l'Artefact est retiré de l'inventaire, la loi passe DEPOSEE", () => {
    const etat = etatDeBase();
    const compile = compilerLoi(etat, "solon", "Taxe Oxygène", TAXE);
    expect(compile.ok).toBe(true);
    const depot = deposerLoi(etat, "solon", "LAW_1");
    expect(depot.ok).toBe(true);
    expect(etat.lois["LAW_1"]?.statut).toBe("DEPOSEE");
    expect(etat.lois["LAW_1"]?.cycleDepot).toBe(1);
    expect(etat.citoyens["solon"].inventaire).toHaveLength(0);
  });

  test("un citoyen H.S. ne peut pas se connecter au MESH (scénario B)", () => {
    const etat = etatDeBase();
    compilerLoi(etat, "solon", "Esclavage des nouveaux", TAXE);
    etat.citoyens["solon"].statuts.add("HS");
    expect(deposerLoi(etat, "solon", "LAW_1").ok).toBe(false);
    expect(etat.lois["LAW_1"]?.statut).toBe("BROUILLON");
  });

  test("la loi volée peut être déposée par le voleur", () => {
    const etat = etatDeBase();
    compilerLoi(etat, "solon", "Esclavage des nouveaux", TAXE);
    const transfert = transfererObjet(etat, "solon", "tyrell", "DRAFT_LAW_1");
    expect(transfert.ok).toBe(true);
    expect(deposerLoi(etat, "tyrell", "LAW_1").ok).toBe(true);
    expect(etat.lois["LAW_1"]?.statut).toBe("DEPOSEE");
  });
});

describe("Primaires", () => {
  test("miserCS déduit le CS et l'inscrit", () => {
    const etat = etatDeBase();
    etat.citoyens["tyrell"].cs = 100;
    loiVivante(etat, "solon", TAXE);
    const mise = miserCS(etat, "tyrell", "LAW_1", 30);
    expect(mise.ok).toBe(true);
    expect(etat.citoyens["tyrell"].cs).toBe(70);
    expect(etat.lois["LAW_1"]?.mises).toEqual({ tyrell: 30 });
  });

  test("refus de mise excessive", () => {
    const etat = etatDeBase();
    etat.citoyens["tyrell"].cs = 5;
    loiVivante(etat, "solon", TAXE);
    expect(miserCS(etat, "tyrell", "LAW_1", 10)).toMatchObject({ ok: false, erreur: "CS_INSUFFISANTS" });
  });

  test("la gagnante passe AU_VOTE avec mises remboursées, les perdantes sont REJETEES", () => {
    const etat = etatDeBase();
    etat.citoyens["tyrell"].cs = 200;
    loiVivante(etat, "solon", TAXE, "Taxe Oxygène");
    loiVivante(etat, "rebelle", "QUAND ON_ACTION_SUCCESS → ALORS SEND_MESSAGE(ACTOR, \"Vive le rebelle.\")", "Proclamation");
    expect(miserCS(etat, "tyrell", "LAW_1", 30).ok).toBe(true);
    expect(miserCS(etat, "tyrell", "LAW_2", 100).ok).toBe(true);

    const cloture = cloturerPrimaires(etat);
    expect(cloture.ok).toBe(true);
    expect(cloture.ok ? cloture.valeur?.id : null).toBe("LAW_2");
    expect(etat.lois["LAW_2"]?.statut).toBe("AU_VOTE");
    expect(etat.citoyens["tyrell"].cs).toBe(170);
    expect(etat.lois["LAW_1"]?.statut).toBe("REJETEE");
    expect(etat.lois["LAW_1"]?.raisonRejet).toBe("PRIMAIRES_PERDUES");
  });

  test("égalité de mises : dépôt le plus ancien gagne", () => {
    const etat = etatDeBase();
    etat.citoyens["tyrell"].cs = 100;
    loiVivante(etat, "solon", TAXE, "Première");
    etat.monde.cycle = 2;
    loiVivante(etat, "rebelle", TAXE, "Seconde");
    miserCS(etat, "tyrell", "LAW_1", 50);
    miserCS(etat, "tyrell", "LAW_2", 50);

    const cloture = cloturerPrimaires(etat);
    expect(cloture.ok ? cloture.valeur?.id : null).toBe("LAW_1");
  });

  test("aucune proposition déposée → null", () => {
    const etat = etatDeBase();
    expect(cloturerPrimaires(etat)).toEqual({ ok: true, valeur: null });
  });
});

describe("Référendum", () => {
  test("vote unique par citoyen", () => {
    const etat = etatDeBase();
    loiVivante(etat, "solon", TAXE);
    cloturerPrimaires(etat);
    expect(voter(etat, "tyrell", "LAW_1", true).ok).toBe(true);
    expect(voter(etat, "tyrell", "LAW_1", false)).toMatchObject({ ok: false, erreur: "DEJA_VOTE" });
  });

  test("OUI strictement supérieur à 50 % : loi ACTIVE", () => {
    const etat = etatDeBase();
    loiVivante(etat, "solon", TAXE);
    cloturerPrimaires(etat);
    voter(etat, "solon", "LAW_1", true);
    voter(etat, "tyrell", "LAW_1", true);
    voter(etat, "rebelle", "LAW_1", false);
    const depouillement = depouillerReferendum(etat, "LAW_1");
    expect(depouillement.ok).toBe(true);
    expect(etat.lois["LAW_1"]?.statut).toBe("ACTIVE");
  });

  test("OUI <= 50 % : MAJORITE_ABSENTE", () => {
    const etat = etatDeBase();
    loiVivante(etat, "solon", TAXE);
    cloturerPrimaires(etat);
    voter(etat, "solon", "LAW_1", true);
    voter(etat, "tyrell", "LAW_1", false);
    voter(etat, "rebelle", "LAW_1", false);
    depouillerReferendum(etat, "LAW_1");
    expect(etat.lois["LAW_1"]?.statut).toBe("REJETEE");
    expect(etat.lois["LAW_1"]?.raisonRejet).toBe("MAJORITE_ABSENTE");
  });

  test("veto Physique : loi créant des PA rejetée, auteur discrédité", () => {
    const etat = etatDeBase();
    loiVivante(etat, "solon", "QUAND ON_ACTION_SUCCESS SI ACTOR.CS > 50 → ALORS MODIFY_PA(ACTOR, +1)", "Pompe à PA");
    cloturerPrimaires(etat);
    voter(etat, "solon", "LAW_1", true);
    voter(etat, "tyrell", "LAW_1", true);
    depouillerReferendum(etat, "LAW_1");
    expect(etat.lois["LAW_1"]?.statut).toBe("REJETEE");
    expect(etat.lois["LAW_1"]?.raisonRejet ?? "").toContain("VETO_PHYSIQUE");
    expect(etat.citoyens["solon"].statuts.has("CREDIBILITE_PERDUE")).toBe(true);
  });

  test("loi de transfert de PA : conservation respectée → ACTIVE", () => {
    const etat = etatDeBase();
    loiVivante(etat, "solon", "QUAND ON_ACTION_SUCCESS SI ACTOR.CS > 0 → ALORS MODIFY_PA(ACTOR, -1) ET MODIFY_PA(TARGET, +1)", "Redistribution");
    cloturerPrimaires(etat);
    voter(etat, "solon", "LAW_1", true);
    voter(etat, "tyrell", "LAW_1", true);
    depouillerReferendum(etat, "LAW_1");
    expect(etat.lois["LAW_1"]?.statut).toBe("ACTIVE");
  });

  test("hook ARCHITECTE : validation sémantique optionnelle", () => {
    const etat = etatDeBase();
    loiVivante(etat, "solon", TAXE);
    cloturerPrimaires(etat);
    voter(etat, "solon", "LAW_1", true);
    voter(etat, "tyrell", "LAW_1", true);
    depouillerReferendum(etat, "LAW_1", () => false);
    expect(etat.lois["LAW_1"]?.raisonRejet).toBe("VETO_ARCHITECTE");
  });

  test("dépouillement sans vote → AUCUN_VOTE", () => {
    const etat = etatDeBase();
    loiVivante(etat, "solon", TAXE);
    cloturerPrimaires(etat);
    expect(depouillerReferendum(etat, "LAW_1")).toMatchObject({ ok: false, erreur: "AUCUN_VOTE" });
  });
});
