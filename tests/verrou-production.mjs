// Vérifie qu'un build de PRODUCTION garde les pages en vigueur et la page de campagne fermée.
// La politique de confidentialité a son propre verrou (DATE_CONFIDENTIALITE) : elle est publiée dans les deux cas.
//   VERCEL_ENV=production npm run build && VERCEL_ENV=production node_modules/.bin/next start -p 3195
//   APP_URL=http://127.0.0.1:3195 node tests/verrou-production.mjs            (ATTENDU=ouvert : après ouverture)
const APP = process.env.APP_URL || 'http://127.0.0.1:3195';
const ouvert = process.env.ATTENDU === 'ouvert';
const page = async (p) => {
  const r = await fetch(APP + p);
  const t = (await r.text()).replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ');
  return { status: r.status, t };
};
let ko = 0;
const check = (nom, ok) => { console.log(`  ${ok ? '✔' : '✘'} ${nom}`); if (!ok) ko++; };
const [camp, cgv, part, ml, pc, off, rouen] = await Promise.all(['/creation-site-internet', '/cgv', '/cgv-particuliers', '/mentions-legales', '/confidentialite', '/offres', '/agence-ia-rouen'].map(page));
check(`page de campagne : ${ouvert ? '200' : '404'}`, camp.status === (ouvert ? 200 : 404));
check(`CGV professionnelles : version ${ouvert ? '1.1' : '1.0'}`, cgv.t.includes(ouvert ? 'Version 1.1' : 'Version 1.0'));
check(`mentions légales : ${ouvert ? 'nouveau texte' : 'texte en vigueur'}`, ml.t.includes('Le site s\'adresse exclusivement aux professionnels') !== ouvert);
check('confidentialité : publiée, indépendante de la page de campagne', /Dernière mise à jour : \d/.test(pc.t) && pc.t.includes('Leads Center') && pc.t.includes('budget et délai souhaités'));
check(`prix de départ sur /offres : ${ouvert ? 'affichés' : 'absents'}`, off.t.includes('Dès 468 € TTC') === ouvert);
check(`/agence-ia-rouen : ${ouvert ? 'particuliers admis pour les sites' : 'inchangée'}`, rouen.t.includes('nous accompagnons aussi les particuliers') === ouvert);
check('aucun projet non publié visible', ![camp, cgv, ml, pc].some((x) => /Projet, non publié|non applicable/.test(x.t)));
check('CGV particuliers : 404 sans médiateur', part.status === 404);
process.exit(ko ? 1 : 0);
