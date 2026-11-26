# Effet Placebo : ce que dit la science

**Lien : https://passcool17.github.io/effet-placebo/**

Application web mobile (PWA) en français, éducative et approfondie, sur l’effet placebo : ce qu’il est, comment il agit dans le cerveau, ce qu’il peut et ne peut pas faire, et ses limites. **Application éducative : aucun conseil médical.** Un rappel (« n’arrêtez ni ne changez jamais un traitement sans en parler à un professionnel de santé ») figure sur l’accueil, à la fin de chaque section et en bas de chaque page.

## État

Version **1.1.0** (26 nov. 2026). HTML, CSS et JavaScript simples, sans étape de build, sans image externe (illustrations en SVG dessinées pour l’app). Pensée pour le Samsung Galaxy S20 FE (412×915), installable, fonctionne hors ligne après la première visite. Mode sombre automatique. En 1.1.0 : chanson de l’app *Placebo Power* (PassCool, Suno), lecteur Lire / Pause sur l’accueil, sans lecture automatique, fichier public en flux depuis le CDN (pas dans le cache du service worker). En 1.0.1 : retrait de la revue Cochrane ; ajout de l’étymologie, des récepteurs μ (Zubieta 2005), du 35 % de Beecher et de sa critique (Kienle et Kiene 1997), et précisions sur la sérotonine et la voie rACC → pont → cervelet.

## Fonctions

- **8 sections courtes**, de la plus simple à la plus pointue : Définition · Placebo, effet placebo, nocebo · Possible ou non ? · Mécanismes dans le cerveau · Preuves par domaine · Placebos ouverts · Limites et éthique · Résumé. Chaque section a un « L’essentiel », des citations numérotées `[n]` dans le texte et une liste « Sources de cette section ».
- **Favoris** (bouton par section) et **progression de lecture** : « Marquer comme lue », ou automatiquement en atteignant le bas de la page. L’accueil montre « n sections sur 8 lues », un bouton « Reprendre », la liste « Mes favoris » et permet d’effacer la progression. Tout reste sur l’appareil (`localStorage`, préfixe `placebo.`).
- **Recherche** dans les sections, le lexique et les sources (sans tenir compte des accents), avec mots surlignés.
- **Lexique** de 38 termes (naloxone, SMD, rACC, VEMS…). Dans les sections, la première occurrence de chaque terme est soulignée et ouvre sa définition (zone tactile de 44 px minimum, sans chevauchement : interligne de 3 rem sur les phrases qui en contiennent, vérifié par `elementFromPoint`).
- **Quiz** de 12 questions avec explication et sources après chaque réponse. Seul le meilleur score est gardé.
- **Page Sources** : tableau de 42 références (titre, auteurs et revue, année, type, sections qui l’utilisent, lien cliquable). Cartes empilées à 412 px, vrai tableau sur grand écran. Les sections liées sont calculées à partir des citations réelles.
- **Chanson** : *Placebo Power* (PassCool), [sur Suno](https://suno.com/s/Nbjpkoz0MqpQQM98). Sur l’accueil, un bouton Lire / Pause et un lien « Ouvrir sur Suno ». Pas de lecture automatique, rien n’est chargé avant le premier toucher (`preload="none"`), y compris en mode données réduites. L’audio vient de `https://cdn1.suno.ai/6110c310-4c9e-464a-9a6c-af4a01d70547.mp4` (fichier public, CORS `*`) ; il n’est pas dans le cache du service worker.
- PWA : manifeste (`start_url` `./?source=pwa`, `standalone`), icônes 192, 512 et maskable, service worker versionné (`VERSION` dans `js/app.js` **et** `sw.js`), hors ligne.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `styles.css` | Page et styles (jetons de couleur marine et orange, clair et sombre). |
| `js/app.js` | Routeur (`#/`, `#/section/<id>`, `#/recherche?q=`, `#/lexique[/<id>]`, `#/quiz`, `#/sources[/<id>]`), rendu, recherche, quiz, favoris et progression. Aucun `innerHTML` avec du contenu : tout est construit avec le DOM. |
| `js/content.js` | **Le texte des 8 sections.** `s: [...]` = sources citées pour le bloc. Blocs : `h`, `p`, `ul`, `note`, `cards`, `duo`, `stats`, `regions`, `domaines`, `srcmain`. |
| `js/sources.js` | **Les 42 sources.** L’ordre donne le numéro `[n]`. |
| `js/lexique.js`, `js/quiz.js`, `js/art.js` | Lexique, quiz et illustrations SVG. |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installation et hors ligne. |
| `tests/e2e.mjs`, `tests/liens.mjs` | Tests Playwright et vérification des liens. |
| `tools/*.py` | Scripts de vérification utilisés pour contrôler auteurs, revues, années et résumés dans PubMed et CrossRef. |

## Sources et vérification scientifique

Chaque référence (auteurs, revue, année, volume, pages) a été contrôlée le 26 nov. 2026 dans PubMed, CrossRef ou la page de l’éditeur, et **chaque chiffre cité a été relu dans le résumé ou le texte de l’étude** : Levine 1978 (naloxone), de la Fuente-Fernández 2001 (dopamine, Parkinson), Zunhammer 2021 (603 participants, 20 études), von Wernsdorff 2021 (SMD 0,72, IC 0,39–1,05, I² 76 %, 11 essais), Wechsler 2011 (asthme : VEMS +20 % contre ≈ 7 % ; ressenti 50 / 45 / 46 / 21 %), Kaptchuk 2008 et 2010 (côlon irritable : 28 / 44 / 62 % ; 59 % contre 35 %), Kam-Hansen 2014, Zubieta 2005 (TEP [¹¹C]carfentanil, récepteurs μ), Beecher 1955 (35 % de 1 082 patients, 15 essais) et sa critique par Kienle et Kiene 1997, Furmark 2008 (25 patients, anxiété sociale), Ruscheweyh 2014 (infarctus du cervelet, 30 contre 30), etc. Les pages Harvard Health, Cleveland Clinic et StatPearls ont été lues, ainsi que les dictionnaires CNRTL, Merriam-Webster, Etymonline et Treccani pour l’étymologie. La revue Cochrane (Hróbjartsson et Gøtzsche, 2010) a été retirée en 1.0.1, à la demande de Pascal.

Choix de prudence, par rapport à la demande initiale :

- **Méta-analyse Nature Communications 2021** : le texte confirme thalamus, insula postérieure, cortex somatosensoriel (**secondaire**), ganglions de la base (putamen) et cortex préfrontal, avec des nuances : effets **petits** (g < 0,2), les ganglions de la base et le thalamus ressortent surtout dans la corrélation avec l’analgésie rapportée, et les **augmentations** frontopariétales varient beaucoup d’une étude à l’autre. L’app le dit.
- **Voie rACC → pont → cervelet** : la voie causale est établie **chez la souris** (Chen et al., Nature 2024). Chez l’humain, le cervelet participe : réductions d’activité dans la méta-analyse d’IRM de 2021, et analgésie placebo plus faible après un infarctus du cervelet (Ruscheweyh et al., Pain 2014 : 30 patients contre 30 témoins, −1,0 contre −1,8 point sur 10). La voie précise rACC → noyau pontique → cervelet n’a pas été tracée chez l’humain ; l’app le dit.
- **Sérotonine** : toujours une piste (« candidat potentiel », Colagiuri et al. 2015). L’étude humaine la plus directe citée est Furmark et al. 2008 (25 patients, anxiété sociale, 5-HTTLPR et TPH2, baisse d’activité de l’amygdale). Échantillon petit ; l’app le précise.
- **Récepteurs μ-opioïdes** : confirmé. Zubieta et al., *Journal of Neuroscience* 2005, ont montré par TEP avec le [¹¹C]carfentanil une activation de la transmission μ-opioïde sous placebo (les mêmes récepteurs que ceux de la morphine). Cohérent avec le blocage par la naloxone (Levine 1978) et le travail de Benedetti et Amanzio. Nuance : toute l’analgésie placebo n’est pas opioïde (conditionnement au kétorolac).
- **Beecher 1955, 35 %** : le chiffre est bien celui de l’article du JAMA (15 essais, 1 082 patients, « satisfactorily relieved »). Il est présenté **avec** la critique de Kienle et Kiene (1997, Freiburg) : évolution naturelle, régression vers la moyenne, biais, citations. Ce n’est pas un taux universel.
- **Étymologie « je plairai »** : confirmée par le CNRTL, Merriam-Webster, Etymonline et Treccani (« io piacerò »). Le mot ouvre l’antienne *Placebo Domino in regione vivorum* (psaume 116,9 / Vulgate 114,9). Nuance : l’hébreu dit plutôt « je marcherai devant le Seigneur » ; c’est la version latine qui a donné « je plairai ».
- **Placebos ouverts, SMD ≈ 0,72** : confirmé, mais avec forte hétérogénéité et risque de biais modéré ; présenté comme « prometteur », pas comme un traitement établi.
- **Dépression et anxiété** : l’app décrit les signaux cérébraux (Mayberg 2002, Peciña 2015, Furmark 2008) et rappelle qu’un placebo ne remplace pas un traitement. La revue Cochrane a été retirée en 1.0.1.
- On n’utilise pas de pourcentage unique du type « le placebo marche à X % ». Le 35 % de Beecher est cité pour l’expliquer et le nuancer.

Limite connue : les pages PubMed et NCBI (StatPearls) affichent un contrôle anti-robot aux navigateurs automatisés (`tests/liens.mjs` signale 203 ou une page « Vérification de votre navigateur »). Les pages existent et ont été lues via l’API PubMed (E-utilities) et NCBI Bookshelf.

## Tests

- `node tests/e2e.mjs [URL] [--shots]` : 412×915, 8 sections, citations → sources, dépliants (5 régions, 7 domaines), lexique, recherche sans accents, quiz 12 sur 12, favoris et progression (dont lecture automatique), tableau des sources, cibles tactiles ≥ 44 px, `elementFromPoint` au centre de chaque mot du lexique et de chaque citation, manifeste et installabilité (contexte persistant), service worker, hors ligne, console propre. Captures dans `/workspace/qa/effet-placebo/`.
- `node tests/liens.mjs` : chaque lien de `js/sources.js` répond dans Chrome.
- Depuis ce dossier : `npm install` une fois, puis un petit serveur (`python3 -m http.server 38517`).

## Suite possible

- Illustrations réalisées par Atelier assets (les pictogrammes SVG actuels sont sobres).
- Mode « révision » du quiz (questions ratées seulement) et partage d’une section.
- Compléter avec des essais récents sur les placebos ouverts (enfants, suivi à long terme) après vérification.
