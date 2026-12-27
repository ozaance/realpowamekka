/**
 * Paiement en 3 fois du site d'une page (décision du 27 décembre 2026) : montants tirés de la grille, jamais recopiés.
 * L'échéancier est accordé directement par POWAMEKKA, sans organisme de financement ni frais.
 */
import { GRID_2026, formatEuros, scheduleAmounts, toTTC } from './pricing';

const landing = GRID_2026.find((o) => o.id === 'landing-page')!;

export const LANDING_ECHEANCES = scheduleAmounts(landing.priceHT, landing.schedule);
export const LANDING_TTC = formatEuros(toTTC(landing.priceHT));
/** « 156 € à la commande, 156 € à la livraison, 156 € 30 jours après la livraison » */
export const LANDING_3_FOIS = LANDING_ECHEANCES.map((e) => `${formatEuros(e.ttc)} ${e.due}`).join(', ');
