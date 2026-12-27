// Crée une demande de paiement par carte pour UNE échéance du site d'une page (156 € TTC), en MODE TEST uniquement.
//
//   node --env-file=.env.local scripts/stripe-demande-paiement.mjs D-2027-001 1            (aperçu, rien n'est créé)
//   node --env-file=.env.local scripts/stripe-demande-paiement.mjs D-2027-001 1 --creer    (lien de paiement de test)
//
// - Refuse toute clé qui n'est pas une clé de test : aucun encaissement réel possible.
// - Carte seulement : ni Klarna, ni Alma, ni autre organisme de financement ; aucune carte enregistrée, aucun prélèvement.
// - Lien utilisable une seule fois. La même demande relancée sous 24 h renvoie le même lien (clé d'idempotence).
// - Ne crée AUCUNE facture : les factures viennent de l'outil de comptabilité, jamais de Stripe (pas de double facturation).
import { pathToFileURL } from 'node:url';

/** Doit rester égal à lib/pricing.ts : vérifié par les tests d'intégration. */
export const ECHEANCES = [
  { centimes: 15600, due: 'à la commande' },
  { centimes: 15600, due: 'à la livraison' },
  { centimes: 15600, due: '30 jours après la livraison' },
];

export function verifieCle(cle) {
  if (!/^(sk|rk)_test_/.test(cle ?? '')) throw new Error('Clé de test Stripe attendue (sk_test_ ou rk_test_). Arrêt.');
  return cle;
}

export function demande(devis, numero) {
  if (!/^[A-Za-z0-9-]{3,30}$/.test(devis ?? '')) throw new Error('Numéro de devis attendu, par exemple D-2027-001.');
  const e = ECHEANCES[numero - 1];
  if (!e) throw new Error("Numéro d'échéance attendu : 1, 2 ou 3.");
  const nom = `Site d'une page, échéance ${numero}/3 (${e.due}), devis ${devis}`;
  const metadata = { source: 'powamekka.com', offer_id: 'landing-page', offer_name: nom, devis, echeance: `${numero}/3` };
  return {
    line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: e.centimes, tax_behavior: 'inclusive', product_data: { name: nom } } }],
    payment_method_types: ['card'],
    restrictions: { completed_sessions: { limit: 1 } },
    metadata,
    payment_intent_data: { description: nom, metadata },
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    const [devis, numero, option] = process.argv.slice(2);
    const params = demande(devis, Number(numero));
    if (option !== '--creer') {
      console.log(JSON.stringify(params, null, 2));
      console.log('\nAperçu seulement. Ajoutez --creer pour créer le lien de test.');
    } else {
      const { default: Stripe } = await import('stripe');
      const stripe = new Stripe(verifieCle(process.env.STRIPE_SECRET_KEY));
      const lien = await stripe.paymentLinks.create(params, { idempotencyKey: `demande-${devis}-${numero}` });
      if (lien.livemode) throw new Error('Lien créé hors du mode test : à désactiver dans Stripe.');
      console.log(`Lien de TEST, échéance ${numero}/3 : ${lien.url}`);
    }
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
