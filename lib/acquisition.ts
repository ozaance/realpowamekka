/**
 * Page d'acquisition /creation-site-internet : interrupteurs, contenu et champs du formulaire.
 *
 * Tout est FERMÉ par défaut en production :
 * - `CREATION_SITE_OPEN` et `DATE_PUBLICATION` (lib/publication.ts) : sans les deux, la page répond 404 en production (elle
 *   reste visible en local et sur les Previews). Les pages légales s'ouvrent aux particuliers en même temps qu'elle.
 * - `META_PIXEL_ENABLED` et `META_PIXEL_ID` : sans les deux, ni bandeau ni pixel n'existent sur la page.
 *
 * La page est statique : ces valeurs sont lues à la construction, un changement suppose donc un redéploiement.
 */
import { GRID_2026, HOSTING, formatEuros, toTTC } from './pricing';

export { creationSiteOpen } from './publication';

/** Identifiant du pixel Meta, ou null (cas par défaut). Un identifiant mal formé est ignoré. */
export function metaPixelId(): string | null {
  const id = process.env.META_PIXEL_ID ?? '';
  return process.env.META_PIXEL_ENABLED === '1' && /^\d{10,20}$/.test(id) ? id : null;
}

function prix(id: 'landing-page' | 'site-vitrine') {
  const offer = GRID_2026.find((o) => o.id === id)!;
  return { ttc: `${formatEuros(toTTC(offer.priceHT))} TTC`, ht: `${formatEuros(offer.priceHT)} HT` };
}

/** Prix tirés de la grille 2026 (lib/pricing.ts), jamais recopiés ici. */
export const PRIX = {
  unePage: prix('landing-page'),
  vitrine: prix('site-vitrine'),
};

/** Hébergement inclus, puis abonnements facultatifs. */
export const MOIS_INCLUS = HOSTING.includedMonths;
export const RAPPEL_JOURS = HOSTING.reminderDays;
export const ABONNEMENTS = HOSTING.plans.map((p) => ({
  id: p.id,
  nom: p.name,
  ttc: `${formatEuros(toTTC(p.monthlyHT))} TTC`,
  ht: `${formatEuros(p.monthlyHT)} HT`,
  inclus: p.includes.map((t) => t.replaceAll("'", '’')),
}));

/** Périmètre du site d'une page : mêmes engagements que la fiche Landing page de lib/offers.ts et que les CGV. */
export const INCLUS = [
  'Un site d’une page, mis en page à partir de vos textes et de vos images',
  'Un design adapté à votre projet',
  'Un formulaire de contact ou un lien WhatsApp',
  'L’affichage sur mobile, tablette et ordinateur',
  'La mise en ligne',
  `${MOIS_INCLUS} mois d’hébergement`,
  'Deux séries de révisions',
];

export const NON_INCLUS = [
  'Le nom de domaine : il est enregistré à votre nom et reste à votre charge',
  'La rédaction des textes, la création du logo et les photos',
  'Les licences et les services tiers payants',
  'La boutique, le paiement en ligne, la réservation et l’espace client',
];

export type Creation = {
  nom: string;
  /**
   * `concept` : maquette de démonstration. `en-ligne` : site conçu par POWAMEKKA et publié sur son propre domaine.
   * Ne jamais écrire « client » sans la confirmation et l'accord écrit de la personne concernée (article « Confidentialité et références » des CGV).
   */
  statut: 'concept' | 'en-ligne';
  activite: string;
  /** Ce que la création montre au-delà du site d'une page. */
  surDevis: string;
  slug: 'maison-burger' | 'maison-bijou' | 'maison-tresses';
};

export const CREATIONS: Creation[] = [
  { nom: 'Maison Bijou', statut: 'en-ligne', activite: 'Bijouterie', surDevis: 'Boutique en ligne', slug: 'maison-bijou' },
  { nom: 'Maison Burger', statut: 'concept', activite: 'Restaurant', surDevis: 'Commande en ligne', slug: 'maison-burger' },
  { nom: 'Maison Tresses', statut: 'concept', activite: 'Salon de coiffure', surDevis: 'Prise de rendez-vous', slug: 'maison-tresses' },
];

export const STATUTS: Record<Creation['statut'], string> = {
  concept: 'Concept de démonstration',
  'en-ligne': 'Site en ligne, nom modifié',
};
