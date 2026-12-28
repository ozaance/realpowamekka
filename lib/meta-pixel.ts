/**
 * Pixel Meta, côté navigateur. Rien n'est chargé ni envoyé avant un accord explicite : `loadPixel` n'est appelée que
 * par le bandeau de consentement, et `trackMeta` ne fait rien tant que le pixel n'est pas chargé.
 */
type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  loaded: boolean;
  version: string;
  push: Fbq;
  disablePushState?: boolean;
};
declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

const KEY = 'pw-consent-meta';
/** Durée de conservation du choix, accord comme refus : 6 mois. */
const MAX_AGE = 182 * 24 * 60 * 60 * 1000;

export type Choice = 'accepted' | 'refused';

export function readChoice(): Choice | null {
  try {
    const { choice, at } = JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? {};
    const age = Date.now() - at;
    return (choice === 'accepted' || choice === 'refused') && age >= 0 && age < MAX_AGE ? choice : null;
  } catch {
    return null;
  }
}

export function saveChoice(choice: Choice) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ choice, at: Date.now() }));
  } catch {
    /* Stockage bloqué : le choix vaut pour cette page seulement. */
  }
}

export function loadPixel(id: string) {
  if (window.fbq) return;
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as Fbq;
  fbq.queue = [];
  fbq.loaded = true;
  fbq.version = '2.0';
  fbq.push = fbq;
  // Pas de suivi des autres pages du site lors d'une navigation interne.
  fbq.disablePushState = true;
  window.fbq = window._fbq = fbq;

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://connect.facebook.net/fr_FR/fbevents.js';
  document.head.appendChild(script);

  // Pas de collecte automatique (boutons, champs) : seuls les événements ci-dessous partent, sans donnée personnelle.
  fbq('set', 'autoConfig', false, id);
  fbq('init', id);
  fbq('track', 'PageView');
}

/** Retrait de l'accord : cookies du pixel effacés, puis page rechargée pour décharger le script. */
export function revokePixel() {
  if (!window.fbq) return;
  window.fbq('consent', 'revoke');
  const host = location.hostname.replace(/^www\./, '');
  for (const name of ['_fbp', '_fbc']) {
    for (const domain of ['', `; domain=.${host}`]) document.cookie = `${name}=; max-age=0; path=/${domain}`;
  }
  location.reload();
}

/** `Lead` : formulaire envoyé. `Contact` : ouverture de WhatsApp. */
export function trackMeta(event: 'Lead' | 'Contact') {
  window.fbq?.('track', event);
}
