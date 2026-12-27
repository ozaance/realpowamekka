/**
 * Textes de l'ouverture aux particuliers : CGV professionnelles 1.1, mentions légales et confidentialité.
 *
 * Confidentialité : publiée dès que `DATE_CONFIDENTIALITE` est renseignée (lib/publication.ts), indépendamment du reste.
 * CGV et mentions légales : PROJET À FAIRE VALIDER, affiché en production seulement quand `creationSiteOpen()` est vrai ;
 * d'ici là, le site sert les versions en vigueur de lib/legal.ts. Texte brut, sans balises.
 */
import { conditionsGenerales, mentionsLegales, politiqueConfidentialite, type LegalBlock, type LegalDocument, type LegalSection } from './legal';
import { HOSTING, formatEuros, toTTC } from './pricing';
import { LANDING_ECHEANCES } from './echeances';
import { CONTRATS_PARTICULIERS, DATE_CONFIDENTIALITE, DATE_PUBLICATION } from './publication';

const DATE = DATE_PUBLICATION ?? 'Projet, non publié';

/** Tant que sa date est vide, chaque texte s'annonce en tête comme un projet sans valeur contractuelle. */
function statut(doc: LegalDocument, date: string | null = DATE_PUBLICATION): LegalDocument {
  if (date) return doc;
  return {
    ...doc,
    kicker: 'Projet non applicable',
    lede: `Projet de texte non validé, non publié et non applicable. Seule la version en ligne sur www.powamekka.com est en vigueur. ${doc.lede}`,
  };
}

/** Remplace des sections par leur titre. Un titre introuvable arrête la construction : aucun oubli silencieux. */
function remplace(doc: LegalDocument, changes: Record<string, LegalBlock[] | LegalSection[]>): LegalSection[] {
  for (const title of Object.keys(changes)) {
    if (!doc.sections.some((s) => s.title === title)) throw new Error(`Section légale introuvable : ${title}`);
  }
  return doc.sections.flatMap((s) => {
    const c = changes[s.title];
    if (!c) return [s];
    const first = c[0];
    return typeof first === 'object' && 'title' in first ? (c as LegalSection[]) : [{ title: s.title, blocks: c as LegalBlock[] }];
  });
}
const blocs = (doc: LegalDocument, title: string) => doc.sections.find((s) => s.title === title)!.blocks;

/* ------------------------------------------------------------------ */
/* Mentions légales                                                    */
/* ------------------------------------------------------------------ */

const editeur = blocs(mentionsLegales, 'Éditeur du site');

export const mentionsLegalesOuverture: LegalDocument = statut({
  ...mentionsLegales,
  updated: DATE,
  sections: remplace(mentionsLegales, {
    'Éditeur du site': [
      ...editeur.slice(0, -1),
      "Le site s'adresse aux professionnels et aux particuliers. Les prestations destinées aux processus internes des entreprises, comme l'intelligence artificielle, l'automatisation, les audits et la formation, sont réservées aux professionnels.",
    ],
    'Conditions de vente': [
      "Les conditions générales de vente professionnelles sont consultables sur ce site et envoyées sur demande à contact@powamekka.com.",
      ...(CONTRATS_PARTICULIERS
        ? [
            "Les clients particuliers relèvent de conditions générales de vente distinctes, également consultables sur ce site.",
            `Médiateur de la consommation, pour les clients particuliers : ${CONTRATS_PARTICULIERS.mediateur.nom}, ${CONTRATS_PARTICULIERS.mediateur.adresse}, ${CONTRATS_PARTICULIERS.mediateur.site}.`,
          ]
        : [
            "Les particuliers peuvent demander un devis gratuit et sans engagement. Une demande de devis n'est pas une commande. Des conditions générales de vente propres aux particuliers leur sont remises avant tout contrat.",
          ]),
    ],
  }),
});

/* ------------------------------------------------------------------ */
/* Politique de confidentialité                                        */
/* ------------------------------------------------------------------ */

const PROSPECTS_12_MOIS =
  "12 mois à compter de la collecte ou du dernier échange venant de vous, si votre demande reste sans suite";

export const confidentialiteOuverture: LegalDocument = statut({
  ...politiqueConfidentialite,
  updated: DATE_CONFIDENTIALITE ?? 'Projet, non publié',
  sections: remplace(politiqueConfidentialite, {
    'Responsable du traitement': [
      blocs(politiqueConfidentialite, 'Responsable du traitement')[0],
      "Cette politique concerne les visiteurs du site, les prospects et les clients, professionnels ou particuliers.",
    ],
    'Données collectées, finalités et durées': [
      {
        list: [
          `Demande de devis, sur le site, par e-mail ou depuis un formulaire Facebook ou Instagram : selon le formulaire utilisé, nom et prénom, e-mail, téléphone, profil (particulier ou professionnel), type de projet, budget et délai souhaités, message, demande de rappel téléphonique et publicité d'origine (paramètres UTM dans l'adresse de la page). Finalité : répondre à votre demande, établir un devis et savoir quelles campagnes amènent des demandes. Conservation : ${PROSPECTS_12_MOIS}.`,
          `Formulaire de contact : nom, e-mail, message et service consulté, pour répondre à votre demande. Conservation : ${PROSPECTS_12_MOIS}.`,
          `Échange sur WhatsApp : ce que vous choisissez d'écrire, pour échanger avec vous. Conservation : ${PROSPECTS_12_MOIS}.`,
          "Commande et prestation : nom, coordonnées, entreprise et informations de facturation le cas échéant, devis, échanges et contenus transmis, pour exécuter le contrat. Conservation : 3 ans après la fin de la relation commerciale, hors pièces comptables.",
          "Paiements et facturation : échéances, règlements, factures et relances, pour suivre les paiements et respecter nos obligations comptables. Conservation : 10 ans pour les pièces comptables.",
          "Sécurité du site : adresse IP et données techniques de connexion, pour prévenir les abus. La limitation de débit garde l'adresse IP quelques minutes, en mémoire. Les journaux de l'hébergeur suivent sa propre politique.",
        ],
      },
      "Votre nom et votre e-mail sont nécessaires pour vous répondre, votre téléphone l'est aussi si vous demandez à être rappelé. Sans ces informations, nous ne pouvons pas traiter votre demande. Les champs signalés comme facultatifs le sont réellement.",
      "POWAMEKKA ne vend pas vos données et ne les transmet pas à des tiers pour leur propre publicité.",
    ],
    'Prospection commerciale auprès des professionnels': [
      {
        title: 'Formulaire instantané sur Facebook et Instagram',
        blocks: [
          "Nos publicités peuvent ouvrir un formulaire affiché directement dans Facebook ou Instagram. Rien ne nous est transmis avant que vous l'envoyiez.",
          {
            list: [
              "Données : nom et prénom, e-mail, téléphone, profil (particulier ou professionnel), type de projet, budget et délai souhaités, souhait d'être rappelé, date de la demande et publicité d'origine.",
              "Finalité : répondre à votre demande et établir un devis gratuit, sans engagement. Ces réponses ne servent pas à vous envoyer d'autres publicités.",
              "Où elles arrivent : l'espace Prospects (Leads Center) de notre page Meta, le tableau de suivi interne de POWAMEKKA, puis notre boîte contact@powamekka.com pour les échanges.",
              "Accès : le responsable de POWAMEKKA et, le cas échéant, les personnes qu'il autorise expressément.",
              `Conservation : ${PROSPECTS_12_MOIS}.`,
            ],
          },
          "Rôle de chacun : POWAMEKKA est responsable de l'utilisation qu'elle fait de vos réponses. Meta Platforms Ireland Limited fournit le formulaire et l'espace Prospects, et traite aussi des données pour ses propres besoins, sous sa responsabilité et selon sa politique de confidentialité (www.facebook.com/privacy/policy). Pour ces traitements, vos droits s'exercent auprès de Meta.",
          "Suppression : à la fin de la conservation, ou à votre demande, nous supprimons vos réponses de notre tableau de suivi et de notre boîte e-mail, sauf les exceptions décrites plus bas, ainsi que de l'espace Prospects dans la mesure où Meta le permet. POWAMEKKA ne peut ni supprimer ni contrôler les données que Meta conserve pour ses propres besoins, dans ses systèmes ou ses sauvegardes : adressez cette demande directement à Meta.",
          "Vous pouvez faire la même demande sans passer par Meta, sur notre site ou par e-mail.",
        ],
      },
      {
        title: 'Rappel téléphonique',
        blocks: [
          "Nous vous appelons au sujet de votre projet seulement si vous l'avez demandé explicitement, dans le formulaire ou par écrit. Sinon, nous vous répondons par e-mail.",
          "Nous gardons la preuve de cette demande (date, formulaire et réponse) pendant 3 ans à compter de son recueil. Vous pouvez y renoncer à tout moment en écrivant à contact@powamekka.com.",
        ],
      },
      {
        title: 'Bases légales',
        blocks: [
          {
            list: [
              "Demandes de devis et de contact, si vous agissez pour vous-même (particulier ou entrepreneur individuel) : mesures prises à votre demande avant un contrat (article 6.1.b du RGPD).",
              "Demandes de devis et de contact, si vous représentez une entreprise ou un autre organisme : notre intérêt légitime à répondre à cette demande et à échanger avec son interlocuteur (article 6.1.f). Vous pouvez vous y opposer.",
              "Rappel téléphonique : votre consentement, donné par votre demande expresse et que vous pouvez retirer (article 6.1.a).",
              "Commande, prestation et suivi des paiements : exécution du contrat conclu avec vous (article 6.1.b) ou, si le contrat est conclu avec l'organisme que vous représentez, notre intérêt légitime à l'exécuter (article 6.1.f).",
              "Factures et pièces comptables : obligation légale (article 6.1.c).",
              "Origine des demandes, sécurité du site et défense de nos droits : intérêt légitime (article 6.1.f).",
            ],
          },
        ],
      },
      {
        title: 'Fin de conservation et exceptions',
        blocks: [
          "À la fin de ces durées, les données sont supprimées. Certaines sont gardées plus longtemps, séparément et pour ce seul usage : pièces exigées par la loi, preuve d'une demande de rappel ou d'un consentement, éléments utiles en cas de litige, et informations minimales permettant de respecter une opposition, pendant au moins 3 ans.",
        ],
      },
      {
        title: 'Prospection commerciale auprès des professionnels',
        blocks: blocs(politiqueConfidentialite, 'Prospection commerciale auprès des professionnels').map((b) =>
          typeof b === 'string'
            ? b
            : { list: b.list.map((i) => (i.startsWith('Conservation :') ? 'Conservation : 12 mois après la collecte ou le dernier échange émanant du prospect.' : i)) },
        ),
      },
      {
        title: 'Prospection commerciale auprès des particuliers',
        blocks: [
          "Une demande de devis ne vous inscrit à aucune liste d'envoi. POWAMEKKA n'adresse pas de prospection électronique aux particuliers sans leur consentement préalable.",
        ],
      },
    ],
    'Destinataires et sous-traitants': [
      "Vos données ne sont accessibles qu'à l'éditeur, aux personnes qu'il autorise expressément et aux prestataires suivants, dans la limite de leur mission :",
      {
        list: [
          "Vercel Inc. : hébergement du site et mesure d'audience (Vercel Web Analytics) ;",
          'Resend : envoi des e-mails du site (demandes de contact, notifications de commande) ;',
          'Namecheap (Private Email) : boîte contact@powamekka.com, gestion des échanges commerciaux et envoi des e-mails de prospection ;',
          'Meta Platforms Ireland Limited : formulaire instantané et espace Prospects, si vous répondez à une publicité ; WhatsApp, si vous choisissez ce canal ;',
          'Mollie B.V. : paiement par carte ;',
          "Stripe : solution de paiement prévue, pas encore active. Aucun paiement n'est actuellement traité par Stripe ;",
          'Les établissements bancaires, pour les virements.',
        ],
      },
    ],
    "Transferts hors de l'Union européenne": [
      ...blocs(politiqueConfidentialite, "Transferts hors de l'Union européenne"),
      "Meta Platforms Ireland Limited est établie en Irlande et peut transférer des données à Meta Platforms, Inc., aux États-Unis. Meta déclare s'appuyer sur le cadre de protection des données UE-États-Unis.",
      "Vous pouvez obtenir des précisions sur ces garanties en écrivant à contact@powamekka.com.",
    ],
    'Stockage dans le navigateur': [
      blocs(politiqueConfidentialite, 'Stockage dans le navigateur')[0],
      'Les pages de paiement de Mollie sont régies par la politique de Mollie.',
    ],
    'Vos droits': [
      "Vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation, d'opposition et de portabilité de vos données. Vous pouvez retirer un consentement à tout moment et définir des directives sur le sort de vos données après votre décès. Écrivez à contact@powamekka.com : nous répondons dans un délai d'un mois.",
      'Vous pouvez aussi adresser une réclamation à la CNIL (www.cnil.fr).',
    ],
    Sécurité: [
      "Les échanges avec le site sont chiffrés (HTTPS). Aucune donnée bancaire ne transite par ce site : les paiements par carte sont traités par Mollie. Sur la page de confirmation de commande, votre adresse e-mail n'est affichée que partiellement.",
    ],
  }),
}, DATE_CONFIDENTIALITE);

/* ------------------------------------------------------------------ */
/* CGV professionnelles, version 1.1                                   */
/* ------------------------------------------------------------------ */

const formule = (id: string) => {
  const p = HOSTING.plans.find((x) => x.id === id)!;
  return `${p.name}, ${formatEuros(p.monthlyHT)} HT par mois (${formatEuros(toTTC(p.monthlyHT))} TTC)`;
};
const suite = (ancien: string, numero: number): Record<string, LegalSection[]> => ({
  [ancien]: [{ title: ancien.replace(/^Article \d+/, `Article ${numero}`), blocks: blocs(conditionsGenerales, ancien) }],
});

export const CGV_PRO_OUVERTURE_VERSION = '1.1';

export const cgvProOuverture: LegalDocument = statut({
  ...conditionsGenerales,
  title: 'Conditions générales de vente professionnelles',
  updated: DATE,
  sections: remplace(conditionsGenerales, {
    'Article 1. Objet et clientèle': [
      `Version ${CGV_PRO_OUVERTURE_VERSION}. Entrée en vigueur : ${DATE}.`,
      blocs(conditionsGenerales, 'Article 1. Objet et clientèle')[1],
      "Elles s'appliquent aux clients professionnels agissant pour les besoins de leur activité (« le Client ») et immatriculés en France. Les clients particuliers relèvent des conditions générales de vente aux particuliers.",
      "Toute commande ou acceptation de devis implique l'acceptation des présentes CGV, dans la version en vigueur à cette date. Elles sont communiquées à tout professionnel qui en fait la demande. Les contrats conclus avant leur entrée en vigueur gardent leurs propres conditions.",
    ],
    'Article 2. Prestations': [
      "POWAMEKKA propose des sites web (landing page, c'est-à-dire un site d'une page, site vitrine, refonte, boutique en ligne, système de réservation), des projets sur mesure (développement web, prototype MVP, application SaaS) et des prestations à la carte (audits, SEO, automatisation, formation, intervention technique ponctuelle, entre autres).",
      blocs(conditionsGenerales, 'Article 2. Prestations')[1],
    ],
    'Article 6. Paiement': [
      "Les paiements s'effectuent par carte bancaire, au moyen d'un lien de paiement sécurisé, ou par virement bancaire. POWAMEKKA n'a jamais accès aux données de carte du Client. Aucun prélèvement automatique n'est mis en place sans son accord.",
      `Landing page : le prix de départ de ${formatEuros(LANDING_ECHEANCES.reduce((t, e) => t + e.ttc, 0))} TTC est payable en trois fois, sans frais ni intérêts :`,
      { list: LANDING_ECHEANCES.map((e) => `${formatEuros(e.ttc)} TTC ${e.due}`) },
      "Si le devis retient un autre prix, il indique le montant de chaque échéance. Cet échéancier est accordé directement par POWAMEKKA, sans organisme de financement. La livraison est définie à l'article 10.",
      "Autres prestations : l'échéancier est indiqué dans le devis. Sauf mention contraire du devis, leur dernier paiement est exigible avant la mise en production et la remise des accès définitifs.",
      "Chaque règlement est rattaché à une facture. Les factures sont émises dans le respect de la réglementation applicable, y compris le calendrier de la facturation électronique.",
      "Toute échéance est payable à la date indiquée sur la facture. Tout retard de paiement entraîne de plein droit, sans rappel préalable, des pénalités de retard au taux de trois fois le taux d'intérêt légal, ainsi qu'une indemnité forfaitaire de 40 euros pour frais de recouvrement.",
      "En cas d'impayé, POWAMEKKA adresse une première relance, puis une seconde relance écrite, et si nécessaire une mise en demeure. Le site n'est ni suspendu ni supprimé automatiquement.",
    ],
    'Article 7. Délais': [
      blocs(conditionsGenerales, 'Article 7. Délais')[0],
      "Lorsque le Client tarde à fournir les contenus, accès, informations ou validations nécessaires, le calendrier est ajusté en proportion de ce retard et le Client en est informé par écrit.",
    ],
    'Article 9. Révisions': [
      ...blocs(conditionsGenerales, 'Article 9. Révisions'),
      "Après chaque présentation du site, le Client dispose de sept jours ouvrés pour transmettre ses observations. Sans réponse, POWAMEKKA lui adresse une relance écrite. Le silence du Client ne vaut pas validation ; il peut entraîner un ajustement du calendrier.",
    ],
    'Article 10. Mise en production et remise des éléments': [
      {
        title: 'Article 10. Livraison et mise en ligne',
        blocks: [
          "La livraison est la remise effective d'un site fonctionnel et conforme au devis, après sa présentation au Client et la réalisation des corrections prévues au contrat. Sa date est constatée par écrit, par e-mail ou sur un bon de livraison.",
          "Pour la Landing page, le site est mis en ligne et utilisable dès la livraison. La troisième échéance, due 30 jours plus tard, n'en limite pas l'usage pendant ce délai.",
          "Pour les autres prestations, sauf mention contraire du devis, la mise en production a lieu après la validation finale du Client et l'encaissement du dernier paiement.",
          "Les autres éléments prévus au contrat sont remis au Client dans un délai de 15 jours ouvrés après le règlement des sommes dues. Le nom de domaine est enregistré au nom du Client dès le départ.",
        ],
      },
    ],
    'Article 11. Propriété intellectuelle': [
      "Dès la livraison, le Client est autorisé à utiliser le site pour les besoins de son activité, dans l'attente du paiement des échéances restantes.",
      "Au paiement intégral du prix, POWAMEKKA cède au Client les droits patrimoniaux d'auteur cessibles sur les créations originales réalisées spécifiquement pour lui : droits de reproduction, de représentation, d'adaptation et de modification, pour les besoins de l'activité du Client, pour le monde entier et pour la durée légale de protection des droits d'auteur. Jusqu'à ce paiement, POWAMEKKA reste titulaire de ces droits.",
      "Le Client conserve ses droits sur les contenus qu'il fournit : textes, logos, images et données.",
      blocs(conditionsGenerales, 'Article 11. Propriété intellectuelle')[1],
    ],
    'Article 12. Prestations à la carte et maintenance ponctuelle': [
      {
        title: 'Article 12. Prestations à la carte et intervention technique ponctuelle',
        blocks: [
          "Chaque prestation à la carte porte sur le périmètre décrit sur la page Offres ou dans le devis. L'intervention technique ponctuelle (correction, mise à jour ou dépannage) est réalisée sur devis. Elle est distincte des abonnements de l'article 13.",
        ],
      },
    ],
    'Article 13. Hébergement et abonnement': [
      {
        title: 'Article 13. Hébergement et abonnements',
        blocks: [
          "La Landing page et le Site vitrine comprennent 12 mois d'hébergement. À partir du 13e mois, le Client peut souscrire l'un des deux abonnements suivants :",
          {
            list: [
              `${formule('essentiel')} : hébergement du site, certificat SSL, surveillance de la disponibilité et sauvegarde hebdomadaire conservée 30 jours.`,
              `${formule('maintenance')} : toutes les prestations de l'Hébergement essentiel, maintenance technique, mises à jour de sécurité, assistance technique les jours ouvrés, une heure de modifications mineures par mois et un échange personnalisé de 30 minutes par trimestre, à distance.`,
            ],
          },
          "Pour les boutiques en ligne et les systèmes de réservation, une sauvegarde quotidienne est prévue au devis, qui en précise le contenu et le prix.",
          "Les abonnements sont facultatifs, sans engagement annuel et facturés chaque mois. Aucun abonnement n'est facturé sans l'accord écrit préalable du Client, dont le silence ne vaut jamais acceptation. Chaque partie peut résilier avec un préavis d'un mois.",
          "Une modification mineure est une retouche de contenu existant (texte, photo, horaire). Le temps non utilisé dans le mois n'est pas reporté. Sont exclus : les nouvelles pages et fonctionnalités, les refontes, les licences, les noms de domaine et les consommations d'API.",
          "Le Client est informé par écrit 60 jours avant la fin des 12 mois. S'il ne souscrit pas d'abonnement, il reçoit les fichiers du site pour l'installer chez un autre hébergeur compatible, à sa charge ; l'assistance au transfert fait l'objet d'un devis. Sans abonnement ni transfert, le site ne peut pas rester en ligne.",
        ],
      },
      {
        title: 'Article 14. Annulation',
        blocks: [
          "Le Client peut annuler sa commande par écrit. Avant le début des travaux, les sommes versées sont remboursées, déduction faite des frais engagés pour lui et justifiés.",
          "Après le début des travaux, POWAMEKKA facture le travail effectivement réalisé, en proportion du prix convenu, et les frais justifiés. Le trop-perçu est remboursé. Aucune pénalité forfaitaire d'annulation n'est appliquée.",
        ],
      },
    ],
    ...suite('Article 14. Responsabilité', 15),
    ...suite('Article 15. Données personnelles', 16),
    ...suite('Article 16. Confidentialité et références', 17),
    ...suite('Article 17. Droit applicable et litiges', 18),
  }),
});
