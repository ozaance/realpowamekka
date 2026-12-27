/**
 * Verrous de l'ouverture aux particuliers, en deux niveaux.
 *
 * 1. Demandes de devis (page de campagne, CGV professionnelles 1.1, mentions légales, confidentialité, prix de départ) :
 *    en production, il faut À LA FOIS `CREATION_SITE_OPEN=1` et une `DATE_PUBLICATION`, fixée avec l'accord du
 *    responsable. Tout change ensemble, jamais une partie seule. La campagne ne recueille que des demandes de devis
 *    gratuites et sans engagement.
 * 2. Contrats avec des particuliers : `CONTRATS_PARTICULIERS` reste à `null` tant que l'adhésion à un médiateur n'est
 *    pas effective et que les CGV particuliers ne sont pas validées. D'ici là : aucun contrat ni encaissement avec un
 *    particulier. Ne jamais y mettre un médiateur auquel POWAMEKKA n'a pas adhéré.
 *
 * Hors production (local, Previews), les projets de textes sont visibles, avec la mention « Projet, non publié ».
 */
import type { LegalDocument } from './legal';

/** Date d'entrée en vigueur des nouveaux textes, par exemple « 15 janvier 2027 ». */
export const DATE_PUBLICATION: string | null = null as string | null;

export type ContratsParticuliers = {
  mediateur: { nom: string; adresse: string; site: string };
  /** CGV particuliers validées, servies sur /cgv-particuliers. */
  cgv: LegalDocument;
};
export const CONTRATS_PARTICULIERS: ContratsParticuliers | null = null as ContratsParticuliers | null;

export function creationSiteOpen(): boolean {
  return process.env.VERCEL_ENV !== 'production' || (process.env.CREATION_SITE_OPEN === '1' && DATE_PUBLICATION !== null);
}
