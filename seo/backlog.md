# Backlog éditorial & technique

File priorisée. L'agent prend **le premier élément non bloqué** de chaque section à chaque cycle,
puis met ce fichier à jour. Abdoulaye peut réordonner, ajouter ou supprimer librement.

---

## Technique — par ordre d'impact

- [x] ~~**Canonical erroné sur tout le site.**~~ Corrigé le 2026-09-04 : canonical retiré du
      layout, déclaré explicitement sur chaque page. Vérifié sur le build.
- [x] ~~**JSON-LD `BlogPosting`** absent sur `app/blog/[slug]/page.tsx`.~~ Corrigé le
      2026-10-19 : ajouté via `lib/schema.ts`, avec `BreadcrumbList`.
- [x] ~~**CTA BTP codé en dur** sur tous les articles.~~ Corrigé le 2026-10-19 : conditionné à
      `category` (`app/blog/[slug]/page.tsx`), repli générique pour les autres catégories.
- [x] ~~**OpenGraph par page** : les pages de service et les articles héritaient de l'OG de
      l'accueil.~~ Corrigé le 2026-10-19 : `openGraph` propre sur les cinq pages de
      `app/services/*` et image ajoutée sur les articles.
- [x] ~~**`BreadcrumbList`** sur articles et pages de service.~~ Corrigé le 2026-10-19, en
      même temps que le schéma `Service` / `BlogPosting`.
- [x] ~~**`lastModified` du sitemap** : `new Date()` pour toutes les pages statiques.~~ Corrigé
      le 2026-10-19 : date du dernier commit du fichier via `git log`, repli du
      2026-09-04 si la commande échoue (environnement sans historique).
- [x] ~~**Schéma `Service`** sur les cinq pages de `app/services/`.~~ Corrigé le 2026-10-19,
      rattaché à l'entité `ProfessionalService` de l'accueil via `@id`.
- [x] ~~**Schéma `Offer`** sur `/offres`~~ Ajouté le 2026-11-23 (consolidation, repris de la PR #10) :
      `OfferCatalog` généré depuis `lib/offers.ts` (aucun prix modifié), ancres `#<id>` sur les
      cartes d'offre. Propriété `position` retirée des `Offer` (invalide en schema.org).
- [x] ~~**Poids des images**~~ Corrigé le 2026-11-09 :
      - `public/og-image.png` (752 Ko, 1731×909, servi tel quel pour l'OpenGraph, hors
        `next/image`) recadré à la taille standard 1200×630 et reconverti en JPEG qualité 90 →
        `public/og-image.jpg`, 36 Ko. Toutes les références mises à jour (`app/layout.tsx`,
        `lib/schema.ts`, les cinq pages `app/services/*`, `app/blog/[slug]/page.tsx`).
        Vérifié visuellement avant remplacement : rendu identique.
      - `public/art/hero-atelier.jpg` (392 Ko, image LCP du hero, `fetchPriority="high"`),
        `cta-atelier.jpg` (492 Ko) et les cinq `discipline-*.jpg` (296 à 380 Ko) recompressés en
        JPEG qualité 70 (chroma 4:2:0), hors `next/image` eux aussi : 170 à 233 Ko chacun après,
        soit environ -55 % en moyenne. Vérifié visuellement (hero + un visuel de discipline) :
        aucun artefact visible.
      - `public/conviction-illustration.png` (664 Ko) non touché : déjà servi via `next/image`
        (`components/Conviction.tsx`, `components/cine/ConvictionCine.tsx`), donc déjà
        redimensionné et recompressé à la volée par Next en production. Le poids de la source
        ne reflète pas ce qui part réellement au navigateur.
- [ ] **Vidéos de fond non optimisées** : découvert en marge de l'audit images du 2026-11-09,
      `public/art/hero-atelier.mp4` (9,4 Mo) et `cta-atelier.mp4` (3,1 Mo) sont servies telles
      quelles. `ffmpeg` est disponible dans l'environnement, mais un ré-encodage touche à la
      section la plus visible du site (hero d'accueil) et mérite une vérification de lecture
      complète (navigateur, pas seulement une capture statique) plutôt qu'un traitement en fin
      de cycle. Reporté à un cycle dédié, avec contrôle du rendu sur `HeroTableau` et `CTACine`.
- [ ] **Articles existants sans aucun lien interne** avant ce cycle : les deux articles du blog
      (`ia-btp-gagner-du-temps`, `systeme-digital-pme-guide-2026`) n'avaient aucun maillage
      sortant. Deux liens ajoutés à chacun le 2026-10-19 (`/services/audit`, `/services/ia` ou
      `/services/systemes`) ; revoir si des liens supplémentaires font sens avec les prochains
      articles.
- [x] ~~**Chiffres non sourcés dans `ia-btp-gagner-du-temps.md`**~~ Traité le 2026-11-09, faute
      de confirmation possible d'Abdoulaye en cycle automatisé : le « 15 à 20 % de devis
      supplémentaires » et le témoignage non vérifiable de l'« artisan électricien en région
      parisienne » ont été reformulés sans chiffre ni cas client inventé, conformément à la
      règle du cycle (« si un chiffre n'est pas sourçable, formuler l'idée sans le chiffre »).
      Si Abdoulaye dispose d'un vrai cas chiffré et vérifiable, il peut le réintroduire à la
      main — l'agent ne le fera pas de lui-même.
      **Mise à jour 2026-11-23** : Abdoulaye a confirmé que le cas de l'artisan électricien est
      réel. Le paragraphe d'origine est rétabli **mot pour mot**, sans ajout. Le « 15 à 20 % »
      (statistique générale, non confirmée) reste retiré. Ne jamais enrichir ce cas de détails
      ou de chiffres supplémentaires sans nouvelle validation.
      **Décision définitive du 2026-11-26** : Abdoulaye ne peut pas justifier ce témoignage et
      demande son retrait. Il remplace la confirmation du 2026-11-23. L'anecdote de l'électricien
      (et le résultat « 10 h → 4 h ») est retirée de tout le site (FAQ, Vision, blog). Ne jamais la
      rétablir ni inventer un cas client. Les estimations d'heures non sourcées (« 8 à 12 heures »,
      « 4 à 8 heures », « 5 heures par semaine ») sont aussi retirées.

- [x] ~~**Page locale « IA à Rouen »**~~ Créée le 2026-11-27 : `/agence-ia-rouen` (title et H1
      avec « IA à Rouen », FAQ, `Service` + `BreadcrumbList` + `FAQPage`, sitemap, liens depuis
      l'accueil et `/services/ia`).
- [ ] **Renforcer `/agence-ia-rouen`** aux cycles suivants (liens entrants ajoutés depuis
      `/services/formation` et `combien-coute-automatisation-pme` le 2026-12-14 ; reste
      `systeme-digital-pme-guide-2026` et `/faq`) (requêtes « ia rouen », « agence ia
      rouen ») : suivre sa position dans Search Console dès qu'elle apparaît ; ajouter des liens
      entrants contextuels depuis les articles (`par-ou-commencer-ia-entreprise`,
      `ia-btp-gagner-du-temps`) ; enrichir d'une section utile aux PME (exemple de premier
      chantier d'automatisation, sans cas client inventé). Ne jamais promettre de rendez-vous
      sur place, ni ajouter d'adresse ou de `LocalBusiness`.
      **2026-11-30** : section « relance des devis » et 2 questions de FAQ ajoutées ; liens
      entrants depuis les deux articles cités (fait). Prochaines pistes : un lien depuis
      `/services/audit` ou `/services/systemes`, et ajuster title et description dès que
      Search Console montre des impressions sur les requêtes locales.
      **2026-12-07** : première impression sur « agence ia rouen » (position 64, page indexée).
      Pastilles ajoutées sur `/services/audit` et `/services/systemes`, lien croisé avec le
      nouvel article sur la relance des devis (fait). Prochaines pistes : attendre des
      impressions répétées avant de retoucher title et description ; envisager une section
      « questions à poser avant de choisir un prestataire IA », utile aux PME, sans comparatif
      de concurrents nommés.
      **2026-12-21** : « agence ia rouen » à 4 impressions, position 44,75. Section « six questions
      à poser à une agence IA » ajoutée ; liens depuis `/faq` et `systeme-digital-pme-guide-2026`
      (fait : toutes les pistes de liens entrants sont traitées). Prochaines pistes : après mise
      en ligne de la PR #57 et au moins 10 impressions sur les requêtes locales, revoir title et
      description ; envisager une section sur les usages de l'IA propres aux entreprises de
      services (le BTP est déjà bien couvert).
      **2026-12-28** : « agence ia rouen » à 6 impressions, position 42,3 ; section « entreprises de
      services » ajoutée (fait). Prochaines pistes : même seuil pour title et description (PR #57 en
      ligne et au moins 10 impressions locales) ; ensuite, relire la page entière pour éviter
      qu'elle s'allonge sans fin (fusionner plutôt qu'ajouter).
- [x] ~~**Erreur 500 sur tout article de blog inexistant**~~ Corrigé le 2026-12-14 :
      `dynamicParams = false` sur `app/blog/[slug]/page.tsx`, test d'intégration ajouté.
- [ ] **Erreur 500 sur `/offres%5C` en production** (barre oblique inverse finale, 2 occurrences
      le 2026-12-08, reproduite le 2026-12-14). En local la même adresse renvoie 404 : cause côté
      hébergement Vercel, aucun lien interne concerné. Impact SEO faible. Si l'erreur se répète,
      tester sur une Preview une redirection des adresses finissant par `\` ou un `proxy.ts`,
      sans toucher au code de paiement.
- [x] ~~**Export Search Console non exécuté la semaine du 2026-12-14**~~ Fausse alerte, vérifiée le
      2026-12-21 : l'export a tourné le 2026-12-14 à 09:20 UTC, après le cycle. Celui du 2026-12-21
      est bien présent.
- [ ] **Métadonnées de `/creation-site-internet` visibles dans sa réponse 404** (constaté le
      2026-12-28) : tant que la page est fermée, la 404 embarque encore, dans les données React, le
      title et la description de la page de campagne (prix de départ, mention des particuliers).
      Pas dans le `<head>` ni le texte affiché, page `noindex` et hors sitemap : impact SEO faible.
      Correctif possible : passer en `generateMetadata` qui renvoie des métadonnées neutres quand
      `creationSiteOpen()` est faux. Touche à la publication des prix : décision du responsable,
      PR séparée, hors cycle SEO.
- [ ] **Demander l'indexation de `/agence-ia-rouen`** dans Search Console (inspection d'URL) après
      la mise en production : action humaine.
- [ ] **Vercel Web Analytics toujours inactif** (404 au connecteur le 2026-11-27 et le
      2026-11-30, comme les 2026-11-02 et 2026-11-09 ; le composant est pourtant rendu depuis la
      PR #56, il reste à activer la fonctionnalité dans le tableau de bord) : à activer côté tableau de bord Vercel si le trafic réel doit
      servir à prioriser. Les journaux d'exécution ne sont conservés qu'une heure (offre Hobby) :
      la recherche des 404 et 5xx en production reste partielle.

---

## Éditorial — file d'attente

Un article par cycle, pris en haut de liste.

~~**« Par où commencer avec l'IA quand on dirige une PME (et qu'on n'y connaît rien) »**~~
Publié le 2026-10-19 (`content/blog/par-ou-commencer-ia-entreprise.md`).

~~**« Combien coûte vraiment l'automatisation d'une PME »**~~
Rédigé trois fois (PR #10, #11, #12, jamais fusionnées) ; version de la PR #12 retenue lors de
la consolidation du 2026-11-23 (`content/blog/combien-coute-automatisation-pme.md`), cluster 1 + 4,
5 liens sortants + 3 liens entrants (repris des PR #10 et #11). Fourchettes de prix reprises de `lib/offers.ts` (seules valeurs
chiffrées utilisées), pas de statistique ou de chiffre inventé.

~~**« Relancer ses devis automatiquement »**~~
Publié le 2026-12-07 (`content/blog/relance-devis-automatique.md`), cluster 3, lié depuis
`/agence-ia-rouen`.

1. **« Former ses équipes à l'IA sans bloquer la production »**
   Intention : informationnelle, cluster 5.
   Lien pilier : `/services/formation`.

2. **« MVP ou site vitrine : ce dont vous avez réellement besoin pour lancer »**
   Intention : transactionnelle, cluster 7.
   Lien pilier : `/offres`.

3. **« Un audit stratégique PME, ça contient quoi et ça prend combien de temps »**
   Ajouté le 2026-11-09, faute de requête GSC nouvelle à exploiter ce cycle (voir
   `seo/journal.md`) : priorisé au jugement à partir de `seo/strategie.md`, cluster 4.
   Intention : commerciale, complète naturellement l'article sur le coût de l'automatisation
   (qui renvoie déjà vers `/services/audit` sans détailler le déroulé). Angle : ce qui est
   livré concrètement, la durée réelle, ce que l'audit ne fait pas.
   Lien pilier : `/services/audit`.

---

## Idées non priorisées

À faire remonter dans la file quand les données Search Console les confirment.

- **Coût de l'automatisation** (signal GSC du 2026-12-07, une impression chacune) :
  « tarif automatisation entreprise » en position 20 et une question longue sur le coût d'un
  accompagnement IA pour les PME en position 2, sur `combien-coute-automatisation-pme`. Si ces
  requêtes se répètent, retravailler le title et ajouter un intertitre « combien coûte un
  accompagnement IA ».

- Étude de cas anonymisée, à écrire uniquement à partir d'une mission réelle validée par Abdoulaye.
- Page glossaire « le vocabulaire de l'IA pour dirigeants », si le cluster 1 progresse.
- Comparatif honnête des outils d'automatisation grand public (Zapier / Make / n8n).
- **À vérifier (technique, pas éditorial)** : la requête « powamekka café » apparaît dans
  l'export GSC du 2026-10-19 (1 impression, position 13, sur la page d'accueil). Cause probable :
  confusion avec un autre établissement, ou une fiche Google Business Profile mal catégorisée.
  Rien à corriger dans le code ; vérifier côté fiche GBP si elle existe.
