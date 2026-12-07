import { describe, expect, test } from "bun:test";
import {
  ErreurGrammaire,
  appliquerEffets,
  conditionsRemplies,
  parserLoi,
  valeurChamp,
  type ContexteEvaluation,
} from "../src/grammaire";
import { ajouterCitoyen, creerEtat } from "../src/moteur";

const TEXTE_COMPLET =
  "QUAND ON_CYCLE_START + SI WORLD.FLUX < 1000 ET ACTOR.CS > 10 → ALORS MODIFY_CS(ACTOR, -10) ET MODIFY_FLUX(MONDE, +50) ET SEND_MESSAGE(TARGET, \"Bonjour, A ET B, 1, 2\")";

describe("parserLoi", () => {
  test("parse la forme canonique complète", () => {
    const regle = parserLoi(TEXTE_COMPLET);
    expect(regle.quand).toBe("ON_CYCLE_START");
    expect(regle.conditions).toEqual([
      { champ: "WORLD.FLUX", op: "<", valeur: 1000 },
      { champ: "ACTOR.CS", op: ">", valeur: 10 },
    ]);
    expect(regle.effets).toHaveLength(3);
    expect(regle.effets[0]).toEqual({ genre: "MODIFY_CS", cible: "ACTOR", delta: -10 });
    expect(regle.effets[1]).toEqual({ genre: "MODIFY_FLUX", cible: "MONDE", delta: 50 });
  });

  test("préserve virgules et ET à l'intérieur des chaînes", () => {
    const regle = parserLoi(TEXTE_COMPLET);
    const message = regle.effets.find((effet) => effet.genre === "SEND_MESSAGE");
    expect(message && message.genre === "SEND_MESSAGE" ? message.message : null).toBe(
      "Bonjour, A ET B, 1, 2",
    );
  });

  test("accepte la flèche ASCII et les conditions sans « + »", () => {
    const regle = parserLoi("QUAND ON_PLAYER_DEATH SI ACTOR.CS == 0 -> ALORS SET_STATUS(TARGET, MORT)");
    expect(regle.quand).toBe("ON_PLAYER_DEATH");
    expect(regle.conditions).toEqual([{ champ: "ACTOR.CS", op: "==", valeur: 0 }]);
  });

  test("parse une loi sans condition", () => {
    const regle = parserLoi("QUAND ON_ACTION_FAIL → ALORS SEND_MESSAGE(ACTOR, \"Le Secteur refuse.\")");
    expect(regle.conditions).toEqual([]);
    expect(regle.effets).toHaveLength(1);
  });

  test("rejette un événement inconnu", () => {
    expect(() => parserLoi("QUAND ON_PAS_DE_TRIGGER → ALORS MODIFY_CS(ACTOR, +1)")).toThrow(
      ErreurGrammaire,
    );
  });

  test("rejette un effet inconnu", () => {
    expect(() => parserLoi("QUAND ON_CYCLE_START → ALORS DESTROY_WORLD()")).toThrow(ErreurGrammaire);
  });

  test("exige un delta signé", () => {
    expect(() => parserLoi("QUAND ON_CYCLE_START → ALORS MODIFY_CS(10)")).toThrow(ErreurGrammaire);
  });

  test("rejette un champ inconnu", () => {
    expect(() => parserLoi("QUAND ON_CYCLE_START SI ACTOR.NIVEAU > 5 → ALORS MODIFY_CS(ACTOR, +1)")).toThrow(
      ErreurGrammaire,
    );
  });
});

describe("évaluation des conditions", () => {
  const monde = { cycle: 1, phase: "JOUR" as const, fluxGlobal: 500 };

  test("champs numériques du contexte", () => {
    const ctx: ContexteEvaluation = {
      monde,
      acteur: { cs: 150, pa: 2, flux: 0 } as never,
    };
    expect(valeurChamp("ACTOR.CS", ctx)).toBe(150);
    expect(valeurChamp("WORLD.FLUX", ctx)).toBe(500);
    expect(valeurChamp("TARGET.TYPE", { monde })).toBe("NONE");
    expect(valeurChamp("TARGET.TYPE", { monde, cible: { id: "x" } as never })).toBe("PLAYER");
  });

  test("condition remplie / non remplie", () => {
    const regle = parserLoi("QUAND ON_CYCLE_START SI ACTOR.CS > 100 ET WORLD.FLUX < 1000 → ALORS MODIFY_CS(ACTOR, -10)");
    expect(conditionsRemplies(regle, { monde, acteur: { cs: 150 } as never })).toBe(true);
    expect(conditionsRemplies(regle, { monde, acteur: { cs: 50 } as never })).toBe(false);
    expect(conditionsRemplies(regle, { monde, acteur: { cs: 150 } as never, })).toBe(true);
  });

  test("champ ACTOR sans acteur → condition non remplie", () => {
    const regle = parserLoi("QUAND ON_CYCLE_START SI ACTOR.CS > 0 → ALORS MODIFY_CS(ACTOR, -10)");
    expect(conditionsRemplies(regle, { monde })).toBe(false);
  });

  test("comparaison d'alignement (chaîne)", () => {
    const regle = parserLoi("QUAND ON_CYCLE_START SI ACTOR.ALIGNMENT == OUVRIER → ALORS MODIFY_CS(ACTOR, +5)");
    expect(conditionsRemplies(regle, { monde, acteur: { alignement: "OUVRIER" } as never })).toBe(true);
    expect(conditionsRemplies(regle, { monde, acteur: { alignement: "TECHNOCRATE" } as never })).toBe(false);
  });

  test("ACTION.INTENSITY", () => {
    const regle = parserLoi("QUAND ON_ACTION_SUCCESS SI ACTION.INTENSITY >= 3 → ALORS MODIFY_CS(ACTOR, +5)");
    expect(conditionsRemplies(regle, { monde, action: { id: "ATTAQUER", intensite: 3, succes: true } })).toBe(true);
    expect(conditionsRemplies(regle, { monde, action: { id: "ATTAQUER", intensite: 1, succes: true } })).toBe(false);
  });
});

describe("application des effets", () => {
  test("MODIFY_CS / SET_STATUS / ADD_ITEM / SEND_MESSAGE / MODIFY_FLUX", () => {
    const etat = creerEtat(100);
    ajouterCitoyen(etat, "A", "Alta");
    ajouterCitoyen(etat, "B", "Bart");
    const a = etat.citoyens["A"];
    const b = etat.citoyens["B"];
    a.cs = 50;

    const regle = parserLoi(
      "QUAND ON_ACTION_SUCCESS SI ACTOR.CS > 0 → ALORS MODIFY_CS(ACTOR, -10) ET SET_STATUS(TARGET, GELE) ET ADD_ITEM(TARGET, RATION, \"Ration standard\") ET SEND_MESSAGE(ACTOR, \"Salut\") ET MODIFY_FLUX(MONDE, +5)",
    );
    const fluxTouche = appliquerEffets(etat, regle, { monde: etat.monde, acteur: a, cible: b }, "LAW_1");

    expect(fluxTouche).toBe(true);
    expect(a.cs).toBe(40);
    expect(b.statuts.has("GELE")).toBe(true);
    expect(b.inventaire[0]).toMatchObject({ type: "RATION", nom: "Ration standard" });
    expect(etat.messagerie["A"]).toEqual(["Salut"]);
    expect(etat.monde.fluxGlobal).toBe(105);
  });

  test("CS et PA ne descendent jamais sous zéro", () => {
    const etat = creerEtat(100);
    ajouterCitoyen(etat, "A", "Alta");
    const a = etat.citoyens["A"];
    a.cs = 5;
    appliquerEffets(
      etat,
      parserLoi("QUAND ON_ACTION_SUCCESS → ALORS MODIFY_CS(ACTOR, -100) ET MODIFY_PA(ACTOR, -3)"),
      { monde: etat.monde, acteur: a },
      "LAW_1",
    );
    expect(a.cs).toBe(0);
    expect(a.pa).toBe(0);
  });

  test("effet sans cible présente → journalisé et ignoré", () => {
    const etat = creerEtat(100);
    ajouterCitoyen(etat, "A", "Alta");
    const a = etat.citoyens["A"];
    a.cs = 50;
    appliquerEffets(
      etat,
      parserLoi("QUAND ON_ACTION_SUCCESS → ALORS MODIFY_CS(TARGET, -10)"),
      { monde: etat.monde, acteur: a },
      "LAW_1",
    );
    expect(a.cs).toBe(50);
    expect(etat.journal.some((entree) => entree.type === "EFFET_IGNORE")).toBe(true);
  });

  test("ADD_ITEM sur inventaire plein → objet perdu et journalisé", () => {
    const etat = creerEtat(100);
    ajouterCitoyen(etat, "A", "Alta");
    const a = etat.citoyens["A"];
    for (let i = 0; i < 5; i++) {
      a.inventaire.push({ id: `OBJ_${i}`, type: "CACAHUETES", nom: `Paquet ${i}` });
    }
    appliquerEffets(
      etat,
      parserLoi("QUAND ON_ACTION_SUCCESS → ALORS ADD_ITEM(ACTOR, RATION, \"Dernière ration\")"),
      { monde: etat.monde, acteur: a },
      "LAW_1",
    );
    expect(a.inventaire).toHaveLength(5);
    expect(a.inventaire.every((objet) => objet.type === "CACAHUETES")).toBe(true);
    expect(etat.journal.some((entree) => entree.detail.includes("inventaire plein"))).toBe(true);
  });
});
