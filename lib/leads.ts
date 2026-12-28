/** Champs du formulaire court, partagés par le navigateur et le serveur (/api/contact). Aucun secret ici. */

export const PROFILS = { particulier: 'Particulier', professionnel: 'Professionnel' } as const;
export type Profil = keyof typeof PROFILS;

export const PROJETS = {
  'une-page': 'Un site d’une page',
  vitrine: 'Un site de plusieurs pages',
  refonte: 'La refonte d’un site existant',
  boutique: 'Une boutique en ligne',
  reservation: 'Un système de réservation',
  'sur-mesure': 'Un développement web sur mesure',
  conseil: 'Je ne sais pas encore',
} as const;
export type Projet = keyof typeof PROJETS;

/** Case facultative, jamais précochée. Ce texte est recopié dans l'e-mail reçu : il sert de preuve de la demande. */
export const RAPPEL_TEXTE = 'Je demande à être rappelé par téléphone au sujet de mon projet (facultatif)';

/** Seuls ces paramètres sont lus. `fbclid`, qui identifie une personne, est volontairement ignoré. */
export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;
export type Utm = Partial<Record<(typeof UTM_KEYS)[number], string>>;

const UTM_MAX = 100;

const clean = (v: unknown) =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, UTM_MAX) : '';

/** Garde les seuls UTM connus, nettoyés et tronqués. */
export function pickUtm(raw: unknown): Utm {
  if (!raw || typeof raw !== 'object') return {};
  const r = raw as Record<string, unknown>;
  const out: Utm = {};
  for (const key of UTM_KEYS) {
    const value = Object.hasOwn(r, key) ? clean(r[key]) : '';
    if (value) out[key] = value;
  }
  return out;
}

/**
 * UTM de l'adresse courante, lus au moment de l'envoi. Rien n'est enregistré dans le navigateur : un stockage à des
 * fins de mesure publicitaire demanderait un consentement.
 */
export function utmFromSearch(search: string): Utm {
  return pickUtm(Object.fromEntries(new URLSearchParams(search)));
}
