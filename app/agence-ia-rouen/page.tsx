import { creationSiteOpen } from '@/lib/publication';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { breadcrumbJsonLd, jsonLdScript, serviceJsonLd } from '@/lib/schema';
import type { Metadata } from 'next';

/**
 * Page locale unique : « IA à Rouen ».
 *
 * Powamekka exerce son activité à Rouen ; l'accompagnement se fait uniquement
 * à distance. Aucun rendez-vous sur place ni local ouvert au public n'est
 * promis, et aucun balisage de commerce local avec adresse n'est ajouté
 * (seulement un `Service` dont la zone desservie inclut Rouen).
 * Voir seo/strategie.md, cluster 6.
 */

const PATH = '/agence-ia-rouen';
const TITLE = 'Agence IA à Rouen : automatisation pour PME | Powamekka';
const DESCRIPTION =
  "Agence IA à Rouen pour les PME du BTP et des services : devis, relances, tri des demandes. Accompagnement à distance, de l'audit à la formation.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: {
    type: 'website',
    url: PATH,
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'Powamekka : IA à Rouen' }],
  },
};

const WA = `https://wa.me/33635097980?text=${encodeURIComponent(
  "Bonjour, je dirige une entreprise et je souhaite un premier échange au sujet de l'IA.",
)}`;

const usages = [
  {
    title: 'Devis et documents',
    desc: "Préparer un premier jet de devis, de bon de commande ou de rapport d'intervention à partir de vos modèles et de vos données. Vous relisez, vous validez, vous envoyez.",
  },
  {
    title: 'Relances',
    desc: "Les devis restés sans réponse et les factures en attente sont relancés au bon moment, avec un message adapté, sans tenir de tableau à la main.",
  },
  {
    title: 'Demandes entrantes',
    desc: "E-mails, formulaires, messages : l'IA les trie, les résume et prépare une réponse pour les demandes courantes. Les cas qui demandent votre jugement vous reviennent.",
  },
  {
    title: 'Suivi et tableaux de bord',
    desc: "Les informations dispersées entre plusieurs outils sont rassemblées dans une vue claire : devis en cours, chantiers ou dossiers ouverts, charge de l'équipe.",
  },
];

const etapes = [
  {
    no: '01',
    title: 'Premier échange',
    desc: "Un appel ou une visioconférence pour comprendre votre activité et ce qui vous fait perdre du temps. Gratuit et sans engagement.",
  },
  {
    no: '02',
    title: 'Audit',
    desc: "Nous analysons vos tâches, vos outils et vos données, puis nous classons les automatisations possibles par ordre d'impact.",
    href: '/services/audit',
    label: "l'audit stratégique",
  },
  {
    no: '03',
    title: 'Mise en place',
    desc: "Nous déployons les automatisations retenues et nous relions vos outils entre eux, une étape à la fois, sur vos processus réels.",
    href: '/services/systemes',
    label: 'les systèmes digitaux',
  },
  {
    no: '04',
    title: 'Formation',
    desc: "Vos équipes apprennent à utiliser les outils déployés chez elles, à partir de leurs propres cas, pour que l'usage tienne dans la durée.",
    href: '/services/formation',
    label: 'la formation',
  },
];

const chantier = [
  {
    title: 'Ce que nous regardons d\'abord',
    desc: "Où sont vos devis aujourd'hui (logiciel, tableur, dossier partagé), qui les envoie, et comment vous savez qu'un devis est accepté, refusé ou resté sans réponse. Sans cette information fiable, aucune relance automatique ne fonctionne.",
  },
  {
    title: 'Ce qui est automatisé',
    desc: "Le repérage des devis restés sans réponse après le délai que vous fixez, la préparation d'un message de relance adapté au client et au montant, puis l'envoi ou la mise en attente de validation selon votre choix.",
  },
  {
    title: 'Ce qui reste entre vos mains',
    desc: "Le ton des messages, la décision de relancer ou non un client sensible, la négociation et tout ce qui touche au prix. L'outil prépare, vous gardez la main sur la relation commerciale.",
  },
  {
    title: 'Comment juger le résultat',
    desc: "Avant de lancer, nous notons avec vous la façon dont les devis sont suivis aujourd'hui. Quelques semaines après, vous comparez sur vos propres chiffres : devis relancés, réponses obtenues, temps passé. C'est cette comparaison qui décide de la suite.",
  },
];

// Questions utiles à une PME pour comparer des prestataires en IA, quels
// qu'ils soient. Aucun concurrent nommé, aucun chiffre.
const questionsChoix = [
  {
    title: 'Sur quelle tâche précise commencez-vous ?',
    desc: "Un prestataire sérieux part d'une tâche identifiée chez vous (devis, relances, tri des demandes), pas d'un outil à vendre. S'il ne peut pas nommer le premier chantier après avoir écouté votre activité, la mission risque de rester abstraite.",
  },
  {
    title: 'Avec quels outils allez-vous travailler ?',
    desc: "Demandez si la solution s'appuie sur les logiciels que vous utilisez déjà ou si elle impose de tout changer. Demandez aussi ce qui se passe si l'un de ces outils change ses conditions ou ses tarifs.",
  },
  {
    title: 'Où vont mes données, et qui y a accès ?',
    desc: "Devis, coordonnées de clients, échanges par e-mail : ces informations passent par les outils d'IA. Vous devez savoir quels services les traitent, ce qui est conservé, et comment retirer les accès à la fin de la mission.",
  },
  {
    title: 'Qui relit avant que quelque chose parte chez un client ?',
    desc: "Une automatisation qui envoie seule un message ou un devis doit pouvoir être mise en pause. Faites préciser ce qui part automatiquement, ce qui attend votre validation, et comment vous corrigez une erreur.",
  },
  {
    title: 'Comment saurai-je si cela fonctionne ?',
    desc: "Méfiez-vous d'un gain promis à l'avance. La bonne réponse est une méthode : noter la situation de départ sur vos propres chiffres, puis comparer après quelques semaines d'usage.",
  },
  {
    title: 'Que se passe-t-il à la fin de la mission ?',
    desc: "Vos équipes doivent pouvoir utiliser et ajuster ce qui a été mis en place sans dépendre du prestataire pour chaque modification. Demandez quelle documentation et quelle formation sont prévues.",
  },
];

// Usages propres aux entreprises de services (le BTP est déjà couvert plus
// haut et dans l'article dédié). Aucun cas client, aucun chiffre.
const usagesServices = [
  {
    title: 'Comptes rendus de réunion',
    desc: "À partir de vos notes ou de l'enregistrement d'une visioconférence, avec l'accord des participants, l'IA prépare un compte rendu : décisions prises, actions à mener, qui s'en charge. La personne qui a animé la réunion relit avant l'envoi.",
  },
  {
    title: 'Propositions commerciales',
    desc: "Un premier jet de proposition est assemblé à partir de vos modèles, de vos offres et des échanges avec le prospect. Vous gardez la main sur le prix, le périmètre et le ton.",
  },
  {
    title: 'Pièces à réunir pour un nouveau client',
    desc: "Liste des documents à demander, relance des pièces manquantes, rangement dans le bon dossier : le démarrage d'un dossier client suit une logique stable, qui s'automatise bien.",
  },
  {
    title: 'Questions récurrentes des clients',
    desc: "Une base de réponses que vous avez validées sert à préparer les réponses aux questions qui reviennent : délais, documents attendus, étapes d'un dossier. Les demandes qui engagent votre conseil vous sont transmises.",
  },
];

const faq = [
  {
    question: 'Faut-il être installé à Rouen pour travailler avec Powamekka ?',
    answer:
      "Non. Powamekka exerce son activité à Rouen et accompagne des entreprises partout en France. Comme tout l'accompagnement se fait à distance, votre localisation ne change rien au déroulé de la mission.",
  },
  {
    question: 'Les rendez-vous se font-ils dans vos locaux ou dans les nôtres ?',
    answer:
      "Ni l'un ni l'autre. L'accompagnement se fait uniquement à distance : visioconférence, téléphone, e-mail et partage de documents en ligne. Nous ne recevons pas de public et nous ne nous déplaçons pas dans les entreprises.",
  },
  {
    question: 'Travaillez-vous avec les particuliers ?',
    answer:
      creationSiteOpen()
        ? "Pour l'IA, l'automatisation, les audits et la formation, nous travaillons exclusivement avec des professionnels. Pour la création, la refonte ou le développement d'un site internet, une boutique en ligne ou un système de réservation, nous accompagnons aussi les particuliers."
        : "Non. Powamekka travaille exclusivement avec des professionnels : entreprises, artisans et indépendants. Le BTP et les entreprises de services sont nos priorités, sans exclure les autres secteurs.",
  },
  {
    question: "Faut-il des compétences techniques pour intégrer l'IA dans son entreprise ?",
    answer:
      "Non. Les outils sont conçus pour être utilisés par vos équipes, pas par des développeurs. La formation fait partie de la mission et porte sur les outils réellement déployés chez vous.",
  },
  {
    question: 'Faut-il changer de logiciel pour automatiser ?',
    answer:
      "Pas nécessairement. Nous partons des outils que vous utilisez déjà (messagerie, tableur, logiciel de devis ou de gestion) et nous les relions entre eux. Un changement d'outil n'est proposé que si l'audit montre que l'outil actuel bloque l'automatisation.",
  },
  {
    question: "L'IA va-t-elle remplacer une partie de mon équipe ?",
    answer:
      "Ce n'est pas l'objectif. L'IA prend en charge des tâches répétitives : préparer un document, trier un message, relancer un devis. Les décisions, la relation avec les clients et le savoir-faire métier restent entre les mains de vos équipes, qui gagnent du temps pour s'y consacrer.",
  },
  {
    question: 'Combien coûte un accompagnement en IA ?',
    answer:
      "Chaque projet fait l'objet d'un devis établi après un premier échange, en fonction des tâches à automatiser, des outils déjà en place et du volume à traiter. Le premier échange est gratuit et sans engagement.",
  },
  {
    question: 'Par quoi commencer ?',
    answer:
      "Par une tâche qui revient chaque semaine et suit toujours la même logique : la rédaction des devis, les relances ou le tri des demandes. L'audit sert à identifier les deux ou trois tâches qui coûtent le plus de temps chez vous et à les traiter dans l'ordre.",
  },
];

const serviceSchema = {
  ...serviceJsonLd({
    name: 'Conseil en intelligence artificielle pour PME à Rouen',
    description: DESCRIPTION,
    url: PATH,
    serviceType: 'Conseil en intelligence artificielle',
  }),
  // Zone desservie seulement : aucune adresse, aucun commerce local.
  areaServed: [
    { '@type': 'City', name: 'Rouen' },
    { '@type': 'Country', name: 'France' },
  ],
};

const breadcrumbSchema = breadcrumbJsonLd([
  { name: 'Accueil', url: '/' },
  { name: 'IA à Rouen', url: PATH },
]);

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: { '@type': 'Answer', text: item.answer },
  })),
};

const mono = {
  fontFamily: 'var(--font-mono)',
  fontSize: 11,
  letterSpacing: '0.16em',
  textTransform: 'uppercase' as const,
  color: 'var(--ink-dim)',
};

const section = { padding: 'clamp(60px,10vh,120px) 0', borderBottom: '1px solid var(--line)' };

const h2Style = {
  fontFamily: 'var(--font-display)',
  fontSize: 'clamp(26px,3vw,40px)',
  fontWeight: 400,
  color: 'var(--ink)',
  lineHeight: 1.15,
  marginBottom: 24,
  maxWidth: '22ch',
};

const body = { fontSize: 15, lineHeight: 1.75, color: 'var(--ink-dim)', maxWidth: '62ch' };

const link = { color: 'var(--gold)' };

export default function AgenceIARouenPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript([serviceSchema, breadcrumbSchema, faqSchema]) }}
      />
      <Navbar />
      <main>
        {/* HERO */}
        <section style={{ borderBottom: '1px solid var(--line)', paddingTop: 'clamp(80px,13vh,150px)', paddingBottom: 'clamp(60px,10vh,120px)' }}>
          <div className="wrap">
            <p style={{ ...mono, color: 'var(--gold)', letterSpacing: '0.18em', marginBottom: 20 }}>IA à Rouen</p>
            <h1 className="display" style={{ maxWidth: '16ch', marginBottom: 28 }}>
              Agence IA à Rouen pour les PME.
            </h1>
            <p className="lede" style={{ maxWidth: '48ch' }}>
              Devis, relances, tri des demandes, suivi : nous mettons l&apos;intelligence artificielle au service
              des tâches qui prennent du temps à votre entreprise, sans changer votre façon de travailler.
            </p>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 40 }}>
              <a href={WA} target="_blank" rel="noopener noreferrer" className="btn" style={{ borderRadius: 18 }}>
                Demander un premier échange <span className="ar">→</span>
              </a>
              <a
                href="mailto:contact@powamekka.com"
                style={{ borderRadius: 18, border: '1px solid var(--ink)', padding: '12px 24px', fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', textDecoration: 'none', color: 'var(--ink)', display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                contact@powamekka.com
              </a>
            </div>
          </div>
        </section>

        {/* À DISTANCE */}
        <section style={section}>
          <div className="wrap split split-16" style={{ display: 'grid', gap: 'clamp(30px,6vw,80px)', alignItems: 'start' }}>
            <p style={mono}>Comment nous travaillons</p>
            <div>
              <h2 style={h2Style}>Une activité à Rouen, un accompagnement à distance.</h2>
              <p style={{ ...body, marginBottom: 18 }}>
                Powamekka exerce son activité à Rouen. Les missions se déroulent entièrement à distance : les
                échanges ont lieu en visioconférence, par téléphone et par écrit, et les documents comme les accès
                se partagent en ligne. Il n&apos;y a pas de rendez-vous sur place ni de local ouvert au public.
              </p>
              <p style={body}>
                Pour vous, cela veut dire des échanges courts, calés sur votre agenda plutôt que sur un temps de
                trajet, et un travail fait directement dans les outils que vous utilisez déjà. Une entreprise de
                l&apos;agglomération rouennaise et une entreprise installée ailleurs en France suivent exactement le
                même déroulé.
              </p>
            </div>
          </div>
        </section>

        {/* USAGES */}
        <section style={section}>
          <div className="wrap">
            <p style={{ ...mono, marginBottom: 20 }}>Ce que l&apos;IA prend en charge</p>
            <h2 style={h2Style}>Ce que l&apos;IA peut faire pour une PME, concrètement.</h2>
            <p style={{ ...body, marginBottom: 48 }}>
              L&apos;IA est utile quand elle s&apos;applique à une tâche précise, qui revient souvent et suit une
              logique stable. Voici les usages par lesquels nous commençons le plus souvent. Le détail figure sur la
              page <Link href="/services/ia" style={link}>IA &amp; automatisation</Link>.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(280px, 100%), 1fr))', gap: 1, background: 'var(--line)', border: '1px solid var(--line)' }}>
              {usages.map((u, i) => (
                <div key={u.title} style={{ background: 'var(--paper)', padding: 'clamp(28px,3vw,42px)', display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--gold)', letterSpacing: '0.1em' }}>0{i + 1}</span>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(20px,1.9vw,26px)', fontWeight: 400, color: 'var(--ink)', lineHeight: 1.2 }}>{u.title}</h3>
                  <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--ink-dim)' }}>{u.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CHANTIER TYPE */}
        <section style={section}>
          <div className="wrap split split-16" style={{ display: 'grid', gap: 'clamp(30px,6vw,80px)', alignItems: 'start' }}>
            <p style={mono}>Un premier chantier type</p>
            <div>
              <h2 style={h2Style}>Exemple : automatiser la relance des devis.</h2>
              <p style={{ ...body, marginBottom: 32 }}>
                La relance des devis est souvent le premier chantier d&apos;une PME, parce que la tâche revient chaque
                semaine, suit toujours la même logique et se mesure facilement. Voici comment il se déroule, sans
                promesse de résultat chiffré : le gain dépend de votre volume de devis et de la façon dont ils sont
                suivis aujourd&apos;hui.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(22px,2.4vw,30px)' }}>
                {chantier.map((c) => (
                  <div key={c.title} style={{ borderTop: '1px solid var(--line)', paddingTop: 18 }}>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(19px,1.8vw,24px)', fontWeight: 400, color: 'var(--ink)', lineHeight: 1.25, marginBottom: 10 }}>{c.title}</h3>
                    <p style={body}>{c.desc}</p>
                  </div>
                ))}
              </div>
              <p style={{ ...body, marginTop: 32 }}>
                Le même raisonnement s&apos;applique aux relances de factures et au tri des demandes entrantes. Le
                détail de ce que l&apos;IA prend en charge figure sur la page{' '}
                <Link href="/services/ia" style={link}>IA &amp; automatisation</Link>. Pour aller plus loin sur ce
                chantier (statuts à suivre, calendrier, messages types, erreurs à éviter), lisez notre guide de{' '}
                <Link href="/blog/relance-devis-automatique" style={link}>la relance automatique des devis</Link>.
              </p>
            </div>
          </div>
        </section>

        {/* POUR QUI */}
        <section style={section}>
          <div className="wrap split split-16" style={{ display: 'grid', gap: 'clamp(30px,6vw,80px)', alignItems: 'start' }}>
            <p style={mono}>Pour qui</p>
            <div>
              <h2 style={h2Style}>Les PME du BTP et des services en priorité.</h2>
              <p style={{ ...body, marginBottom: 18 }}>
                {creationSiteOpen() ? "Nos services d'IA et d'automatisation s'adressent exclusivement aux professionnels." : 'Nous travaillons exclusivement avec des professionnels.'}{' '}
                Le BTP et les entreprises de services sont
                nos priorités, parce que le temps administratif y pèse lourd : devis à chiffrer, relances, comptes
                rendus, échanges avec les clients et les fournisseurs. Les autres secteurs ne sont pas exclus.
              </p>
              <p style={body}>
                Si vous dirigez une entreprise du bâtiment, l&apos;article{' '}
                <Link href="/blog/ia-btp-gagner-du-temps" style={link}>sur l&apos;IA dans le BTP</Link> montre les
                tâches par lesquelles commencer. Si vos outils ne se parlent pas, le{' '}
                <Link href="/blog/systeme-digital-pme-guide-2026" style={link}>guide du système digital pour PME</Link>{' '}
                explique comment les relier.
              </p>
            </div>
          </div>
        </section>

        {/* ENTREPRISES DE SERVICES */}
        <section style={section}>
          <div className="wrap split split-16" style={{ display: 'grid', gap: 'clamp(30px,6vw,80px)', alignItems: 'start' }}>
            <p style={mono}>Entreprises de services</p>
            <div>
              <h2 style={h2Style}>L&apos;IA dans une entreprise de services : par où elle aide en premier.</h2>
              <p style={{ ...body, marginBottom: 32 }}>
                Dans un cabinet, une agence ou une société de services, le temps part moins dans les devis que dans
                ce qui entoure chaque dossier : préparer, résumer, relancer, répondre. Ces tâches sont de bons premiers
                candidats, parce qu&apos;elles reviennent souvent et suivent une logique que vous pouvez décrire.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(22px,2.4vw,30px)' }}>
                {usagesServices.map((u) => (
                  <div key={u.title} style={{ borderTop: '1px solid var(--line)', paddingTop: 18 }}>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(19px,1.8vw,24px)', fontWeight: 400, color: 'var(--ink)', lineHeight: 1.25, marginBottom: 10 }}>{u.title}</h3>
                    <p style={body}>{u.desc}</p>
                  </div>
                ))}
              </div>
              <p style={{ ...body, marginTop: 32 }}>
                Ce qui reste hors du champ de l&apos;automatisation : le conseil que vous apportez, tout ce qui vous
                engage vis-à-vis d&apos;un client, et les données confidentielles tant que leur traitement n&apos;est
                pas cadré. Quand ces tâches passent par plusieurs outils qui ne se parlent pas, la première étape est
                souvent de <Link href="/services/systemes" style={link}>les relier</Link> avant d&apos;y ajouter de
                l&apos;IA.
              </p>
            </div>
          </div>
        </section>

        {/* CHOISIR UN PRESTATAIRE */}
        <section style={section}>
          <div className="wrap split split-16" style={{ display: 'grid', gap: 'clamp(30px,6vw,80px)', alignItems: 'start' }}>
            <p style={mono}>Avant de choisir</p>
            <div>
              <h2 style={h2Style}>Six questions à poser à une agence IA avant de signer.</h2>
              <p style={{ ...body, marginBottom: 32 }}>
                Que vous travailliez avec nous ou avec un autre prestataire, à Rouen ou ailleurs, ces questions aident à
                distinguer un accompagnement concret d&apos;une promesse générale. Les réponses doivent être claires dès le
                premier échange.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(22px,2.4vw,30px)' }}>
                {questionsChoix.map((q) => (
                  <div key={q.title} style={{ borderTop: '1px solid var(--line)', paddingTop: 18 }}>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(19px,1.8vw,24px)', fontWeight: 400, color: 'var(--ink)', lineHeight: 1.25, marginBottom: 10 }}>{q.title}</h3>
                    <p style={body}>{q.desc}</p>
                  </div>
                ))}
              </div>
              <p style={{ ...body, marginTop: 32 }}>
                Chez Powamekka, la restitution de{' '}
                <Link href="/services/audit" style={link}>l&apos;audit stratégique</Link>, en visioconférence, sert
                justement à poser ces questions et à valider les priorités avant toute mise en œuvre.
              </p>
            </div>
          </div>
        </section>

        {/* DÉROULÉ */}
        <section style={section}>
          <div className="wrap">
            <p style={{ ...mono, marginBottom: 20 }}>Le déroulé</p>
            <h2 style={h2Style}>Comment se déroule un accompagnement en IA.</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(240px, 100%), 1fr))', gap: 'clamp(24px,3vw,40px)', marginTop: 40 }}>
              {etapes.map((e) => (
                <div key={e.no} style={{ borderTop: '1px solid var(--line)', paddingTop: 20 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--gold)', letterSpacing: '0.1em' }}>{e.no}</span>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(20px,1.9vw,26px)', fontWeight: 400, color: 'var(--ink)', lineHeight: 1.2, margin: '12px 0' }}>{e.title}</h3>
                  <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--ink-dim)' }}>
                    {e.desc}
                    {e.href && (
                      <>
                        {' '}Voir <Link href={e.href} style={link}>{e.label}</Link>.
                      </>
                    )}
                  </p>
                </div>
              ))}
            </div>
            <p style={{ ...body, marginTop: 40 }}>
              Vous hésitez encore sur le point de départ ? L&apos;article{' '}
              <Link href="/blog/par-ou-commencer-ia-entreprise" style={link}>par où commencer avec l&apos;IA en entreprise</Link>{' '}
              aide à choisir la première tâche à traiter, et celui sur{' '}
              <Link href="/blog/combien-coute-automatisation-pme" style={link}>le coût de l&apos;automatisation d&apos;une PME</Link>{' '}
              détaille ce qui fait varier un devis.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section style={section}>
          <div className="wrap split split-19" style={{ display: 'grid', gap: 'clamp(30px,6vw,80px)', alignItems: 'start' }}>
            <h2 className="sticky-desk" style={{ ...mono, fontWeight: 400 }}>Questions fréquentes</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(28px,3vw,40px)' }}>
              {faq.map((item) => (
                <div key={item.question}>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(19px,1.8vw,25px)', fontWeight: 400, color: 'var(--ink)', lineHeight: 1.3, marginBottom: 14 }}>
                    {item.question}
                  </h3>
                  <p style={body}>{item.answer}</p>
                </div>
              ))}
              <p style={body}>
                D&apos;autres réponses sur la <Link href="/faq" style={link}>page des questions fréquentes</Link>.
              </p>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section style={{ padding: 'clamp(60px,10vh,120px) 0' }}>
          <div className="wrap">
            <h2 className="display" style={{ maxWidth: '16ch', marginBottom: 24 }}>Parlons de votre entreprise.</h2>
            <p style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--ink-dim)', marginBottom: 32, maxWidth: '46ch' }}>
              Un premier échange à distance, gratuit et sans engagement, pour savoir quelles tâches l&apos;IA peut
              prendre en charge chez vous.
            </p>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
              <a href={WA} target="_blank" rel="noopener noreferrer" className="btn" style={{ borderRadius: 18 }}>
                Écrire sur WhatsApp <span className="ar">→</span>
              </a>
              <Link
                href="/services/audit"
                style={{ borderRadius: 18, border: '1px solid var(--ink)', padding: '12px 24px', fontFamily: 'var(--font-mono)', fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase', textDecoration: 'none', color: 'var(--ink)', display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                Découvrir l&apos;audit
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
