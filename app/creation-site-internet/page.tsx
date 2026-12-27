import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Footer from '@/components/Footer';
import LeadForm from '@/components/acquisition/LeadForm';
import PixelConsent from '@/components/acquisition/PixelConsent';
import WhatsAppLink from '@/components/acquisition/WhatsAppLink';
import { ABONNEMENTS, CREATIONS, INCLUS, MOIS_INCLUS, NON_INCLUS, PRIX, RAPPEL_JOURS, STATUTS, creationSiteOpen, metaPixelId, type Creation } from '@/lib/acquisition';
import { LANDING_3_FOIS, LANDING_ECHEANCES } from '@/lib/echeances';
import { formatEuros } from '@/lib/pricing';
import '@/styles/creation-site.css';

const DESCRIPTION = `Un site internet d’une page à partir de ${PRIX.unePage.ttc} (${PRIX.unePage.ht}), pour les professionnels et les particuliers. Devis gratuit.`;

export const metadata: Metadata = {
  title: 'Création de site internet | Powamekka',
  description: DESCRIPTION,
  alternates: { canonical: '/creation-site-internet' },
  // Page de campagne, pas encore validée : hors des moteurs de recherche et du sitemap.
  robots: { index: false, follow: true },
  openGraph: {
    title: 'Création de site internet | Powamekka',
    description: DESCRIPTION,
    url: 'https://www.powamekka.com/creation-site-internet',
    type: 'website',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Powamekka' }],
  },
};

const CTA = 'Demander mon devis gratuit';

const ETAPES = [
  ['Vous décrivez votre projet', 'Le formulaire prend une minute. Nous revenons vers vous pour préciser votre besoin.'],
  ['Vous recevez un devis', 'Il détaille le contenu, le prix total, le délai et les conditions de paiement. Rien ne commence sans votre accord.'],
  ['Nous créons votre site', 'Vous fournissez vos textes et vos images. Vous relisez, nous ajustons, en deux séries de révisions.'],
  ['Votre site est en ligne', `L’hébergement est compris pendant ${MOIS_INCLUS} mois.`],
];

const QUESTIONS = [
  ['Faut-il avoir une entreprise ?', 'Non. Toutes ces prestations sont proposées aux professionnels et aux particuliers : site d’une page, site de plusieurs pages, refonte, boutique en ligne, système de réservation et développement web sur mesure. Les quatre dernières se chiffrent sur devis.'],
  ['Le prix peut-il augmenter ?', `${PRIX.unePage.ttc} est le prix de départ d’un site d’une page, avec le contenu décrit plus haut. Si votre projet demande davantage, le devis l’indique avant tout engagement.`],
  ['Comment fonctionne le paiement en 3 fois ?', `Pour le site d’une page à ${PRIX.unePage.ttc} : ${LANDING_3_FOIS}. Il n’y a ni frais ni intérêts. Votre site est en ligne et utilisable dès la livraison, avant le dernier paiement. Pour les autres projets, le devis précise les conditions de paiement.`],
  ['Que se passe-t-il après 12 mois ?', `Nous vous prévenons ${RAPPEL_JOURS} jours avant. Vous choisissez : ${ABONNEMENTS.map((a) => `${a.nom} à ${a.ttc} par mois`).join(', ')}, ou le transfert de votre site. L’abonnement est facultatif et sans engagement annuel. Il ne démarre qu’avec votre accord écrit et se résilie avec un préavis d’un mois.`],
  ['Et si je ne prends pas d’abonnement ?', 'Nous vous remettons les fichiers de votre site pour l’installer chez un autre hébergeur compatible. Votre nom de domaine est déjà à votre nom. L’hébergeur choisi et l’installation restent à votre charge ; nous pouvons nous occuper du transfert, sur devis. Sans abonnement ni transfert, le site ne peut pas rester en ligne.'],
  ['Que sont les modifications mineures de contenu ?', 'De petites retouches, par exemple un texte, une photo ou un horaire. La formule Maintenance et accompagnement en comprend une heure par mois. L’heure non utilisée n’est pas reportée. Une nouvelle page, une nouvelle fonctionnalité ou une refonte fait l’objet d’un devis.'],
  ['En combien de temps le site est-il prêt ?', 'Le délai est confirmé dans le devis. Il dépend du projet et de la réception de vos textes et de vos images.'],
];

/** Premier écran : trois métiers, une réalisation dominante. Le salon et le restaurant l'accompagnent sur téléphone. */
function Scene() {
  return (
    <div className="cs-scene">
      <div className="cs-cadre">
        <Image
          src="/creations/maison-bijou-ordinateur.jpg"
          alt="Boutique en ligne Maison Bijou, sur ordinateur"
          width={1440}
          height={1000}
          sizes="(max-width: 899px) 82vw, 50vw"
          loading="eager"
          decoding="sync"
          fetchPriority="high"
        />
      </div>
      {(['maison-tresses', 'maison-burger'] as const).map((slug) => (
        <div key={slug} className={`cs-mobile cs-${slug}`}>
          <Image
            src={`/creations/${slug}-mobile.jpg`}
            alt={slug === 'maison-tresses' ? 'Site du salon de coiffure Maison Tresses, sur téléphone' : 'Site du restaurant Maison Burger, sur téléphone'}
            width={585}
            height={1266}
            sizes="(max-width: 899px) 24vw, 14vw"
            loading="eager"
            decoding="sync"
          />
        </div>
      ))}
    </div>
  );
}

/** Rappel vers le formulaire, WhatsApp en second. */
function Appel({ children }: { children: string }) {
  return (
    <div className="cs-appel">
      <p>{children}</p>
      <div className="cs-actions">
        <a className="cs-btn" href="#demande">{CTA}</a>
        <WhatsAppLink className="cs-link">Écrire sur WhatsApp</WhatsAppLink>
      </div>
    </div>
  );
}

function Tableau({ creation }: { creation: Creation }) {
  const { nom, activite, slug } = creation;
  return (
    <div className="cs-tableau">
      <div className="cs-cadre">
        <Image
          src={`/creations/${slug}-ordinateur.jpg`}
          alt={`Accueil du site ${nom}, ${activite.toLowerCase()}, sur ordinateur`}
          width={1440}
          height={1000}
          sizes="(max-width: 899px) 90vw, 58vw"
        />
      </div>
      <div className="cs-mobile">
        <Image
          src={`/creations/${slug}-mobile.jpg`}
          alt={`Le même site sur téléphone`}
          width={585}
          height={1266}
          sizes="(max-width: 899px) 24vw, 14vw"
        />
      </div>
    </div>
  );
}

export default function CreationSitePage() {
  if (!creationSiteOpen()) notFound();
  const pixelId = metaPixelId();

  return (
    <div className="cs">
      <header className="cs-nuit">
        <div className="wrap cs-head">
          <Link className="brand" href="/">
            <Image src="/logo-mark-gold.png" alt="" width={25} height={27} />
            <span className="wm">POWAMEKKA</span>
          </Link>
          <a className="cs-link" href="#demande">Demander un devis</a>
        </div>
      </header>

      <main>
        <section className="cs-nuit cs-ouverture">
          <div className="wrap cs-hero">
            <div className="cs-hero-text">
              <h1>Votre site internet, à la hauteur de votre projet<span className="cs-point">.</span></h1>
              <p className="cs-price">
                <span className="cs-price-from">Site d’une page, à partir de</span>
                <strong>{PRIX.unePage.ttc}</strong>
                <span className="cs-price-ht">soit {PRIX.unePage.ht}</span>
              </p>
              <p className="cs-who">Pour les professionnels et les particuliers. Payable en 3 fois sans frais.</p>
              <div className="cs-actions">
                <a className="cs-btn" href="#demande">{CTA}</a>
                <WhatsAppLink className="cs-link">Écrire sur WhatsApp</WhatsAppLink>
              </div>
              <p className="cs-small">Sans engagement. Aucun paiement sur cette page.</p>
            </div>
            <figure>
              <Scene />
              <figcaption className="cs-cartel">
                {CREATIONS.map((c) => (
                  <span key={c.slug}><b>{c.nom}</b> {STATUTS[c.statut]}</span>
                ))}
                <span>Boutique, commande et rendez-vous en ligne : sur devis.</span>
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="cs-offre" id="offre">
          <div className="wrap">
            <h2>Ce que comprend le site à {PRIX.unePage.ttc}</h2>
            <div className="cs-colonnes">
              <div>
                <h3>Inclus</h3>
                <ul className="cs-inclus">{INCLUS.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
              <div>
                <h3>Non inclus</h3>
                <ul className="cs-exclus">{NON_INCLUS.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
            </div>
            <div className="cs-hebergement">
              <h3>Payable en 3 fois sans frais</h3>
              <p>
                {LANDING_ECHEANCES.length} × {formatEuros(LANDING_ECHEANCES[0].ttc)} : {LANDING_3_FOIS}. Cet échéancier
                est accordé directement par POWAMEKKA, sans organisme de crédit. Par carte ou par virement.
              </p>
            </div>
            <div className="cs-hebergement">
              <h3>Après les {MOIS_INCLUS} mois d’hébergement inclus</h3>
              <p>
                Deux abonnements au choix, pour les professionnels et les particuliers. Ils sont facultatifs et sans
                engagement annuel.
              </p>
              <div className="cs-formules">
                {ABONNEMENTS.map((a) => (
                  <div key={a.id}>
                    <h4>{a.nom}</h4>
                    <p className="cs-formule-prix"><strong>{a.ttc}</strong> par mois <span>soit {a.ht}</span></p>
                    <ul className="cs-inclus">{a.inclus.map((t) => <li key={t}>{t}</li>)}</ul>
                  </div>
                ))}
              </div>
              <p>
                Nous vous prévenons {RAPPEL_JOURS} jours avant la fin des {MOIS_INCLUS} mois. Aucun prélèvement sans votre
                accord préalable. La facturation est mensuelle et vous pouvez résilier à tout moment, avec un préavis
                d’un mois.
              </p>
              <h4>Vous ne souhaitez pas d’abonnement ?</h4>
              <p>
                Nous vous remettons les fichiers de votre site pour l’installer chez un autre hébergeur compatible, à
                votre charge. Nous pouvons aussi nous occuper du transfert, sur devis. Sans abonnement ni transfert, le
                site ne peut pas rester en ligne.
              </p>
            </div>
          </div>
        </section>

        <section className="wrap cs-plus">
          <h2>Votre projet demande plus qu’une page ?</h2>
          <p className="cs-plus-intro">Toutes ces prestations s’adressent aux professionnels et aux particuliers.</p>
          <dl>
            <div>
              <dt>Site de 3 à 5 pages</dt>
              <dd>Accueil, services, présentation, contact. Mêmes conditions d’hébergement.</dd>
              <dd className="cs-plus-prix">À partir de <strong>{PRIX.vitrine.ttc}</strong> <span>soit {PRIX.vitrine.ht}</span></dd>
            </div>
            <div>
              <dt>Refonte d’un site existant</dt>
              <dd>Votre site actuel, repris et modernisé.</dd>
              <dd className="cs-plus-prix">Sur devis</dd>
            </div>
            <div>
              <dt>Boutique et paiement en ligne</dt>
              <dd>Catalogue, panier, commande.</dd>
              <dd className="cs-plus-prix">Sur devis</dd>
            </div>
            <div>
              <dt>Réservation et rendez-vous</dt>
              <dd>Choix d’un créneau, confirmation.</dd>
              <dd className="cs-plus-prix">Sur devis</dd>
            </div>
            <div>
              <dt>Développement web sur mesure</dt>
              <dd>Espace client, connexion à vos outils.</dd>
              <dd className="cs-plus-prix">Sur devis</dd>
            </div>
          </dl>
          <Appel>Vous hésitez entre deux formules ? Décrivez votre projet, nous vous orientons.</Appel>
        </section>

        <section className="cs-galerie" id="creations">
          <div className="wrap">
            <h2>Des sites conçus par POWAMEKKA</h2>
            <p className="cs-intro">
              Chaque légende précise s’il s’agit d’un concept ou d’un site en ligne. Les noms affichés sont fictifs. Ces
              créations dépassent le site d’une page : leurs fonctions avancées se chiffrent sur devis.
            </p>
            {CREATIONS.map((c) => (
              <figure key={c.slug}>
                <Tableau creation={c} />
                <figcaption className="cs-cartel">
                  <b>{c.nom}</b>
                  <span>{c.activite}</span>
                  <span className="cs-statut">{STATUTS[c.statut]}</span>
                  <span>{c.surDevis} : sur devis</span>
                </figcaption>
              </figure>
            ))}
            <Appel>Le prochain site peut être le vôtre.</Appel>
          </div>
        </section>

        <section className="wrap cs-etapes">
          <h2>De votre demande à la mise en ligne</h2>
          <ol>
            {ETAPES.map(([titre, texte]) => (
              <li key={titre}>
                <h3>{titre}</h3>
                <p>{texte}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="cs-demande" id="demande">
          <div className="wrap">
            <div>
              <h2>Parlons de votre site.</h2>
              <p>Décrivez votre projet en quelques champs. Nous vous répondons avec un devis gratuit, sans engagement.</p>
              <p>
                Vous préférez écrire directement ? <WhatsAppLink>WhatsApp</WhatsAppLink> ou{' '}
                <a href="mailto:contact@powamekka.com">contact@powamekka.com</a>
              </p>
            </div>
            <LeadForm />
          </div>
        </section>

        <section className="wrap cs-questions">
          <h2>Avant de vous décider</h2>
          <div>
            {QUESTIONS.map(([q, r]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{r}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <Footer />
      {pixelId && <PixelConsent pixelId={pixelId} />}
    </div>
  );
}
