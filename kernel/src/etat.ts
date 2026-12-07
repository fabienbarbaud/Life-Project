// LIFE PROJECT — KERNEL
// Manipulation de l'état partagé par les couches grammaire/législation/moteur.

import type { Citoyen, EtatMonde } from "./types";

/** Trace déterministe : chaque mutation notable du Secteur finit dans le journal. */
export function journaliser(etat: EtatMonde, type: string, detail: string): void {
  etat.journal.push({
    cycle: etat.monde.cycle,
    phase: etat.monde.phase,
    type,
    detail,
  });
}

export function citoyensVivants(etat: EtatMonde): Citoyen[] {
  return Object.values(etat.citoyens).filter((citoyen) => citoyen.vivant);
}
