# Effet Placebo : ce que dit la science

**Lien : https://passcool17.github.io/effet-placebo/**

Application web mobile (PWA) en français, éducative et approfondie, sur l’effet placebo : ce qu’il est, comment il agit dans le cerveau, ce qu’il peut et ne peut pas faire, et ses limites. **Application éducative : aucun conseil médical.** Un rappel (« n’arrêtez ni ne changez jamais un traitement sans en parler à un professionnel de santé ») figure sur l’accueil, à la fin de chaque section et en bas de chaque page.

## État

Version **1.0.0** (26 nov. 2026). HTML, CSS et JavaScript simples, sans étape de build, sans image externe (illustrations en SVG dessinées pour l’app). Pensée pour le Samsung Galaxy S20 FE (412×915), installable, fonctionne hors ligne après la première visite. Mode sombre automatique.

## Fonctions

- **8 sections courtes**, de la plus simple à la plus pointue : Définition · Placebo, effet placebo, nocebo · Possible ou non ? · Mécanismes dans le cerveau · Preuves par domaine · Placebos ouverts · Limites et éthique · Résumé. Chaque section a un « L’essentiel », des citations numérotées `[n]` dans le texte et une liste « Sources de cette section ».
- **Favoris** (bouton par section) et **progression de lecture** : « Marquer comme lue », ou automatiquement en atteignant le bas de la page. L’accueil montre « n sections sur 8 lues », un bouton « Reprendre », la liste « Mes favoris » et permet d’effacer la progression. Tout reste sur l’appareil (`localStorage`, préfixe `placebo.`).
- **Recherche** dans les sections, le lexique et les sources (sans tenir compte des accents), avec mots surlignés.
- **Lexique** de 38 termes (naloxone, SMD, rACC, VEMS…). Dans les sections, la première occurrence de chaque terme est soulignée et ouvre sa définition (zone tactile de 44 px minimum, sans chevauchement : interligne de 3 rem sur les phrases qui en contiennent, vérifié par `elementFromPoint`).
- **Quiz** de 12 questions avec explication et sources après chaque réponse. Seul le meilleur score est gardé.
- **Page Sources** : tableau de 34 références (titre, auteurs et revue, année, type, sections qui l’utilisent, lien cliquable). Cartes empilées à 412 px, vrai tableau sur grand écran. Les sections liées sont calculées à partir des citations réelles.
- PWA : manifeste (`start_url` `./?source=pwa`, `standalone`), icônes 192, 512 et maskable, service worker versionné (`VERSION` dans `js/app.js` **et** `sw.js`), hors ligne.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `styles.css` | Page et styles (jetons de couleur marine et orange, clair et sombre). |
| `js/app.js` | Routeur (`#/`, `#/section/<id>`, `#/recherche?q=`, `#/lexique[/<id>]`, `#/quiz`, `#/sources[/<id>]`), rendu, recherche, quiz, favoris et progression. Aucun `innerHTML` avec du contenu : tout est construit avec le DOM. |
| `js/content.js` | **Le texte des 8 sections.** `s: [...]` = sources citées pour le bloc. Blocs : `h`, `p`, `ul`, `note`, `cards`, `duo`, `stats`, `regions`, `domaines`, `srcmain`. |
| `js/sources.js` | **Les 34 sources.** L’ordre donne le numéro `[n]`. |
| `js/lexique.js`, `js/quiz.js`, `js/art.js` | Lexique, quiz et illustrations SVG. |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installation et hors ligne. |
| `tests/e2e.mjs`, `tests/liens.mjs` | Tests Playwright et vérification des liens. |
| `tools/*.py` | Scripts de vérification utilisés pour contrôler auteurs, revues, années et résumés dans PubMed et CrossRef. |

## Sources et vérification scientifique

Chaque référence (auteurs, revue, année, volume, pages) a été contrôlée le 26 nov. 2026 dans PubMed, CrossRef ou la page de l’éditeur, et **chaque chiffre cité a été relu dans le résumé ou le texte de l’étude** : Levine 1978 (naloxone), de la Fuente-Fernández 2001 (dopamine, Parkinson), Zunhammer 2021 (603 participants, 20 études), von Wernsdorff 2021 (SMD 0,72, IC 0,39–1,05, I² 76 %, 11 essais), Wechsler 2011 (asthme : VEMS +20 % contre ≈ 7 % ; ressenti 50 / 45 / 46 / 21 %), Kaptchuk 2008 et 2010 (côlon irritable : 28 / 44 / 62 % ; 59 % contre 35 %), Kam-Hansen 2014, Hróbjartsson et Gøtzsche (Cochrane 2010), etc. Les pages Harvard Health, Cleveland Clinic et StatPearls ont été lues.

Choix de prudence, par rapport à la demande initiale :

- **Méta-analyse Nature Communications 2021** : le texte confirme thalamus, insula postérieure, cortex somatosensoriel (**secondaire**), ganglions de la base (putamen) et cortex préfrontal, avec des nuances : effets **petits** (g < 0,2), les ganglions de la base et le thalamus ressortent surtout dans la corrélation avec l’analgésie rapportée, et les **augmentations** frontopariétales varient beaucoup d’une étude à l’autre. L’app le dit.
- **Voie rACC → pont → cervelet** : établie **chez la souris** (Chen et al., Nature 2024). Chez l’humain, l’IRM montre des changements du cervelet, mais cette voie précise n’est pas démontrée dans les études citées ; l’app le précise.
- **Sérotonine** : rôle plausible mais peu démontré chez l’humain pour le placebo (Colagiuri et al. 2015 : « candidat potentiel »). Présenté ainsi, sans chiffre.
- **Placebos ouverts, SMD ≈ 0,72** : confirmé, mais avec forte hétérogénéité et risque de biais modéré ; présenté comme « prometteur », pas comme un traitement établi.
- **Dépression et anxiété** : signaux cérébraux réels (Mayberg 2002, Peciña 2015), mais la revue Cochrane ne trouve pas d’effet significatif contre l’absence de traitement. L’app l’écrit.
- Aucun pourcentage « le placebo marche à X % » n’est utilisé : la revue Cochrane montre que cela dépend de la mesure et du comparateur.

Limite connue : les pages PubMed et NCBI (StatPearls) affichent un contrôle anti-robot aux navigateurs automatisés (`tests/liens.mjs` signale 203 ou une page « Vérification de votre navigateur »). Les pages existent et ont été lues via l’API PubMed (E-utilities) et NCBI Bookshelf.

## Tests

- `node tests/e2e.mjs [URL] [--shots]` : 412×915, 8 sections, citations → sources, dépliants (5 régions, 7 domaines), lexique, recherche sans accents, quiz 12 sur 12, favoris et progression (dont lecture automatique), tableau des sources, cibles tactiles ≥ 44 px, `elementFromPoint` au centre de chaque mot du lexique et de chaque citation, manifeste et installabilité (contexte persistant), service worker, hors ligne, console propre. Captures dans `/workspace/qa/effet-placebo/`.
- `node tests/liens.mjs` : chaque lien de `js/sources.js` répond dans Chrome.
- Depuis ce dossier : `npm install` une fois, puis un petit serveur (`python3 -m http.server 38517`).

## Suite possible

- Illustrations réalisées par Atelier assets (les pictogrammes SVG actuels sont sobres).
- Mode « révision » du quiz (questions ratées seulement) et partage d’une section.
- Ajouter, si Pascal le veut, une section sur l’histoire du placebo (Beecher 1955 et sa critique), à sourcer d’abord.
- Compléter avec des essais récents sur les placebos ouverts (enfants, suivi à long terme) après vérification.
