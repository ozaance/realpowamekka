/**
 * Contenu de la page /faq.
 *
 * Sert à la fois au rendu de la page et au JSON-LD FAQPage : les réponses sont
 * donc du texte brut, sans balises.
 */

import { PRIX, creationSiteOpen } from './acquisition';
import { onlineOrdersOpen } from './offers';

/**
 * `link` : lien interne facultatif affiché sous la réponse, sur la page
 * seulement (il n'entre pas dans le JSON-LD, qui reste du texte brut).
 */
export type FaqItem = { question: string; answer: string; link?: { href: string; label: string } };
export type FaqSection = { title: string; items: FaqItem[] };

export const faqSections: FaqSection[] = [
  {
    title: "L'IA en pratique",
    items: [
      {
        question: "L'intelligence artificielle est-elle vraiment utile pour une PME ?",
        answer:
          "Oui, à condition de l'appliquer à des tâches précises plutôt qu'à l'entreprise entière. Rédaction de devis, relances clients, tri des messages, rapports d'intervention : ce sont des tâches répétitives, sans valeur stratégique, que l'IA peut aider à traiter, avec une relecture humaine. Dans beaucoup de PME, une part importante du temps passe sur ce type de travail administratif. C'est ce temps que l'automatisation peut aider à libérer.",
      },
      {
        question: "Faut-il des compétences techniques pour utiliser l'IA dans son entreprise ?",
        answer:
          "Non. Les systèmes que nous déployons sont conçus pour être utilisés par vos équipes, pas par des développeurs. La formation fait partie de la mission : nous formons vos collaborateurs sur les outils réellement déployés chez vous, à partir de vos propres cas, et nous documentons le fonctionnement pour que l'usage tienne dans la durée.",
      },
      {
        question: "Quelles tâches faut-il automatiser en premier ?",
        answer:
          "Celles qui reviennent chaque semaine et suivent toujours la même logique. En pratique : la rédaction de devis, les relances de devis restés sans réponse, la saisie des rapports de fin de journée et le tri des demandes entrantes. L'audit sert précisément à identifier les deux ou trois tâches qui consomment le plus de temps chez vous, puis à les traiter par ordre d'impact.",
      },
      {
        question: "L'IA va-t-elle remplacer mes salariés ?",
        answer:
          "Ce n'est ni l'objectif ni ce que nous mettons en place. L'automatisation prend en charge ce qui ne demande pas de jugement humain : la ressaisie, la mise en forme, le suivi. Vos équipes gardent la relation client, les décisions et le travail de terrain, avec plus de temps pour s'y consacrer.",
      },
    ],
  },
  {
    title: 'Systèmes et outils',
    items: [
      {
        question: "Qu'est-ce qu'un système digital pour une PME ?",
        answer:
          "C'est l'ensemble cohérent formé par vos outils, vos données et vos processus. La plupart des PME n'ont pas choisi leurs outils, elles les ont accumulés : un tableur pour les devis, une messagerie pour coordonner les équipes, un logiciel de comptabilité qui ne se connecte à rien. Chaque outil fonctionne isolément, mais l'ensemble crée du bruit et des ressaisies. Construire un système, c'est faire circuler l'information d'un point à l'autre sans copier-coller.",
      },
      {
        question: 'Faut-il abandonner les outils que nous utilisons déjà ?',
        answer:
          "Rarement. Nous partons de l'existant et nous cherchons d'abord à le faire fonctionner ensemble. Remplacer un outil n'a de sens que s'il bloque réellement le reste du système. L'objectif est de réduire le travail, pas d'imposer une migration.",
      },
      {
        question: 'Comment sont traitées nos données ?',
        answer:
          "Les systèmes sont construits sur vos propres outils et vos propres comptes : vos données restent chez vous. Nous n'accédons qu'à ce qui est nécessaire à la mission, et cet accès prend fin avec elle.",
      },
    ],
  },
  {
    title: 'Travailler ensemble',
    items: [
      {
        question: 'Comment se déroule une mission ?',
        answer:
          "Elle commence par un audit : nous cartographions vos outils, vos processus et vos flux de travail pour nommer ce qui freine votre croissance et dans quel ordre l'adresser. Viennent ensuite le déploiement des automatisations et des systèmes retenus, puis la formation des équipes et la documentation.",
      },
      {
        question: 'Combien de temps avant de voir des résultats ?',
        answer:
          "Cela dépend de votre situation et du périmètre. Une première automatisation simple peut produire un effet en quelques semaines, à partir du moment où nous avons reçu les accès et les informations nécessaires. Les projets plus larges, comme une application métier, se comptent en mois. Le délai est confirmé après le cadrage.",
      },
      {
        question: 'Intervenez-vous partout en France ?',
        answer:
          "Oui. Powamekka exerce son activité à Rouen et accompagne des entreprises partout en France. L'accompagnement se fait uniquement à distance : visioconférence, téléphone, e-mail et partage de documents en ligne.",
        link: { href: '/agence-ia-rouen', label: "Notre accompagnement en IA à Rouen et partout en France" },
      },
      {
        question: 'Comment savoir si mon entreprise est prête ?',
        answer:
          "Il n'y a pas de prérequis technique. Si vos équipes perdent du temps sur des tâches répétitives, il y a matière à travailler. Le premier échange sert à cadrer : nous regardons votre activité et nous vous disons si nous pouvons vous être utiles.",
      },
    ],
  },
  {
    title: 'Sites web et tarifs',
    items: [
      {
        question: 'Combien coûte un site internet pour une PME ?',
        answer:
          "Les tarifs de la landing page (une page unique pensée pour convertir) et du site vitrine de 3 à 5 pages sont affichés sur la page Offres. Les prestations à cadrer et les projets sur mesure, comme une application métier, sont chiffrés sur devis après un premier échange.",
      },
      {
        question: 'En combien de temps un site est-il livré ?',
        answer:
          "Le délai de livraison est confirmé après un premier cadrage de votre projet. Il dépend aussi de la rapidité avec laquelle vous nous transmettez vos informations : contenus, logo, références.",
      },
      {
        question: 'Peut-on commander et payer en ligne ?',
        answer:
          "Oui, pour la landing page, le site vitrine et nos prestations simples : elles se commandent directement depuis la page Offres, avec un paiement sécurisé par Mollie. Nous vous contactons ensuite pour réunir les éléments nécessaires au démarrage. Les autres projets se lancent après acceptation d'un devis.",
      },
    ],
  },
];

/**
 * Sections affichées. Commande en ligne fermée (par défaut) : les réponses sur le prix et le paiement en ligne
 * décrivent le parcours réel (demande de devis), à la place de celles qui supposent la commande en ligne.
 */
export function getFaqSections(): FaqSection[] {
  if (onlineOrdersOpen()) return faqSections;
  return faqSections.map((section) => ({
    ...section,
    items: section.items.map((item) => {
      if (item.question === 'Combien coûte un site internet pour une PME ?') {
        return {
          ...item,
          answer:
            creationSiteOpen()
              ? `Un site d'une page commence à ${PRIX.unePage.ttc} (${PRIX.unePage.ht}), payable en 3 fois sans frais. Un site vitrine commence à ${PRIX.vitrine.ttc} (${PRIX.vitrine.ht}). Les autres projets sont chiffrés sur devis, après un premier échange gratuit.`
              : "Le prix dépend du format : landing page, site vitrine ou projet sur mesure comme une application métier. Chaque projet est chiffré sur devis après un premier échange, qui permet de confirmer le périmètre et le calendrier.",
        };
      }
      if (item.question === 'Peut-on commander et payer en ligne ?') {
        return {
          ...item,
          answer:
            "Pour le moment, chaque projet démarre par une demande de devis. Les modalités de paiement, y compris les échéances, sont précisées dans le devis.",
        };
      }
      return item;
    }),
  }));
}

/** Toutes les questions à plat, pour le balisage FAQPage. */
export function faqJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: getFaqSections().flatMap((section) =>
      section.items.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      }))
    ),
  };
}
