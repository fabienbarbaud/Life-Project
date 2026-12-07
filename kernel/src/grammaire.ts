// LIFE PROJECT — KERNEL
// La Grammaire de l'Invention (V1.6) :
//   QUAND [Événement] + SI [Condition] → ALORS [Effet]
// Parse le texte d'une loi en règle structurée, évalue ses conditions et applique ses effets.

import { INVENTAIRE_MAX } from "./constantes";
import { journaliser } from "./etat";
import type {
  ChampCondition,
  Citoyen,
  Condition,
  ContexteEvenement,
  CibleEffet,
  Effet,
  EtatMonde,
  Evenement,
  Monde,
  Operateur,
  RegleLoi,
} from "./types";

export const EVENEMENTS: readonly Evenement[] = [
  "ON_ACTION_SUCCESS",
  "ON_ACTION_FAIL",
  "ON_CYCLE_START",
  "ON_FLUX_CHANGE",
  "ON_PLAYER_DEATH",
  "ON_TIME_THRESHOLD",
];

const EVENEMENTS_SET = new Set<string>(EVENEMENTS);

const CHAMPS: readonly ChampCondition[] = [
  "ACTOR.CS",
  "ACTOR.PA",
  "ACTOR.FLUX",
  "ACTOR.ALIGNMENT",
  "TARGET.CS",
  "TARGET.PA",
  "TARGET.FLUX",
  "TARGET.TYPE",
  "ACTION.INTENSITY",
  "WORLD.FLUX",
];

const CHAMPS_SET = new Set<string>(CHAMPS);

const OPERATEURS = ["<=", ">=", "==", "!=", "<", ">"] as const;

const GENRES_EFFETS = [
  "MODIFY_CS",
  "MODIFY_PA",
  "MODIFY_FLUX",
  "SET_STATUS",
  "ADD_ITEM",
  "SEND_MESSAGE",
] as const;

export class ErreurGrammaire extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ErreurGrammaire";
  }
}

export interface ContexteEvaluation {
  monde: Monde;
  acteur?: Citoyen;
  cible?: Citoyen;
  action?: ContexteEvenement["action"];
  seuil?: ContexteEvenement["seuil"];
}

/** Parse « QUAND X + SI ... → ALORS ... ». Accepte aussi la flèche ASCII « -> ». */
export function parserLoi(texte: string): RegleLoi {
  const normalise = texte.trim().replace(/->/g, "→");
  const corps = normalise.match(/^QUAND\s+([A-Z_]+)\s*(?:(?:\+\s*)?SI\s+(.+?))?\s*→\s*ALORS\s+(.+)$/s);
  if (!corps) {
    throw new ErreurGrammaire(
      `Format attendu : QUAND [Événement] + SI [Condition] → ALORS [Effet]. Reçu : « ${texte.trim()} »`,
    );
  }
  const evenementBrut = corps[1] ?? "";
  const conditionsBrut = corps[2];
  const effetsBrut = corps[3] ?? "";
  if (!EVENEMENTS_SET.has(evenementBrut)) {
    throw new ErreurGrammaire(
      `Événement inconnu : « ${evenementBrut} ». Déclencheurs valides : ${EVENEMENTS.join(", ")}.`,
    );
  }

  const conditions: Condition[] = [];
  if (conditionsBrut !== undefined && conditionsBrut.trim() !== "") {
    for (const morceau of decouperSurMots(conditionsBrut, "ET")) {
      conditions.push(parserCondition(morceau.trim()));
    }
  }

  const effets: Effet[] = [];
  for (const morceau of decouperSurMots(effetsBrut, "ET")) {
    effets.push(parserEffet(morceau.trim()));
  }

  return { quand: evenementBrut as Evenement, conditions, effets };
}

function parserCondition(brut: string): Condition {
  const trouve = brut.match(/^([A-Z]+\.[A-Z]+)\s*(<=|>=|==|!=|<|>)\s*(.+)$/);
  if (!trouve) {
    throw new ErreurGrammaire(
      `Condition invalide : « ${brut} ». Attendu : CHAMP opérateur valeur (ex. WORLD.FLUX < 1000).`,
    );
  }
  const champBrut = trouve[1] ?? "";
  const opBrut = trouve[2] ?? "";
  const valeurBrut = trouve[3] ?? "";
  if (!CHAMPS_SET.has(champBrut)) {
    throw new ErreurGrammaire(
      `Champ inconnu : « ${champBrut} ». Champs valides : ${CHAMPS.join(", ")}.`,
    );
  }
  return {
    champ: champBrut as ChampCondition,
    op: opBrut as Operateur,
    valeur: parserValeur(valeurBrut.trim()),
  };
}

function parserValeur(brut: string): number | string {
  const chaine = brut.match(/^"(.*)"$/s);
  if (chaine) return chaine[1];
  if (/^-?\d+(\.\d+)?$/.test(brut)) return Number(brut);
  return brut;
}

function parserEffet(brut: string): Effet {
  const trouve = brut.match(/^([A-Z_]+)\s*\((.*)\)$/s);
  if (!trouve) {
    throw new ErreurGrammaire(
      `Effet invalide : « ${brut} ». Attendu : EFFET(cible?, arguments...) — genres valides : ${GENRES_EFFETS.join(", ")}.`,
    );
  }
  const genreBrut = trouve[1] ?? "";
  const argumentsBrut = trouve[2] ?? "";
  const args = decouperSurVirgules(argumentsBrut)
    .map((arg) => arg.trim())
    .filter((arg) => arg !== "");

  switch (genreBrut) {
    case "MODIFY_CS":
    case "MODIFY_PA": {
      const { cible, reste } = extraireCible(args, "ACTOR");
      const delta = parserDelta(reste[0], genreBrut);
      return { genre: genreBrut, cible: cible as "ACTOR" | "TARGET", delta };
    }
    case "MODIFY_FLUX": {
      const { cible, reste } = extraireCible(args, "MONDE");
      const delta = parserDelta(reste[0], genreBrut);
      return { genre: "MODIFY_FLUX", cible: cible as CibleEffet, delta };
    }
    case "SET_STATUS": {
      const { cible, reste } = extraireCible(args, "ACTOR");
      const statut = parserValeur(reste[0] ?? "");
      if (typeof statut !== "string" || statut === "") {
        throw new ErreurGrammaire(`SET_STATUS exige un statut (chaîne) : « ${brut} ».`);
      }
      return { genre: "SET_STATUS", cible: cible as "ACTOR" | "TARGET", statut };
    }
    case "ADD_ITEM": {
      const { cible, reste } = extraireCible(args, "ACTOR");
      const objetType = reste[0];
      if (!objetType || !/^[A-Z0-9_]+$/.test(objetType)) {
        throw new ErreurGrammaire(`ADD_ITEM exige un type d'objet (mot simple, ex. RATION) : « ${brut} ».`);
      }
      const nom = reste[1] !== undefined ? parserValeur(reste[1]) : objetType;
      if (typeof nom !== "string") {
        throw new ErreurGrammaire(`Le nom d'objet de ADD_ITEM doit être une chaîne : « ${brut} ».`);
      }
      return { genre: "ADD_ITEM", cible: cible as "ACTOR" | "TARGET", objetType, objetNom: nom };
    }
    case "SEND_MESSAGE": {
      const { cible, reste } = extraireCible(args, "ACTOR");
      const message = reste[0] !== undefined ? parserValeur(reste[0]) : "";
      if (typeof message !== "string" || message === "") {
        throw new ErreurGrammaire(`SEND_MESSAGE exige un message (chaîne citée) : « ${brut} ».`);
      }
      return { genre: "SEND_MESSAGE", cible: cible as "ACTOR" | "TARGET", message };
    }
    default:
      throw new ErreurGrammaire(
        `Effet inconnu : « ${genreBrut} ». Genres valides : ${GENRES_EFFETS.join(", ")}.`,
      );
  }
}

/** Le premier argument peut être la cible (ACTOR/TARGET/MONDE) ; sinon défaut fourni. */
function extraireCible(
  args: string[],
  defaut: CibleEffet,
): { cible: CibleEffet; reste: string[] } {
  if (args.length === 0) return { cible: defaut, reste: [] };
  if (args[0] === "ACTOR" || args[0] === "TARGET" || args[0] === "MONDE") {
    return { cible: args[0], reste: args.slice(1) };
  }
  return { cible: defaut, reste: args };
}

function parserDelta(brut: string | undefined, genre: string): number {
  if (brut === undefined || !/^[+-]\d+(\.\d+)?$/.test(brut)) {
    throw new ErreurGrammaire(
      `${genre} exige un delta signé explicite (ex. +10, -15) : « ${brut ?? ""} ».`,
    );
  }
  return Number(brut);
}

/** Découpe sur un mot-clé (ex. ET) hors chaînes et hors parenthèses. */
function decouperSurMots(texte: string, motCle: string): string[] {
  return decouper(texte, (texteComplet, position) => {
    const precede = position === 0 || /\s/.test(texteComplet[position - 1] ?? "");
    const suit = texteComplet.slice(position).match(new RegExp(`^${motCle}(?=\\s|$)`));
    return precede && suit ? motCle.length : 0;
  });
}

function decouperSurVirgules(texte: string): string[] {
  return decouper(texte, (_complet, position) => (texte[position] === "," ? 1 : 0));
}

function decouper(texte: string, delimiteur: (complet: string, position: number) => number): string[] {
  const morceaux: string[] = [];
  let debut = 0;
  let i = 0;
  let dansChaine = false;
  let profondeur = 0;
  while (i < texte.length) {
    const caractere = texte[i];
    if (dansChaine) {
      if (caractere === "\\") i++;
      else if (caractere === '"') dansChaine = false;
      i++;
      continue;
    }
    if (caractere === '"') {
      dansChaine = true;
      i++;
      continue;
    }
    if (caractere === "(" || caractere === "[") profondeur++;
    if (caractere === ")" || caractere === "]") profondeur = Math.max(0, profondeur - 1);
    if (profondeur === 0) {
      const longueur = delimiteur(texte, i);
      if (longueur > 0) {
        morceaux.push(texte.slice(debut, i));
        i += longueur;
        debut = i;
        continue;
      }
    }
    i++;
  }
  morceaux.push(texte.slice(debut));
  return morceaux;
}

export function valeurChamp(champ: ChampCondition, ctx: ContexteEvaluation): number | string | undefined {
  switch (champ) {
    case "ACTOR.CS":
      return ctx.acteur?.cs;
    case "ACTOR.PA":
      return ctx.acteur?.pa;
    case "ACTOR.FLUX":
      return ctx.acteur?.flux;
    case "ACTOR.ALIGNMENT":
      return ctx.acteur?.alignement;
    case "TARGET.CS":
      return ctx.cible?.cs;
    case "TARGET.PA":
      return ctx.cible?.pa;
    case "TARGET.FLUX":
      return ctx.cible?.flux;
    case "TARGET.TYPE":
      return ctx.cible ? "PLAYER" : "NONE";
    case "ACTION.INTENSITY":
      return ctx.action?.intensite;
    case "WORLD.FLUX":
      return ctx.monde.fluxGlobal;
  }
}

function comparer(valeur: number | string | undefined, op: Operateur, attendu: number | string): boolean {
  if (valeur === undefined) return false;
  if (typeof valeur === "number" && typeof attendu === "number") {
    switch (op) {
      case "<":
        return valeur < attendu;
      case "<=":
        return valeur <= attendu;
      case ">":
        return valeur > attendu;
      case ">=":
        return valeur >= attendu;
      case "==":
        return valeur === attendu;
      case "!=":
        return valeur !== attendu;
    }
  }
  if (op === "==") return String(valeur) === String(attendu);
  if (op === "!=") return String(valeur) !== String(attendu);
  return false;
}

export function conditionsRemplies(regle: RegleLoi, ctx: ContexteEvaluation): boolean {
  return regle.conditions.every((condition) =>
    comparer(valeurChamp(condition.champ, ctx), condition.op, condition.valeur),
  );
}

function resoudreCible(cible: CibleEffet, ctx: ContexteEvaluation): Citoyen | undefined {
  if (cible === "ACTOR") return ctx.acteur;
  if (cible === "TARGET") return ctx.cible;
  return undefined;
}

function etendue(delta: number): string {
  return `${delta >= 0 ? "+" : ""}${delta}`;
}

/** Applique les effets de la règle. Retourne true si le Flux global a changé (déclenche ON_FLUX_CHANGE). */
export function appliquerEffets(etat: EtatMonde, regle: RegleLoi, ctx: ContexteEvaluation, source: string): boolean {
  let fluxGlobalTouche = false;
  for (const effet of regle.effets) {
    switch (effet.genre) {
      case "MODIFY_CS": {
        const citoyen = resoudreCible(effet.cible, ctx);
        if (!citoyen) {
          journaliser(etat, "EFFET_IGNORE", `${source} : MODIFY_CS sans ${effet.cible} dans le contexte.`);
          break;
        }
        citoyen.cs = Math.max(0, citoyen.cs + effet.delta);
        journaliser(
          etat,
          "EFFET_LOI",
          `${source} : MODIFY_CS(${effet.cible}, ${etendue(effet.delta)}) → ${citoyen.id} cs=${citoyen.cs}`,
        );
        break;
      }
      case "MODIFY_PA": {
        const citoyen = resoudreCible(effet.cible, ctx);
        if (!citoyen) {
          journaliser(etat, "EFFET_IGNORE", `${source} : MODIFY_PA sans ${effet.cible} dans le contexte.`);
          break;
        }
        citoyen.pa = Math.max(0, citoyen.pa + effet.delta);
        journaliser(
          etat,
          "EFFET_LOI",
          `${source} : MODIFY_PA(${effet.cible}, ${etendue(effet.delta)}) → ${citoyen.id} pa=${citoyen.pa}`,
        );
        break;
      }
      case "MODIFY_FLUX": {
        const citoyen = resoudreCible(effet.cible, ctx);
        if (effet.cible === "MONDE") {
          etat.monde.fluxGlobal += effet.delta;
          fluxGlobalTouche = true;
          journaliser(
            etat,
            "EFFET_LOI",
            `${source} : MODIFY_FLUX(MONDE, ${etendue(effet.delta)}) → Secteur flux=${etat.monde.fluxGlobal}`,
          );
        } else if (citoyen) {
          citoyen.flux = Math.max(0, citoyen.flux + effet.delta);
          journaliser(
            etat,
            "EFFET_LOI",
            `${source} : MODIFY_FLUX(${effet.cible}, ${etendue(effet.delta)}) → ${citoyen.id} flux=${citoyen.flux}`,
          );
        } else {
          journaliser(etat, "EFFET_IGNORE", `${source} : MODIFY_FLUX sans ${effet.cible} dans le contexte.`);
        }
        break;
      }
      case "SET_STATUS": {
        const citoyen = resoudreCible(effet.cible, ctx);
        if (!citoyen) {
          journaliser(etat, "EFFET_IGNORE", `${source} : SET_STATUS sans ${effet.cible} dans le contexte.`);
          break;
        }
        citoyen.statuts.add(effet.statut);
        journaliser(etat, "EFFET_LOI", `${source} : SET_STATUS(${effet.cible}, ${effet.statut}) → ${citoyen.id}`);
        break;
      }
      case "ADD_ITEM": {
        const citoyen = resoudreCible(effet.cible, ctx);
        if (!citoyen) {
          journaliser(etat, "EFFET_IGNORE", `${source} : ADD_ITEM sans ${effet.cible} dans le contexte.`);
          break;
        }
        if (citoyen.inventaire.length >= INVENTAIRE_MAX) {
          journaliser(
            etat,
            "EFFET_IGNORE",
            `${source} : ADD_ITEM ${effet.objetType} perdu — inventaire plein de ${citoyen.id} (${INVENTAIRE_MAX} emplacements).`,
          );
          break;
        }
        const rang = citoyen.inventaire.filter((objet) => objet.type === effet.objetType).length + 1;
        const objet = { id: `${source}_${effet.objetType}_${rang}`, type: effet.objetType, nom: effet.objetNom };
        citoyen.inventaire.push(objet);
        journaliser(etat, "EFFET_LOI", `${source} : ADD_ITEM(${effet.cible}, ${effet.objetType}) → ${citoyen.id}`);
        break;
      }
      case "SEND_MESSAGE": {
        const citoyen = resoudreCible(effet.cible, ctx);
        if (!citoyen) {
          journaliser(etat, "EFFET_IGNORE", `${source} : SEND_MESSAGE sans ${effet.cible} dans le contexte.`);
          break;
        }
        (etat.messagerie[citoyen.id] ??= []).push(effet.message);
        journaliser(etat, "MESSAGE", `${source} : SEND_MESSAGE(${effet.cible}) → ${citoyen.id}`);
        break;
      }
    }
  }
  return fluxGlobalTouche;
}
