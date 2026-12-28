// Tests d'intégration contre `next start` (APP_URL), le faux Resend (MOCK_URL)
// et le faux Mollie (fichier FAKE_PAYMENTS_STATE). Lancés par tests/run.mjs.
// Aucun appel à Stripe, Mollie ni Resend réels.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const Stripe = require('stripe');
const stripe = new Stripe('sk_test_fake');

const APP = process.env.APP_URL || 'http://127.0.0.1:3100';
const MOCK = process.env.MOCK_URL || 'http://127.0.0.1:4010';
const STATE = process.env.FAKE_PAYMENTS_STATE;
const WHSEC = 'whsec_test_fake';

let pass = 0, fail = 0;
const check = (name, cond, detail = '') => {
  if (cond) { pass++; console.log(`  ✔ ${name}`); }
  else { fail++; console.log(`  ✘ ${name} ${detail}`); }
};
const mock = async (path, body) => (await fetch(MOCK + path, { method: 'POST', body: JSON.stringify(body ?? {}) })).json();
const deliveries = async () => (await mock('/__state')).deliveries;
const fakeState = () => JSON.parse(readFileSync(STATE, 'utf8'));
const setFake = (fn) => { const s = fakeState(); fn(s); writeFileSync(STATE, JSON.stringify(s, null, 1)); };

// Prix du catalogue, lus dans lib/offers.ts : référence des montants encaissés.
const catalogue = readFileSync(new URL('../lib/offers.ts', import.meta.url), 'utf8');
// Seules les offres et prestations (identifiant suivi d'un nom) ; les catégories ont un « label ».
const prices = Object.fromEntries([...catalogue.matchAll(/id: '([^']+)',(?: category: '[^']+',)?\s*name: [\s\S]*?price: (\d+),/g)].map((m) => [m[1], Number(m[2])]));
const names = Object.fromEntries([...catalogue.matchAll(/id: '([^']+)',(?: category: '[^']+',)?\s*name: (['"])(.+?)\2/g)].map((m) => [m[1], m[3]]));

const contact = (body, ip) =>
  fetch(`${APP}/api/contact`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const valid = { name: 'Jean <b>Dupont</b>', email: 'jean@exemple.fr', message: 'Bonjour\n<script>alert(1)</script>', service: 'IA & Automatisation' };

console.log('\n== /api/contact');
await mock('/__reset'); await mock('/__mode', { mode: 'ok' });
let r = await contact(valid, '10.0.0.1');
let d = await deliveries();
check('succès Resend → 200', r.status === 200, `(reçu ${r.status})`);
check('un email transmis à Resend', d.length === 1);
const html = d[0]?.payload.html ?? '';
check('HTML échappé (nom)', html.includes('Jean &#60;b&#62;Dupont&#60;/b&#62;') && !html.includes('<b>Dupont'));
check('HTML échappé (message)', html.includes('&#60;script&#62;') && !html.includes('<script>'));
check('expéditeur = notifications@powamekka.com', d[0]?.payload.from === 'Powamekka <notifications@powamekka.com>');
check('destinataire = contact@powamekka.com', JSON.stringify(d[0]?.payload.to).includes('contact@powamekka.com'));

await mock('/__mode', { mode: 'fail' });
r = await contact(valid, '10.0.0.2');
check('refus Resend → 502 (plus de faux succès)', r.status === 502, `(reçu ${r.status})`);
await mock('/__mode', { mode: 'ok' });

r = await contact({ name: 'A', email: '', message: 'x' }, '10.0.0.3');
check('champ manquant → 400', r.status === 400);
r = await contact({ ...valid, email: 'pas-un-email' }, '10.0.0.3');
check('email invalide → 400', r.status === 400);
r = await contact({ ...valid, message: 'x'.repeat(5001) }, '10.0.0.3');
check('message trop long → 400', r.status === 400);
r = await contact({ ...valid, name: 'n'.repeat(101) }, '10.0.0.3');
check('nom trop long → 400', r.status === 400);
r = await contact('{pas du json', '10.0.0.4');
check('JSON invalide → 400', r.status === 400);

await mock('/__reset');
r = await contact({ ...valid, hp_extra: 'http://spam.example' }, '10.0.0.5');
check('honeypot (hp_extra) rempli → 200 sans envoi', r.status === 200 && (await deliveries()).length === 0);
r = await contact({ ...valid, website: 'https://mon-site.fr' }, '10.0.0.9');
check('champ « website » (autoremplissage) ne bloque plus un vrai visiteur', r.status === 200 && (await deliveries()).length === 1);

const statuses = [];
for (let i = 0; i < 6; i++) statuses.push((await contact(valid, '10.0.0.6')).status);
check('6e demande d’une même IP → 429', statuses.slice(0, 5).every((s) => s === 200) && statuses[5] === 429, JSON.stringify(statuses));

console.log('\n== /api/stripe/webhook');
const session = (over = {}) => ({
  id: 'cs_test_' + Math.random().toString(36).slice(2),
  object: 'checkout.session',
  payment_status: 'paid',
  amount_total: 14900,
  metadata: { source: 'powamekka.com', offer_id: 'landing-page', offer_name: 'Landing page' },
  customer_details: { name: 'Client Test', email: 'client@exemple.fr', phone: null },
  custom_fields: [],
  ...over,
});
const hook = async (type, obj, { badSig = false } = {}) => {
  const payload = JSON.stringify({ id: 'evt_test_' + Math.random().toString(36).slice(2), object: 'event', type, data: { object: obj } });
  const header = badSig ? 't=1,v1=deadbeef' : stripe.webhooks.generateTestHeaderString({ payload, secret: WHSEC });
  return fetch(`${APP}/api/stripe/webhook`, { method: 'POST', headers: { 'stripe-signature': header }, body: payload });
};

await mock('/__reset'); await mock('/__mode', { mode: 'ok' });
r = await hook('checkout.session.completed', session(), { badSig: true });
check('signature invalide → 400', r.status === 400);
r = await hook('checkout.session.completed', session({ payment_status: 'unpaid' }));
check('completed + unpaid → 200 sans notification', r.status === 200 && (await deliveries()).length === 0);
const paidSession = session();
r = await hook('checkout.session.completed', paidSession);
d = await deliveries();
check('completed + paid → 200 et notification', r.status === 200 && d.length === 1);
check('clé d’idempotence posée', d[0]?.key === `commande-payee/Stripe/${paidSession.id}`, d[0]?.key);
r = await hook('checkout.session.completed', paidSession);
check('événement rejoué → pas de second email', r.status === 200 && (await deliveries()).length === 1);
r = await hook('checkout.session.async_payment_succeeded', paidSession);
check('async_payment_succeeded même session → pas de doublon', r.status === 200 && (await deliveries()).length === 1);
r = await hook('checkout.session.async_payment_succeeded', session({ payment_status: 'paid' }));
check('async_payment_succeeded → notification', r.status === 200 && (await deliveries()).length === 2);
r = await hook('checkout.session.async_payment_failed', session({ payment_status: 'unpaid' }));
check('async_payment_failed → 200 sans notification', r.status === 200 && (await deliveries()).length === 2);
r = await hook('checkout.session.completed', session({ metadata: { source: 'ozance' } }));
check('autre produit du compte → ignoré', r.status === 200 && (await r.json()).ignored === true);
await mock('/__mode', { mode: 'fail' });
r = await hook('checkout.session.completed', session());
check('refus Resend → 500 (Stripe rejouera)', r.status === 500, `(reçu ${r.status})`);
await mock('/__mode', { mode: 'ok' });

console.log('\n== /api/checkout (erreurs, sans paiement)');
const co = (body, ip) => fetch(`${APP}/api/checkout`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify(body) });
r = await co({ offerId: 'inexistante', provider: 'stripe' }, '10.1.0.1');
check('offre inconnue → 400', r.status === 400);
r = await co({ offerId: 'landing-page', provider: 'mollie', customer: { name: '', email: 'x' } }, '10.1.0.1');
check('Mollie sans coordonnées valides → 400', r.status === 400);
const cs = [];
for (let i = 0; i < 11; i++) cs.push((await co({ offerId: 'inexistante' }, '10.1.0.2')).status);
check('11e tentative d’une même IP → 429', cs.slice(0, 10).every((s) => s === 400) && cs[10] === 429, JSON.stringify(cs));

console.log('\n== Commande Mollie (faux Mollie, clé de test)');
const customer = { name: 'Claire Martin', email: 'claire.martin@entreprise.fr', phone: '0600000000', company: 'Entreprise Test' };
r = await co({ offerId: 'landing-page', provider: 'mollie', customer }, '10.2.0.1');
const body = await r.json();
let st = fakeState();
const created = Object.values(st.payments).at(-1);
check('commande Mollie → 200 et adresse de paiement Mollie', r.status === 200 && body.url?.startsWith('https://www.mollie.com/checkout/'), JSON.stringify(body));
check('montant envoyé à Mollie = prix du catalogue (Landing page)', created?.amount?.value === (prices['landing-page'] / 100).toFixed(2) && created?.amount?.currency === 'EUR', JSON.stringify(created?.amount));
check('libellé Mollie', created?.description === `Powamekka : ${names['landing-page']}`, created?.description);
check('métadonnées : offre et source', created?.metadata?.offer_id === 'landing-page' && created?.metadata?.source === 'powamekka.com');
check('retour vers /merci avec l’identifiant du paiement', created?.redirectUrl?.endsWith(`/merci?mollie_id=${created?.id}`), created?.redirectUrl);
check('aucun appel à Stripe', !st.calls.some((c) => c.api === 'stripe'));

// Offres sur devis uniquement : jamais de commande en ligne (voir la section suivante).
const QUOTE_ONLY = [
  'prototype-mvp', 'saas-standard', 'saas-premium', // projets
  'refonte-site', 'design-ui-page', 'optimisation-page-vente', 'charte-graphique', 'migration-site', 'maintenance-site', 'redaction-seo', 'strategie-instagram', // prestations sur devis
  'plan-automatisation', 'integration-chatbot', 'automatisation-emails', 'formation-ia', 'audit-performance', 'tracking-analytics',
];

// Garde-fou de la grille : chaque offre et prestation commandable en ligne encaisse exactement son
// prix de catalogue. Les offres sur devis sont exclues de ce contrôle, elles sont refusées.
const ids = Object.keys(prices);
const orderable = ids.filter((id) => !QUOTE_ONLY.includes(id));
const mismatches = [];
let ip = 10;
for (const id of orderable) {
  const before = Object.keys(fakeState().payments).length;
  const res = await co({ offerId: id, provider: 'mollie', customer }, `10.3.${ip++}.1`);
  const after = fakeState();
  const p = Object.values(after.payments).at(-1);
  if (res.status !== 200 || Object.keys(after.payments).length !== before + 1 || p.amount.value !== (prices[id] / 100).toFixed(2)) mismatches.push(`${id}: ${res.status} ${p?.amount?.value}`);
}
check(`catalogue : ${ids.length} identifiants, dont ${QUOTE_ONLY.length} offres sur devis`, ids.length === 25 && QUOTE_ONLY.every((id) => ids.includes(id)));
check(`montant encaissé = prix du catalogue pour les ${orderable.length} offres et prestations commandables en ligne`, orderable.length === 8 && mismatches.length === 0, JSON.stringify(mismatches) + ` (${orderable.length} identifiants)`);

console.log('\n== Offres et prestations sur devis uniquement (3 projets et 14 prestations)');
const beforeQuote = fakeState();
const quoteRefused = [];
let qip = 10;
for (const id of QUOTE_ONLY) {
  for (const body of [
    { offerId: id, provider: 'mollie', customer },
    { offerId: id, provider: 'stripe' },
    { offerId: id },
    { offerId: id, provider: 'paypal', customer },
    { offerId: id, provider: ['mollie'], customer },
    { offerId: id, provider: 'MOLLIE', customer },
    // Tentatives de contournement par les paramètres : le serveur n'en lit aucun autre que l'identifiant.
    { offerId: id, provider: 'mollie', customer, amount: 1, price: 100, priceId: 'price_x', price_data: { unit_amount: 100 }, quoteOnly: false },
  ]) {
    const res = await co(body, `10.5.${qip++}.1`);
    const json = await res.json().catch(() => ({}));
    if (res.status !== 403 || typeof json.error !== 'string' || json.url) quoteRefused.push(`${id} ${JSON.stringify(Object.keys(body))}: ${res.status}`);
  }
}
const afterQuote = fakeState();
check(`${QUOTE_ONLY.length} offres x 7 types de requête (Mollie, Stripe, sans moyen, autres prestataires, paramètres falsifiés) → 403 sans adresse de paiement`, quoteRefused.length === 0, JSON.stringify(quoteRefused));
check('aucun paiement créé pour ces refus', Object.keys(afterQuote.payments).length === Object.keys(beforeQuote.payments).length);
check('aucun appel à Mollie ni à Stripe pour ces refus', afterQuote.calls.length === beforeQuote.calls.length, JSON.stringify(afterQuote.calls.slice(beforeQuote.calls.length)));

// Identifiants approchants : refusés comme offre inconnue (liste blanche stricte), jamais acceptés.
const variants = ['PROTOTYPE-MVP', ' prototype-mvp', 'prototype-mvp ', 'prototype-mvp\u0000', 'saas-standard/', 'Saas-Premium', ['prototype-mvp'], { id: 'prototype-mvp' }, null];
const variantStatus = [];
for (const v of variants) variantStatus.push((await co({ offerId: v, provider: 'mollie', customer }, `10.6.${qip++}.1`)).status);
const afterVariants = fakeState();
check('identifiants approchants (casse, espaces, tableau, objet, null) → 400 offre inconnue', variantStatus.every((x) => x === 400), JSON.stringify(variantStatus));
check('aucun appel à Mollie ni à Stripe pour ces variantes', afterVariants.calls.length === afterQuote.calls.length && Object.keys(afterVariants.payments).length === Object.keys(afterQuote.payments).length);

// Les autres offres restent commandables, et le montant ne vient jamais de la requête.
const callsBeforeOthers = fakeState().calls.length;
r = await co({ offerId: 'site-vitrine', provider: 'mollie', customer, amount: 1, price: 100, priceId: 'price_x' }, '10.7.0.1');
const vitrine = Object.values(fakeState().payments).at(-1);
check('Site vitrine reste commandable (200) et le montant de la requête est ignoré', r.status === 200 && vitrine.amount.value === (prices['site-vitrine'] / 100).toFixed(2), `${r.status} ${vitrine?.amount?.value}`);
check('Landing page reste commandable', (await co({ offerId: 'landing-page', provider: 'mollie', customer }, '10.7.1.1')).status === 200);
check('une prestation à la carte reste commandable', (await co({ offerId: 'audit-ia', provider: 'mollie', customer }, '10.7.2.1')).status === 200);
check('ces commandes passent bien par Mollie, pas par Stripe', fakeState().calls.slice(callsBeforeOthers).every((c) => c.api === 'mollie'));

console.log('\n== Stripe fermé aux nouvelles commandes (offre commandable)');
{
  const stripeCalls = () => fakeState().calls.filter((c) => c.api === 'stripe').length;
  const before = stripeCalls();
  const nb = Object.keys(fakeState().payments).length;
  let res = await co({ offerId: 'landing-page', provider: 'stripe' }, '10.8.0.1');
  const j = await res.json();
  check('demande Stripe → 403 et message clair', res.status === 403 && j.error === 'Ce moyen de paiement est temporairement indisponible.', `(reçu ${res.status} ${JSON.stringify(j)})`);
  res = await co({ offerId: 'landing-page' }, '10.8.0.2');
  check('demande sans moyen de paiement → 403 (jamais Stripe par défaut)', res.status === 403, `(reçu ${res.status})`);
  res = await co({ offerId: 'landing-page', provider: 'paypal' }, '10.8.0.3');
  check('prestataire inconnu → 403, pas de repli sur Stripe', res.status === 403, `(reçu ${res.status})`);
  check('aucun appel à l’API Stripe (SDK Stripe verrouillé par le garde-fou)', stripeCalls() === before, JSON.stringify(fakeState().calls.filter((c) => c.api === 'stripe')));
  check('aucun appel sortant inattendu pendant toute la suite', !fakeState().calls.some((c) => c.api === 'externe'), JSON.stringify(fakeState().calls.filter((c) => c.api === 'externe')));
  res = await co({ offerId: 'landing-page', provider: 'mollie', customer }, '10.8.0.4');
  check('Mollie fonctionne toujours', res.status === 200 && Object.keys(fakeState().payments).length === nb + 1);
}

setFake((s) => { s.failNext = true; });
r = await co({ offerId: 'site-vitrine', provider: 'mollie', customer }, '10.4.0.1');
check('erreur Mollie → réponse d’erreur propre', r.status >= 500 && typeof (await r.json()).error === 'string', `(reçu ${r.status})`);

console.log('\n== /merci (faux Mollie)');
setFake((s) => { s.payments[created.id].status = 'paid'; });
let page = await (await fetch(`${APP}/merci?mollie_id=${created.id}`)).text();
check('paiement payé → confirmation', page.includes('Merci, tout est en ordre.'));
check('e-mail masqué (c•••@entreprise.fr)', page.includes('c•••@entreprise.fr'));
check('adresse complète absente de la page', !page.includes('claire.martin@entreprise.fr'));
const callsBefore = fakeState().calls.length;
page = await (await fetch(`${APP}/merci?mollie_id=../customers`)).text();
check('identifiant invalide → message générique sans appel à Mollie', page.includes('Merci pour votre commande.') && fakeState().calls.length === callsBefore);

console.log('\n== /api/mollie/webhook (faux Mollie)');
const fd = new FormData(); fd.set('id', 'pas-un-id');
r = await fetch(`${APP}/api/mollie/webhook`, { method: 'POST', body: fd });
check('identifiant invalide → 400', r.status === 400);
await mock('/__reset');
const wh = (id) => { const f = new FormData(); f.set('id', id); return fetch(`${APP}/api/mollie/webhook`, { method: 'POST', body: f }); };
r = await wh(created.id);
d = await deliveries();
check('paiement payé → 200 et notification de commande', r.status === 200 && d.length === 1);
check('notification : offre et montant', d[0]?.payload.subject === `Commande payée : ${names['landing-page']} (${new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(prices['landing-page'] / 100)})`, d[0]?.payload.subject);
r = await wh(created.id);
check('webhook rejoué → pas de second email', r.status === 200 && (await deliveries()).length === 1);
const open = Object.values(fakeState().payments).find((p) => p.status === 'open');
r = await wh(open.id);
check('paiement non payé → 200 sans notification', r.status === 200 && (await deliveries()).length === 1);

console.log('\n== Informations de facturation et CGV (désactivées par défaut, activées sur un second serveur de test)');
{
  const APP2 = process.env.APP2_URL;
  const co2 = (body, ip) => fetch(`${APP2}/api/checkout`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify(body) });
  // SIREN d'exemple valide pour la clé de Luhn, et TVA calculée avec une copie indépendante de la formule.
  const SIREN = '123456782';
  const vatKey = String((12 + 3 * (Number(SIREN) % 97)) % 97).padStart(2, '0');
  const VAT = `FR${vatKey}${SIREN}`;
  const bill = { companyName: 'Entreprise Test SAS', siren: '123 456 782', vatNumber: '', street: '12 rue des Lilas', street2: '', postalCode: '68100', city: 'Mulhouse' };
  const nPayments = () => Object.keys(fakeState().payments).length;
  const lastPayment = () => Object.values(fakeState().payments).at(-1);

  // 1. Production : tout est désactivé, la requête envoyée à Mollie est celle d'avant.
  const KEYS = ['company', 'email', 'name', 'offer_id', 'offer_name', 'phone', 'source'];
  r = await co({ offerId: 'landing-page', provider: 'mollie', customer, billing: bill, acceptCgv: true }, '10.8.0.1');
  let p = lastPayment();
  check('collecte désactivée : informations de facturation ignorées, métadonnées Mollie identiques à l\'ancien parcours', r.status === 200 && JSON.stringify(Object.keys(p.metadata).sort()) === JSON.stringify(KEYS) && p.metadata.company === customer.company, JSON.stringify(p.metadata));
  const offresOff = await (await fetch(APP + '/offres')).text();
  const offresOn = await (await fetch(APP2 + '/offres')).text();
  check('page Offres : options de collecte désactivées sur le serveur principal, activées sur le second', /fields\\?":false/.test(offresOff) && /fields\\?":true/.test(offresOn));

  // 2. Collecte activée : erreurs claires, aucun paiement créé.
  const refused = [
    ['informations de facturation absentes', { customer }, 'companyName'],
    ['SIREN à 8 chiffres', { customer, billing: { ...bill, siren: '12345678' } }, 'siren'],
    ['SIREN avec une faute de frappe (clé de Luhn)', { customer, billing: { ...bill, siren: '123456783' } }, 'siren'],
    ['SIREN avec des lettres', { customer, billing: { ...bill, siren: '12345678A' } }, 'siren'],
    ['numéro de TVA qui ne correspond pas au SIREN', { customer, billing: { ...bill, vatNumber: 'FR00987654321' } }, 'vatNumber'],
    ['code postal à 4 chiffres', { customer, billing: { ...bill, postalCode: '6810' } }, 'postalCode'],
    ['adresse vide', { customer, billing: { ...bill, street: ' ' } }, 'street'],
    ['ville vide', { customer, billing: { ...bill, city: '' } }, 'city'],
    ['nom d\'entreprise trop court', { customer, billing: { ...bill, companyName: 'A' } }, 'companyName'],
    ['CGV non acceptées', { customer, billing: bill }, 'acceptCgv'],
    ['CGV refusées (false)', { customer, billing: bill, acceptCgv: false }, 'acceptCgv'],
    ['CGV « acceptées » avec une valeur non booléenne', { customer, billing: bill, acceptCgv: 'true' }, 'acceptCgv'],
  ];
  const before = nPayments();
  const wrong = [];
  let ipn = 1;
  for (const [nom, extra, champ] of refused) {
    const res = await co2({ offerId: 'landing-page', provider: 'mollie', ...extra }, `10.9.0.${ipn++}`);
    const j = await res.json().catch(() => ({}));
    if (res.status !== 400 || j.field !== champ || typeof j.error !== 'string' || j.url) wrong.push(`${nom}: ${res.status} ${j.field}`);
  }
  check('collecte activée : 12 saisies invalides → 400, champ désigné, message en français', wrong.length === 0, JSON.stringify(wrong));
  check('aucun paiement créé pour ces refus', nPayments() === before);

  // 3. Saisie valide : le prix ne bouge pas, les informations suivent le paiement et rien d'autre.
  r = await co2({ offerId: 'landing-page', provider: 'mollie', customer, billing: { ...bill, vatNumber: VAT.toLowerCase(), street2: 'Bâtiment B' }, acceptCgv: true }, '10.9.1.1');
  p = lastPayment();
  const m = p.metadata;
  check('saisie valide → 200 et paiement créé', r.status === 200 && p.id.startsWith('tr_'));
  check('montant encaissé inchangé (prix du catalogue)', p.amount.value === (prices['landing-page'] / 100).toFixed(2), p.amount.value);
  check('métadonnées : SIREN normalisé, TVA normalisée, adresse, code postal, ville', m.siren === SIREN && m.tva === VAT && m.adresse === '12 rue des Lilas, Bâtiment B' && m.cp === '68100' && m.ville === 'Mulhouse', JSON.stringify(m));
  check('métadonnées : la dénomination remplace le champ entreprise', m.company === 'Entreprise Test SAS');
  check('métadonnées : acceptation des CGV (version et date)', m.cgv_version === '1.0' && /^\d{4}-\d{2}-\d{2}T/.test(m.cgv_accepted_at ?? ''));
  check('métadonnées : aucune autre donnée que celles attendues', JSON.stringify(Object.keys(m).sort()) === JSON.stringify([...KEYS, 'adresse', 'cgv_accepted_at', 'cgv_version', 'cp', 'siren', 'tva', 'ville'].sort()), JSON.stringify(Object.keys(m)));
  check('métadonnées sous la limite de 1 000 octets', new TextEncoder().encode(JSON.stringify(m)).length <= 1000);

  // 4. Garde-fous qui restent vrais.
  const nb = nPayments();
  r = await co2({ offerId: 'prototype-mvp', provider: 'mollie', customer, billing: bill, acceptCgv: true }, '10.9.2.1');
  check('offre sur devis : toujours refusée (403), même avec des informations valides', r.status === 403 && nPayments() === nb);
  r = await co2({ offerId: 'landing-page', provider: 'stripe', customer, billing: bill, acceptCgv: true }, '10.9.2.2');
  check('Stripe : toujours fermé (403)', r.status === 403 && nPayments() === nb);
  const long = 'x'.repeat(200);
  r = await co2({ offerId: 'landing-page', provider: 'mollie', customer: { name: long, email: `${'a'.repeat(190)}@exemple.fr`, phone: long, company: long }, billing: { ...bill, companyName: 'y'.repeat(100), street: 'z'.repeat(120), street2: 'w'.repeat(80), vatNumber: VAT }, acceptCgv: true }, '10.9.2.3');
  check('métadonnées trop volumineuses → 400, rien n\'est tronqué ni envoyé à Mollie', r.status === 400 && nPayments() === nb, `(reçu ${r.status})`);

  // 5. Le webhook transmet les informations dans la notification interne, une seule fois.
  setFake((s) => { s.payments[p.id].status = 'paid'; });
  await mock('/__reset');
  const f2 = new FormData(); f2.set('id', p.id);
  r = await fetch(`${APP2}/api/mollie/webhook`, { method: 'POST', body: f2 });
  d = await deliveries();
  const mail = d[0]?.payload.html ?? '';
  check('notification : SIREN, TVA, adresse de facturation et acceptation des CGV', r.status === 200 && d.length === 1 && ['SIREN', SIREN, 'TVA intracom.', VAT, 'Adresse de facturation', '12 rue des Lilas, Bâtiment B, 68100 Mulhouse', 'CGV acceptées', 'version 1.0'].every((x) => mail.includes(x)));
  const f3 = new FormData(); f3.set('id', p.id);
  r = await fetch(`${APP2}/api/mollie/webhook`, { method: 'POST', body: f3 });
  check('webhook rejoué → toujours un seul e-mail', r.status === 200 && (await deliveries()).length === 1);

  // 6. Ancien parcours : la notification d'une commande sans informations de facturation n'a pas de nouvelle ligne.
  await mock('/__reset');
  setFake((s) => { s.payments[created.id].status = 'paid'; });
  r = await wh(created.id);
  d = await deliveries();
  check('notification de l\'ancien parcours : aucune ligne SIREN ni CGV', d.length === 1 && !(d[0].payload.html).includes('SIREN') && !(d[0].payload.html).includes('CGV'));
}

console.log('\n== Grille tarifaire 2026 (désactivée par défaut, activée sur un troisième serveur de test)');
{
  const APP3 = process.env.APP3_URL;
  const co3 = (body, ip) => fetch(`${APP3}/api/checkout`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify(body) });
  const strip = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/[\s  ]+/g, ' ');
  // Grille validée, recopiée INDÉPENDAMMENT du code testé (euros HT). TTC = HT x 1,20.
  const GRILLE_LIGNE = { 'landing-page': 390, 'site-vitrine': 990, 'audit-ia': 205, 'optimisation-seo': 290, 'pack-seo-local': 250, 'google-business': 150, 'chatbot-ia-basique': 390, 'audit-ux': 290 };
  const ttcCents = (ht) => Math.round(ht * 100 * 1.2);
  const nPay = () => Object.keys(fakeState().payments).length;

  // 1. Production : aucune trace de la grille 2026 sur le serveur par défaut.
  const off1 = strip(await (await fetch(APP + '/offres')).text());
  check('grille désactivée : aucun prix HT ou TTC, anciens prix affichés', !/ HT\b|TTC/.test(off1) && ['149 €', '499 €'].every((x) => off1.includes(x)), '');

  // 2. Grille active : le montant encaissé est le TTC affiché, pour chaque offre commandable.
  const ecarts = [];
  let ipx = 1;
  for (const [id, ht] of Object.entries(GRILLE_LIGNE)) {
    const res = await co3({ offerId: id, provider: 'mollie', customer }, `10.10.0.${ipx++}`);
    const pay = Object.values(fakeState().payments).at(-1);
    // Première échéance seulement : 50 % pour le Site vitrine, 156 € pour la Landing page ; les autres : le total TTC.
    const attendu = ((id === 'site-vitrine' ? ttcCents(ht) / 2 : id === 'landing-page' ? 15600 : ttcCents(ht)) / 100).toFixed(2);
    if (res.status !== 200 || pay.amount.value !== attendu || pay.amount.currency !== 'EUR') ecarts.push(`${id}: ${res.status} ${pay.amount?.value} (attendu ${attendu})`);
  }
  check('grille active : montant envoyé à Mollie = prix TTC (HT x 1,20), première échéance (50 %) pour le Site vitrine, pour les 8 offres commandables', ecarts.length === 0, JSON.stringify(ecarts));
  const aux = Object.values(fakeState().payments).filter((p) => p.metadata?.offer_id === 'audit-ux').at(-1);
  check('grille active : libellé Mollie = nom de la grille', aux?.description === 'Powamekka : Audit UX et conversion', aux?.description);

  // 3. Garde-fous inchangés.
  const nb = nPay();
  const refus = [];
  for (const id of QUOTE_ONLY) {
    const res = await co3({ offerId: id, provider: 'mollie', customer }, `10.10.1.${ipx++}`);
    if (res.status !== 403) refus.push(`${id}: ${res.status}`);
  }
  check('grille active : les 17 offres sur devis restent refusées (403) sans paiement créé', refus.length === 0 && nPay() === nb, JSON.stringify(refus));
  const st3 = await co3({ offerId: 'landing-page', provider: 'stripe' }, `10.10.1.${ipx++}`);
  check('grille active : Stripe reste fermé (403)', st3.status === 403 && nPay() === nb);

  // 4. Affichage : HT en grand, TTC et TVA dessous ; offres sur devis sans prix.
  const off3 = strip(await (await fetch(APP3 + '/offres')).text());
  const fmt = (c) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(c / 100).replace(/[\s  ]+/g, ' ');
  const manquants = [];
  for (const [id, ht] of Object.entries(GRILLE_LIGNE)) {
    const ttc = ttcCents(ht);
    // La TVA détaillée figure sous le prix des deux offres principales et dans la fenêtre de commande ; les prestations affichent HT et TTC.
    const attendus = [`${fmt(ht * 100)} HT`, `${fmt(ttc)} TTC`];
    if (id === 'landing-page' || id === 'site-vitrine') attendus.push(`TVA 20 % : ${fmt(ttc - ht * 100)}`);
    for (const x of attendus) if (!off3.includes(x)) manquants.push(`${id}: ${x}`);
  }
  check('grille active : chaque offre commandable affiche HT, TTC et TVA', manquants.length === 0, JSON.stringify(manquants.slice(0, 4)));
  check('grille active : anciens prix absents (149, 499, 2 500, 5 000, 10 000 €)', !/\b149 €|178,80|\b499 €|2 500 €|5 000 €|10 000 €/.test(off3));
  const html3 = await (await fetch(APP3 + '/offres')).text();
  const c = (needle) => html3.split(needle).length - 1;
  check('grille active : 8 boutons « Commander » et 17 « Demander un devis »', c('Commander <') === 8 && c('Demander un devis <') === 17, `(${c('Commander <')} / ${c('Demander un devis <')})`);
  check('grille active : mention « prix hors taxes » et aucun tiret long', off3.includes('Prix en euros hors taxes (HT)') && !/[—–]/.test(off3));
  check('grille active : offres sur devis toujours sans prix', (off3.match(/Sur devis/g) ?? []).length >= 17);

  // 4 bis. Échéancier : libellés affichés sur la page Offres.
  const libelles = ['Acompte de 594 € TTC à la commande, puis 594 € TTC avant la livraison.', 'Paiement en 3 fois sans frais : 156 € à la commande, 156 € à la livraison, 156 € 30 jours après la livraison.', "Paiement en 3 échéances : 40 % à l'acceptation du devis, 40 % après validation de la conception, 20 % avant la livraison finale."];
  check('grille active : échéanciers affichés (Landing page, Site vitrine, MVP et SaaS)', libelles.every((x) => off3.includes(x)) && (off3.match(/Paiement en 3 échéances/g) ?? []).length === 3, '');
  check("grille active : 14 prestations sur devis, paiement intégral à l'acceptation du devis", (off3.match(/Paiement intégral à l'acceptation du devis\./g) ?? []).length === 14, String((off3.match(/Paiement intégral à l'acceptation du devis\./g) ?? []).length));
  check('grille désactivée : aucun libellé d\'échéancier ni d\'acompte', !/acompte|Paiement en 3 échéances|Paiement intégral à l'acceptation|Paiement de \d/i.test(off1));

  // 4 ter. Paiements : Site vitrine en deux fois, les autres en une fois ; métadonnées et libellé Mollie.
  const dernierPaiement = (id) => Object.values(fakeState().payments).filter((p) => p.metadata?.offer_id === id).at(-1);
  const vit = dernierPaiement('site-vitrine');
  check('Site vitrine : 594,00 € TTC encaissés à la commande, libellé « acompte 1/2 »', vit?.amount.value === '594.00' && vit?.description === 'Powamekka : Site vitrine (acompte 1/2)', `${vit?.amount?.value} ${vit?.description}`);
  check('Site vitrine : métadonnées d\'échéance (1/2, total 1188,00, solde 594,00)', vit?.metadata?.echeance === '1/2' && vit?.metadata?.total_ttc === '1188.00' && vit?.metadata?.solde_ttc === '594.00' && vit?.metadata?.grille === '2026', JSON.stringify(vit?.metadata));
  const lan = dernierPaiement('landing-page');
  const uni = dernierPaiement('audit-ia');
  check('Landing page : 156,00 € TTC à la commande (1/3, total 468,00, solde 312,00)', lan?.amount.value === '156.00' && lan?.description === 'Powamekka : Landing page (acompte 1/3)' && lan.metadata.echeance === '1/3' && lan.metadata.total_ttc === '468.00' && lan.metadata.solde_ttc === '312.00' && lan.metadata.grille === '2026', JSON.stringify(lan?.metadata));
  const unePasEcheance = Object.keys(GRILLE_LIGNE).filter((id) => id !== 'site-vitrine' && id !== 'landing-page').every((id) => !('echeance' in (dernierPaiement(id)?.metadata ?? {})));
  check('seuls la Landing page et le Site vitrine sont payés en plusieurs échéances', unePasEcheance);

  // 4 quater. Notification interne, page de confirmation (acompte puis paiement unique).
  const wh3 = (id) => { const f = new FormData(); f.set('id', id); return fetch(`${APP3}/api/mollie/webhook`, { method: 'POST', body: f }); };
  await mock('/__reset');
  setFake((s) => { s.payments[vit.id].status = 'paid'; s.payments[lan.id].status = 'paid'; s.payments[uni.id].status = 'paid'; });
  r = await wh3(vit.id);
  let mails = await deliveries();
  const unesc = (h) => strip(h).replace(/&#(\d+);/g, (m, n) => String.fromCharCode(Number(n)));
  const norm1 = (x) => x.replace(/[\s\u00a0\u202f]+/g, ' ');
  const sujet = norm1(mails[0]?.payload.subject ?? ''), corps = unesc(mails[0]?.payload.html ?? '');
  check('notification de l\'acompte : sujet, montant TTC, échéance, total, solde et rappel de facturation', r.status === 200 && sujet.includes('594 € TTC') && sujet.includes('acompte 1/2') && ['594 € TTC', '1/2', 'Total de la commande', '1 188 € TTC', 'Solde à facturer', 'avant la livraison', "Émettre la facture d'acompte"].every((x) => corps.replace(/[\s  ]+/g, ' ').includes(x)), sujet);
  r = await wh3(uni.id);
  mails = await deliveries();
  const corpsL = unesc(mails[1]?.payload.html ?? '');
  check('notification d\'un paiement unique : montant TTC, rappel de facturation, aucune échéance', r.status === 200 && norm1(mails[1]?.payload.subject ?? '').includes('246 € TTC') && corpsL.includes('Émettre la facture (TVA 20 %)') && !corpsL.includes('Solde à facturer'), mails[1]?.payload.subject);
  const merciV = strip(await (await fetch(`${APP3}/merci?mollie_id=${vit.id}`)).text());
  check('page de confirmation de l\'acompte : montant TTC et solde à régler avant la livraison', merciV.includes('594 € TTC') && merciV.includes('Ce paiement est l\'acompte de votre commande') && merciV.includes('Le solde de 594 € TTC est à régler avant la livraison'));
  const merciL = strip(await (await fetch(`${APP3}/merci?mollie_id=${uni.id}`)).text());
  check('page de confirmation d\'un paiement unique : montant TTC, pas de solde', merciL.includes('246 € TTC') && !merciL.includes('acompte'));
  const merci3 = strip(await (await fetch(`${APP3}/merci?mollie_id=${lan.id}`)).text());
  check('Landing page, page de confirmation : 156 € reçus, solde de 312 € en deux fois', merci3.includes('156 € TTC') && merci3.includes('Le solde de 312 € TTC est à régler en deux fois, à la livraison puis 30 jours après'));
  r = await wh3(lan.id);
  const corps3 = unesc((await deliveries())[2]?.payload.html ?? '');
  check('Landing page, notification : solde en deux fois, une seule facture de solde', r.status === 200 && corps3.includes('312 € TTC, en deux fois') && corps3.includes('une seule, même réglée en deux fois'));
  const merci1 = strip(await (await fetch(`${APP}/merci?mollie_id=${created.id}`)).text());
  check('grille désactivée : page de confirmation inchangée (montant sans « TTC », pas d\'acompte)', merci1.includes("Votre paiement de 149 € pour l'offre") && !merci1.includes('TTC') && !merci1.includes('acompte'));
  await mock('/__reset');

  // 4 quinquies. Fiches de la Landing page et du Site vitrine : inclus, non inclus, hébergement et abonnement.
  const cartes = ['Landing page', 'Site vitrine'];
  const fiches = ["12 mois d'hébergement inclus", '2 séries de révisions', 'Mise en ligne', 'Non inclus', 'Nom de domaine : enregistré à votre nom', 'Licences, API et services tiers', 'Aucune garantie de positionnement sur Google ni de résultat commercial', "Hébergement essentiel à 16,58 € HT par mois (19,90 € TTC)", "Maintenance et accompagnement à 82,50 € HT par mois (99 € TTC)", "uniquement sur votre accord écrit, sans engagement annuel, résiliable avec un préavis d'un mois", 'Délai confirmé après cadrage et réception de vos éléments'];
  const manqF = fiches.filter((x) => !off3.includes(x));
  check('grille active : fiches Landing page et Site vitrine complètes (inclus, non inclus, hébergement, abonnement, délai conditionné)', manqF.length === 0 && (off3.match(/12 mois d'hébergement inclus/g) ?? []).length === 2, JSON.stringify(manqF));
  check('grille active : aucune promesse de résultat, de délai chiffré ni de classement dans les fiches', !/garanti(?!e de| de)|en 24 ?h|en \d+ jours|premier sur Google|résultats? garantis?/i.test(off3.replace('Aucune garantie de positionnement sur Google ni de résultat commercial', '')));
  check('grille désactivée : fiches inchangées (ni « Non inclus » ni hébergement)', !/Non inclus|12 mois d'hébergement|2 séries de révisions/.test(off1));

  // 5. Données structurées : prix HT précisé pour la Landing page et le Site vitrine, rien pour les offres sur devis.
  const ld = [...html3.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((j) => j['@type'] === 'OfferCatalog');
  const specs = (ld?.itemListElement ?? []).filter((o) => o.priceSpecification).map((o) => `${o.priceSpecification.price}/${o.priceSpecification.valueAddedTaxIncluded}`);
  check('grille active : données structurées en HT (390,00 et 990,00, TVA non incluse)', JSON.stringify(specs) === JSON.stringify(['390.00/false', '990.00/false']), JSON.stringify(specs));
}

console.log('\n== Commande en ligne fermée (valeur de production par défaut, quatrième serveur de test)');
{
  const APP4 = process.env.APP4_URL;
  const co4 = (body, ip) => fetch(`${APP4}/api/checkout`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify(body) });
  const strip4 = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/[\s  ]+/g, ' ');
  const nb = Object.keys(fakeState().payments).length, calls = fakeState().calls.length;
  const allIds = Object.keys(prices);
  const bad = [];
  let k = 1;
  for (const id of allIds) {
    for (const provider of ['mollie', 'stripe']) {
      const res = await co4({ offerId: id, provider, customer }, `10.11.${Math.floor(k / 250)}.${(k++ % 250) + 1}`);
      const j = await res.json().catch(() => ({}));
      if (res.status !== 403 || typeof j.error !== 'string' || j.url) bad.push(`${id}/${provider}: ${res.status}`);
    }
  }
  check(`commande fermée : les ${allIds.length} offres refusées (403) en Mollie comme en Stripe, sans adresse de paiement`, bad.length === 0 && allIds.length === 25, JSON.stringify(bad.slice(0, 3)));
  const a4 = fakeState();
  check('commande fermée : aucun paiement créé, aucun appel à Mollie ni à Stripe', Object.keys(a4.payments).length === nb && a4.calls.length === calls);
  const r4 = await co4({ offerId: 'inexistante', provider: 'mollie' }, '10.12.0.1');
  check('commande fermée : une offre inconnue reste une erreur 400', r4.status === 400);
  const h4 = await (await fetch(APP4 + '/offres')).text();
  const t4 = strip4(h4);
  const c4 = (n) => h4.split(n).length - 1;
  check('commande fermée : 25 « Demander un devis », aucun « Commander »', c4('Demander un devis <') === 25 && c4('Commander <') === 0, `(${c4('Demander un devis <')} / ${c4('Commander <')})`);
  check('commande fermée : aucun prix obsolète affiché (149, 205, 229, 499 €), « Sur devis » pour les 23 autres offres', !/\b(149|205|229|499|2 500|5 000|10 000) €/.test(t4) && (t4.match(/Sur devis/g) ?? []).length >= 23, '');
  check('commande fermée : Landing page dès 468 € TTC en 3 fois, Site vitrine dès 1 188 € TTC', t4.includes('Dès 468 € TTC') && t4.includes('156 € à la commande, 156 € à la livraison, 156 € 30 jours après la livraison') && t4.includes('Dès 1 188 € TTC'));
  check('commande fermée : textes de la page Offres cohérents (aucune promesse de commande ni de paiement en ligne)', t4.includes('un devis pour chaque projet') && !/Commandez|commander directement|paiement sécurisé par Mollie/i.test(t4));
  const ld4 = [...h4.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((j) => j['@type'] === 'OfferCatalog');
  check('commande fermée : aucun prix dans les données structurées', (ld4?.itemListElement ?? []).every((o) => !o.price && !o.priceSpecification));
  const faq4 = strip4(await (await fetch(APP4 + '/faq')).text());
  check('commande fermée : FAQ décrivant le parcours par devis', faq4.includes('chaque projet démarre par une demande de devis') && faq4.includes('commence à 468 € TTC (390 € HT), payable en 3 fois sans frais') && !faq4.includes('se commandent directement'));
  // La FAQ est une page statique : elle lit l'indicateur à la construction (Vercel reconstruit à chaque changement
  // de variable), donc seule la valeur de production par défaut est vérifiée ici.
  const faqLd = [...(await (await fetch(APP4 + '/faq')).text()).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((j) => j['@type'] === 'FAQPage');
  check('commande fermée : balisage FAQ cohérent avec la page (aucune réponse « commandent directement »)', !JSON.stringify(faqLd).includes('se commandent directement'));
}

console.log('\n== Contenu et référencement');
{
  const strip5 = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/[\s  ]+/g, ' ');
  const nf = await fetch(APP + '/page-qui-n-existe-pas');
  const nfh = await nf.text();
  check('page 404 : statut 404, aux couleurs du site (navigation, titre, liens), non indexée', nf.status === 404 && nfh.includes('Cette page n') && nfh.includes('href="/offres"') && /noindex/.test(nfh) && nfh.includes('Powamekka'), `(${nf.status})`);
  const offresHtml = await (await fetch(APP + '/offres')).text();
  check('page Offres : image de partage Open Graph présente', /property="og:image"/.test(offresHtml));
  const pagesTexte = [];
  for (const p of ['/', '/faq', '/services/sites', '/vision', '/offres']) pagesTexte.push(await (await fetch(APP + p)).text());
  // Rouen : mention autorisée depuis le 2026-11-27 (activité exercée à Rouen, confirmée par le responsable).
  // Restent interdits : Normandie, profil LinkedIn non vérifié, adresse ou commerce local dans le balisage,
  // promesse de rendez-vous sur place (l'accompagnement se fait uniquement à distance).
  const rouenHtml = await (await fetch(APP + '/agence-ia-rouen')).text();
  pagesTexte.push(rouenHtml);
  const tous = pagesTexte.join(' ');
  check('aucune localisation non justifiée (Normandie) ni profil LinkedIn non vérifié dans les pages', !/Normandie|linkedin\.com/i.test(tous));
  const ldTous = pagesTexte.flatMap((h) => [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1])).join(' ');
  check('aucune adresse ni commerce local dans les données structurées (PostalAddress, LocalBusiness)', !/PostalAddress|LocalBusiness|addressLocality|streetAddress/.test(ldTous));
  check('aucune promesse de rendez-vous sur place ou de rendez-vous sur site', !/rendez-vous sur (site|place) restent possibles|sur site restent possibles|nous recevons (vos|nos) clients/i.test(strip5(tous)));
  const rouenT = strip5(rouenHtml);
  const h1s = [...rouenHtml.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => strip5(m[1]));
  check('page /agence-ia-rouen : un seul h1 contenant « IA à Rouen », titre avec « IA à Rouen », canonique propre', h1s.length === 1 && h1s[0].includes('IA à Rouen') && /<title>[^<]*IA à Rouen[^<]*<\/title>/.test(rouenHtml) && rouenHtml.includes('<link rel="canonical" href="https://www.powamekka.com/agence-ia-rouen"'), JSON.stringify(h1s));
  const rouenLd = [...rouenHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => [].concat(JSON.parse(m[1])));
  check('page /agence-ia-rouen : données structurées Service, BreadcrumbList et FAQPage', ['Service', 'BreadcrumbList', 'FAQPage'].every((t) => rouenLd.some((j) => j['@type'] === t)));
  check('page /agence-ia-rouen : accompagnement à distance affirmé, IA réservée aux professionnels, sites ouverts aux particuliers, aucun tiret long', rouenT.includes('uniquement à distance') && rouenT.includes('exclusivement aux professionnels') && rouenT.includes('nous accompagnons aussi les particuliers') && !/[—–]/.test(rouenT));
  const sitemapXml = await (await fetch(APP + '/sitemap.xml')).text();
  const iaHtml = await (await fetch(APP + '/services/ia')).text();
  check('page /agence-ia-rouen : présente dans le sitemap, liée depuis l\'accueil et /services/ia', sitemapXml.includes('https://www.powamekka.com/agence-ia-rouen</loc>') && pagesTexte[0].includes('href="/agence-ia-rouen"') && iaHtml.includes('href="/agence-ia-rouen"'));
  const articlesRouen = await Promise.all(['/blog/par-ou-commencer-ia-entreprise', '/blog/ia-btp-gagner-du-temps'].map(async (u) => (await fetch(APP + u)).text()));
  check('page /agence-ia-rouen : liée depuis les articles « par où commencer » et « IA BTP », section chantier type présente', articlesRouen.every((h) => h.includes('href="/agence-ia-rouen"')) && rouenT.includes('automatiser la relance des devis'));
  const relanceHtml = await (await fetch(APP + '/blog/relance-devis-automatique')).text();
  const [auditHtml, systemesHtml] = await Promise.all(['/services/audit', '/services/systemes'].map(async (u) => (await fetch(APP + u)).text()));
  check('article « relance automatique des devis » : publié, au sitemap, lié depuis /agence-ia-rouen et lien retour ; /agence-ia-rouen liée depuis /services/audit et /services/systemes', relanceHtml.includes('href="/agence-ia-rouen"') && !/[—–]/.test(strip5(relanceHtml.match(/<article[\s\S]*?<\/article>/)?.[0] ?? relanceHtml)) && sitemapXml.includes('https://www.powamekka.com/blog/relance-devis-automatique</loc>') && rouenHtml.includes('href="/blog/relance-devis-automatique"') && auditHtml.includes('href="/agence-ia-rouen"') && systemesHtml.includes('href="/agence-ia-rouen"'));
  const blogInconnu = await fetch(APP + '/blog/article-qui-n-existe-pas');
  const formationHtml = await (await fetch(APP + '/services/formation')).text();
  const coutHtml = await (await fetch(APP + '/blog/combien-coute-automatisation-pme')).text();
  check('article de blog inexistant : 404 (et non 500) ; /agence-ia-rouen liée depuis /services/formation et l\'article sur le coût', blogInconnu.status === 404 && formationHtml.includes('href="/agence-ia-rouen"') && coutHtml.includes('href="/agence-ia-rouen"'), `(${blogInconnu.status})`);
  const [faqHtmlRouen, systemeHtml] = await Promise.all(['/faq', '/blog/systeme-digital-pme-guide-2026'].map(async (u) => (await fetch(APP + u)).text()));
  check('/agence-ia-rouen : section « questions à poser » présente, liée depuis /faq et l\'article sur le système digital', rouenT.includes('Six questions à poser à une agence IA') && faqHtmlRouen.includes('href="/agence-ia-rouen"') && systemeHtml.includes('href="/agence-ia-rouen"'));
  check('/agence-ia-rouen : section « entreprises de services » présente (comptes rendus, propositions, sans chiffre inventé)', rouenT.includes("L'IA dans une entreprise de services") && rouenT.includes('Comptes rendus de réunion') && rouenT.includes('Propositions commerciales'));
  check('badge de la carte recommandée : « Recommandé » (plus de « Le plus choisi »)', strip5(offresHtml).includes('Recommandé') && !strip5(offresHtml).includes('Le plus choisi'));
}

console.log('\n== Pages');
for (const p of ['/', '/offres', '/faq', '/vision', '/mentions-legales', '/confidentialite', '/cgv', '/blog', '/services/ia', '/services/audit', '/agence-ia-rouen', '/merci', '/sitemap.xml', '/robots.txt']) {
  r = await fetch(APP + p);
  check(`GET ${p} → 200`, r.status === 200, `(reçu ${r.status})`);
}
r = await fetch(APP + '/');
check('en-têtes de sécurité présents', r.headers.get('x-frame-options') === 'DENY' && r.headers.get('x-content-type-options') === 'nosniff');

console.log('\n== Pages légales');
{
  const strip = (h) => h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ');
  // Hors production, le build de test sert les projets de l'ouverture (lib/legal-ouverture.ts). Le verrou de production
  // est vérifié par tests/verrou-production.mjs, sur un build construit avec VERCEL_ENV=production.
  const ml = strip(await (await fetch(APP + '/mentions-legales')).text());
  const pc = strip(await (await fetch(APP + '/confidentialite')).text());
  check('mentions légales : identité, SIREN, SIRET, TVA, adresse, téléphone, hébergeur', ['Osee DIAMPO SENGELE EI', '822 349 841', '822 349 841 00012', 'FR35822349841', "22 rue d'Ottmarsheim", '+33 6 35 09 79 80', 'Vercel Inc.', 'contact@powamekka.com'].every((x) => ml.includes(x)));
  check('politique de confidentialité : responsable, prestataires, droits, CNIL', ['Osee DIAMPO SENGELE EI', 'Mollie B.V.', 'Resend', 'Vercel Inc.', 'CNIL'].every((x) => pc.includes(x)));
  check('aucun champ à compléter ni tiret long dans les pages légales', !/\[À|\[A |À FOURNIR|À DÉCIDER|À VALIDER|[—–]/.test(ml + pc) && ml.includes('Projet, non publié'));
  check('mentions légales : professionnels et particuliers, aucun médiateur annoncé sans adhésion', ml.includes('aux professionnels et aux particuliers') && ml.includes("n'est pas une commande") && !/exclusivement aux professionnels|Médiateur de la consommation/.test(ml));
  check('confidentialité : formulaire Meta, rappel demandé, 12 mois, bases légales, destinataires, aucune publicité tierce', ['Formulaire instantané sur Facebook et Instagram', 'Leads Center', 'Meta Platforms Ireland Limited', 'seulement si vous l\'avez demandé explicitement', '12 mois à compter de la collecte ou du dernier échange venant de vous', 'article 6.1.b du RGPD', "Aucun paiement n'est actuellement traité par Stripe", 'sans leur consentement préalable', 'paramètres UTM', 'ne vend pas vos données'].every((x) => pc.includes(x)) && !/[^i]3 ans après le dernier échange/.test(pc));
  check("confidentialité : mesure d'audience Vercel Web Analytics, sans cookie, base légale, opposition", ["Mesure d'audience", 'Vercel Web Analytics', 'sans cookie', 'intérêt légitime', 'aucun cookie'].every((x) => pc.includes(x)) && !pc.includes("aucun cookie de mesure d'audience"));
  check("mentions légales : aucune contradiction avec la mesure d'audience", ml.includes('Vercel Web Analytics') && !ml.includes("aucun cookie de mesure d'audience"));
  check('confidentialité : prospection entre professionnels (sources, base légale, durées, opposition, Namecheap)', ['Prospection commerciale auprès des professionnels', "sites d'entreprises, annuaires professionnels et registres publics", 'article 6.1.f du RGPD', 'analyse digitale gratuite', '12 mois après la collecte ou le dernier échange émanant du prospect', 'au moins 3 ans', "en répondant à l'e-mail reçu", 'envoi des e-mails de prospection'].every((x) => pc.includes(x)) && !pc.includes('ni utilisée à des fins publicitaires') && !/Gmail|Google/.test(pc));
  const { readFileSync } = await import('node:fs');
  const layoutSrc = readFileSync(new URL('../app/layout.tsx', import.meta.url), 'utf8');
  check('layout racine : composant Analytics de @vercel/analytics/next rendu une fois', layoutSrc.includes('import { Analytics } from "@vercel/analytics/next"') && (layoutSrc.match(/<Analytics \/>/g) || []).length === 1);
  const cgvT = strip(await (await fetch(APP + '/cgv')).text());
  check('textes de l\'ouverture : annoncés en tête comme projets non validés et non applicables', [ml, cgvT].every((x) => x.includes('Projet non applicable') && x.includes('Projet de texte non validé, non publié et non applicable')));
  check('confidentialité : version définitive et datée, sans mention de projet', /Dernière mise à jour : \d+ \S+ 20\d\d/.test(pc) && !/Projet non applicable|non publié/.test(pc));
  check('confidentialité : prénom, budget, délai, rôle de Meta, transferts, droits, limites de suppression, base légale des représentants', ['nom et prénom', 'budget et délai souhaités', 'tableau de suivi interne de POWAMEKKA', 'dans la mesure où Meta le permet', 'POWAMEKKA ne peut ni supprimer ni contrôler les données que Meta conserve', 'si vous représentez une entreprise', 'si vous agissez pour vous-même', "POWAMEKKA est responsable de l'utilisation", 'sous sa responsabilité', 'Meta Platforms, Inc., aux États-Unis', 'cadre de protection des données UE-États-Unis', 'professionnels ou particuliers', "droit d'accès, de rectification, d'effacement, de limitation, d'opposition et de portabilité", 'réclamation à la CNIL', 'preuve de cette demande'].every((x) => pc.includes(x)));
  check('CGV pro 1.1 : identité, version, professionnels seulement, contrats antérieurs préservés, devis 30 jours', ['Osee DIAMPO SENGELE EI', 'Version 1.1', "s'appliquent aux clients professionnels", 'gardent leurs propres conditions', 'valables 30 jours', "Aucun escompte n'est accordé"].every((x) => cgvT.includes(x)));
  check('CGV pro 1.1 : trois échéances de 156 €, accordées sans organisme de financement, autres prestations selon devis', ['468 € TTC est payable en trois fois, sans frais ni intérêts', '156 € TTC à la commande', '156 € TTC à la livraison', '156 € TTC 30 jours après la livraison', 'sans organisme de financement', "l'échéancier est indiqué dans le devis"].every((x) => cgvT.includes(x)) && !cgvT.includes('100 % à la commande'));
  check('CGV pro 1.1 : livraison définie et datée, usage du site avant la dernière échéance, sept jours ouvrés, silence sans validation', ["remise effective d'un site fonctionnel et conforme au devis", 'Sa date est constatée par écrit', "n'en limite pas l'usage", 'sept jours ouvrés', 'Le silence du Client ne vaut pas validation'].every((x) => cgvT.includes(x)));
  check('CGV pro 1.1 : relances, mise en demeure, aucune suspension automatique, pénalités légales, TVA 20 %', ['une première relance, puis une seconde relance écrite', 'mise en demeure', "n'est ni suspendu ni supprimé automatiquement", "trois fois le taux d'intérêt légal", '40 euros', 'TVA est facturée en sus au taux de 20 %'].every((x) => cgvT.includes(x)));
  check('CGV pro 1.1 : usage autorisé dès la livraison, cession au paiement intégral, contenus du client, licences tierces', ['Dès la livraison, le Client est autorisé à utiliser le site', 'Au paiement intégral du prix, POWAMEKKA cède', 'Le Client conserve ses droits sur les contenus', 'leurs propres licences'].every((x) => cgvT.includes(x)));
  check('CGV pro 1.1 : annulation au travail réalisé, sans pénalité forfaitaire', ['Article 14. Annulation', 'travail effectivement réalisé', "Aucune pénalité forfaitaire d'annulation"].every((x) => cgvT.includes(x)));
  check('CGV pro 1.1 : deux abonnements, ancien tarif absent', ['16,58 € HT par mois (19,90 € TTC)', '82,50 € HT par mois (99 € TTC)', "préavis d'un mois", 'conservée 30 jours'].every((x) => cgvT.includes(x)) && !/149 €|178,80/.test(cgvT));
  const nums = [...cgvT.matchAll(/Article (\d+)\. /g)].map((x) => Number(x[1]));
  check('CGV pro 1.1 : articles 1 à 18 dans l’ordre', JSON.stringify(nums) === JSON.stringify(Array.from({ length: 18 }, (_, i) => i + 1)), JSON.stringify(nums));
  check('CGV pro 1.1 : aucun champ à compléter, aucun tiret long, aucune clause non vérifiée', !/\[À|À FOURNIR|À DÉCIDER|À VALIDER|[—–]/.test(cgvT) && !/plafon|Mulhouse|dommages indirects/i.test(cgvT));
  check('CGV particuliers : 404 tant que le médiateur manque, aucun lien', (await fetch(APP + '/cgv-particuliers')).status === 404 && !(await (await fetch(APP + '/')).text()).includes('/cgv-particuliers'));
  const home = await (await fetch(APP + '/')).text();
  check('pied de page : lien vers les conditions de vente', home.includes('href="/cgv"'));
  check('pied de page : liens vers les mentions légales et la confidentialité', home.includes('href="/mentions-legales"') && home.includes('href="/confidentialite"'));
}

console.log('\n== /creation-site-internet (page de campagne)');
{
  const APP4 = process.env.APP4_URL;
  const res = await fetch(APP4 + '/creation-site-internet');
  const html = await res.text();
  const corps = html.replace(/<script[\s\S]*?<\/script>/g, ' ');
  const txt = corps.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ');
  check('page servie hors production → 200', res.status === 200, `(reçu ${res.status})`);
  check('prix de départ : 468 € TTC avant 390 € HT', txt.includes('468 € TTC') && txt.includes('390 € HT') && txt.indexOf('468 € TTC') < txt.indexOf('390 € HT'));
  check('site d\'une page, professionnels et particuliers annoncés', txt.includes("Site d’une page, à partir de") && txt.includes('les professionnels et les particuliers'));
  check('paiement en 3 fois : annoncé, détaillé, sans organisme de crédit, site utilisable avant le dernier paiement', ['Payable en 3 fois sans frais', '3 × 156 € : 156 € à la commande, 156 € à la livraison, 156 € 30 jours après la livraison', 'sans organisme de crédit', 'utilisable dès la livraison, avant le dernier paiement'].every((x) => txt.includes(x)));
  check('demande de rappel : case facultative, non précochée', /<input type="checkbox" name="rappel"/.test(corps) && !/name="rappel"[^>]*checked/.test(corps) && txt.includes('Je demande à être rappelé par téléphone au sujet de mon projet (facultatif)'));
  check('site de plusieurs pages à 1 188 € TTC (990 € HT)', txt.includes('1 188 € TTC') && txt.includes('990 € HT'));
  check('deux abonnements : 19,90 € TTC (16,58 € HT) et 99 € TTC (82,50 € HT) par mois', /Hébergement essentiel 19,90 € TTC par mois soit 16,58 € HT/.test(txt) && /Maintenance et accompagnement 99 € TTC par mois soit 82,50 € HT/.test(txt));
  check('abonnements : une heure par mois non reportable, échange de 30 minutes par trimestre, jours ouvrés, sauvegarde hebdomadaire conservée 30 jours, rappel 60 jours avant, facturation mensuelle', ['1 heure de modifications mineures par mois, non reportable', 'Un échange personnalisé de 30 minutes par trimestre', 'Assistance technique les jours ouvrés', 'Sauvegarde hebdomadaire, conservée 30 jours', 'Nous vous prévenons 60 jours avant la fin des 12 mois', 'La facturation est mensuelle', 'Une nouvelle page, une nouvelle fonctionnalité ou une refonte fait l’objet d’un devis'].every((x) => txt.includes(x)));
  check('ancien abonnement absent (149 € HT, 178,80 € TTC)', !/\b149\b|178,80/.test(txt));
  const euros = (x) => Math.round(Number(x.replace(/\s/g, '').replace(',', '.')) * 100);
  const couples = [...txt.matchAll(/([\d ]+(?:,\d\d)?) € TTC(?: par mois)? soit ([\d ]+(?:,\d\d)?) € HT/g)].map((x) => [euros(x[1]), euros(x[2])]);
  check('TVA 20 % : chaque prix TTC affiché correspond à son prix HT', couples.length === 4 && couples.every(([ttc, ht]) => Math.round(ht * 1.2) === ttc), JSON.stringify(couples));
  check('abonnements : facultatifs, accord préalable, sans engagement annuel, préavis d\'un mois, transfert expliqué', ['facultatifs et sans engagement annuel', 'Aucun prélèvement sans votre accord préalable', 'préavis d’un mois', 'Nous vous remettons les fichiers de votre site', 'Sans abonnement ni transfert, le site ne peut pas rester en ligne'].every((x) => txt.includes(x)));
  check('abonnements : aucune promesse illimitée, 24 h ou 7 j, ni délai chiffré d\'intervention', !/illimit|24 ?h|7 ?j|24\/7|sous \d+ (h|j)/i.test(txt));
  check('refonte, boutique, réservation et sur mesure : quatre lignes « Sur devis »', (corps.match(/>Sur devis</g) || []).length === 4);
  check('six prestations ouvertes aux professionnels et aux particuliers', txt.includes('Toutes ces prestations s’adressent aux professionnels et aux particuliers') && txt.includes('refonte, boutique en ligne, système de réservation et développement web sur mesure. Les quatre dernières se chiffrent sur devis'));
  check('créations : statut affiché pour chacune, jamais présentées comme clientes', (txt.match(/Maison (Burger|Tresses) (Restaurant |Salon de coiffure )?Concept de démonstration/g) || []).length === 4 && (txt.match(/Maison Bijou (Bijouterie )?Site en ligne, nom modifié/g) || []).length === 2 && !/réalisations? clients?/i.test(txt));
  check('CTA « Demander mon devis gratuit » : premier écran, offres, créations et formulaire ; WhatsApp à côté de chacun', (corps.match(/href="#demande">Demander mon devis gratuit</g) || []).length === 3 && /type="submit"[^>]*>Demander mon devis gratuit</.test(corps) && (corps.match(/>Écrire sur WhatsApp</g) || []).length === 4);
  check('aucun bouton de commande, aucune animation d\'ouverture, un seul h1', !/Commander|cn-loader/.test(corps) && (corps.match(/<h1/g) || []).length === 1);
  check('aucun tiret long, aucun champ à compléter, aucun médiateur annoncé', !/[—–]|\[À|\[à|médiateur/i.test(txt));
  check('page non indexée et absente du sitemap', /name="robots" content="noindex/.test(html) && !(await (await fetch(APP4 + '/sitemap.xml')).text()).includes('creation-site-internet'));
  check('pixel absent par défaut : ni script Meta, ni bandeau', !/connect\.facebook|cs-consent|cookies publicitaires/i.test(html));

  const lead = { name: 'Camille Martin', email: 'camille@exemple.fr', phone: '+33 6 00 00 00 00', profil: 'particulier', projet: 'une-page', message: '', service: 'Création de site internet' };
  await mock('/__reset'); await mock('/__mode', { mode: 'ok' });
  let r = await contact({ ...lead, utm: { utm_source: 'meta', utm_campaign: '<img src=x>', fbclid: 'IDENTIFIANT', utm_autre: 'INCONNU' } }, '10.9.0.1');
  let d = await deliveries();
  const mail = d[0]?.payload.html ?? '';
  check('particulier, sans message ni SIREN → 200 et un e-mail', r.status === 200 && d.length === 1, `(reçu ${r.status})`);
  check('e-mail : profil, projet, téléphone et UTM', ['Particulier', 'Un site d’une page', '+33 6 00 00 00 00', 'utm_source', 'meta'].every((x) => mail.includes(x)) && d[0]?.payload.subject.includes('(Particulier)'));
  check('sans demande de rappel : e-mail « ne pas appeler »', mail.includes('ne pas appeler'));
  check('UTM échappés ; fbclid et paramètres inconnus ignorés', mail.includes('&#60;img') && !/<img|IDENTIFIANT|INCONNU/.test(mail));
  r = await contact({ ...lead, profil: 'professionnel', phone: '', projet: 'sur-mesure' }, '10.9.0.2');
  d = await deliveries();
  check('professionnel sans téléphone ni UTM → 200', r.status === 200 && d.length === 2 && !d[1].payload.html.includes('utm_'));
  r = await contact({ ...lead, projet: 'refonte' }, '10.9.0.5');
  d = await deliveries();
  check('particulier, demande de refonte → 200 et un e-mail', r.status === 200 && d.length === 3 && d[2].payload.html.includes('La refonte d’un site existant') && d[2].payload.html.includes('Particulier'));
  const options = [...corps.matchAll(/<option value="([^"]+)"/g)].map((x) => x[1]);
  let recus = 0;
  for (const [i, projet] of options.entries()) recus += (await contact({ ...lead, projet }, `10.9.1.${i + 1}`)).status === 200 ? 1 : 0;
  check('particulier : chaque choix du formulaire est accepté par le serveur', options.length === 7 && recus === 7, JSON.stringify(options));
  for (const [nom, over] of [['profil inconnu', { profil: 'constructor' }], ['projet inconnu', { projet: '<b>' }], ['téléphone invalide', { phone: 'abc' }], ['e-mail invalide', { email: 'x' }]]) {
    r = await contact({ ...lead, ...over }, '10.9.0.3');
    check(`${nom} → 400, aucun envoi`, r.status === 400 && (await deliveries()).length === 10, `(reçu ${r.status})`);
  }
  r = await contact({ ...lead, phone: '', rappel: 'oui' }, '10.9.0.6');
  check('rappel demandé sans téléphone → 400, aucun envoi', r.status === 400 && (await deliveries()).length === 10, `(reçu ${r.status})`);
  r = await contact({ ...lead, rappel: 'oui' }, '10.9.0.7');
  const preuve = (await deliveries()).at(-1)?.payload.html ?? '';
  check('rappel demandé → e-mail avec date et texte de la case (preuve)', r.status === 200 && /Demandé le \d+/.test(preuve) && preuve.includes('Je demande à être rappelé par téléphone'));
  r = await contact({ name: 'A', email: 'a@exemple.fr', message: '' }, '10.9.0.4');
  check('formulaire classique : message toujours obligatoire', r.status === 400);
}

console.log('\n== Demandes de paiement Stripe (mode test, sans appel)');
{
  const { ECHEANCES, demande, verifieCle } = await import('../scripts/stripe-demande-paiement.mjs');
  const refuse = (fn) => { try { fn(); return false; } catch { return true; } };
  check('trois demandes de 156 € TTC, total 468 €', ECHEANCES.length === 3 && ECHEANCES.every((e) => e.centimes === 15600));
  const p = demande('D-2027-001', 2);
  check('carte seulement, lien à usage unique, source reconnue par le webhook, échéance et devis tracés', JSON.stringify(p.payment_method_types) === '["card"]' && p.restrictions.completed_sessions.limit === 1 && p.metadata.source === 'powamekka.com' && p.metadata.echeance === '2/3' && p.metadata.devis === 'D-2027-001');
  check('aucune carte enregistrée, aucun prélèvement, aucune facture Stripe', !/setup_future_usage|subscription|invoice_creation/.test(JSON.stringify(p)));
  check('clé réelle, clé vide, échéance ou devis invalide : refusés', [() => verifieCle('sk_' + 'live_x'), () => verifieCle(''), () => verifieCle(undefined), () => demande('D-2027-001', 4), () => demande('', 1)].every(refuse) && verifieCle('sk_test_x') === 'sk_test_x');
}

console.log('\n== Page Offres : boutons de commande');
{
  const html = await (await fetch(APP + '/offres')).text();
  const count = (needle) => html.split(needle).length - 1;
  check('17 boutons « Demander un devis » (3 projets et 14 prestations)', count('Demander un devis <') === 17, `(trouvés ${count('Demander un devis <')})`);
  check('8 boutons « Commander » (Landing page, Site vitrine, 6 prestations à la carte)', count('Commander <') === 8, `(trouvés ${count('Commander <')})`);
  const norm = (s) => s.replace(/[\s\u00a0\u202f]+/g, ' ');
  const text = norm(html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' '));
  check('ancienne maintenance à 229 € remplacée par une intervention ponctuelle sur devis', text.includes('Intervention technique ponctuelle') && !/Maintenance de site|229 €/.test(text));
  check('aucun prix affiché pour les projets sur devis (2 500, 5 000, 10 000 €)', !/2 500 €|5 000 €|10 000 €/.test(text) && count('Sur devis<') + count('Sur devis ') >= 17, `(« Sur devis » : ${count('Sur devis<')})`);
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((j) => j['@type'] === 'OfferCatalog');
  const ldPrices = (ld?.itemListElement ?? []).map((o) => o.price).filter(Boolean);
  check('balisage JSON-LD : seuls Landing page et Site vitrine ont un prix', JSON.stringify(ldPrices) === JSON.stringify(['149.00', '499.00']), JSON.stringify(ldPrices));
  const quoteLinks = [...html.matchAll(/href="(https:\/\/wa\.me\/33635097980\?text=[^"]+)"/g)].map((m) => decodeURIComponent(m[1].replace(/&amp;/g, '&').replace(/&#x27;/g, "'")));
  check('chaque offre sur devis a sa demande de devis WhatsApp pré-remplie', QUOTE_ONLY.every((id) => quoteLinks.some((l) => l.includes('demander un devis pour votre offre ' + names[id]))), JSON.stringify(quoteLinks.map((l) => l.slice(0, 120))));
}

console.log(`\n${pass} réussis, ${fail} échoués`);
process.exit(fail ? 1 : 0);
