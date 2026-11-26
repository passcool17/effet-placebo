import { SOURCES, CONSULTE } from './sources.js';
import { SECTIONS, RAPPEL } from './content.js';
import { LEXIQUE } from './lexique.js';
import { QUIZ } from './quiz.js';
import { art } from './art.js';

export const VERSION = '1.1.0';
const $ = (s, r = document) => r.querySelector(s);
const main = $('#main');
const srcIndex = Object.fromEntries(SOURCES.map((s, i) => [s.id, i + 1]));
const srcById = Object.fromEntries(SOURCES.map((s) => [s.id, s]));
const lexById = Object.fromEntries(LEXIQUE.map((l) => [l.id, l]));
const secById = Object.fromEntries(SECTIONS.map((s) => [s.id, s]));

/* ---------- petits outils DOM ---------- */
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
}
const svgIcon = (d, size = 24) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size);
  s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
  s.innerHTML = `<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
  return s;
};
const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[’']/g, ' ');
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* ---------- lexique : liens automatiques ---------- */
const variantMap = new Map();
for (const l of LEXIQUE) for (const v of l.variantes) variantMap.set(v.toLowerCase(), l.id);
const glossRe = new RegExp(`(?<![\\p{L}\\p{N}])(${[...variantMap.keys()].sort((a, b) => b.length - a.length).map(esc).join('|')})(?![\\p{L}\\p{N}])`, 'giu');

function linkTerms(text, seen) {
  const out = []; let last = 0;
  for (const m of text.matchAll(glossRe)) {
    const id = variantMap.get(m[1].toLowerCase());
    if (!seen || seen.has(id)) continue;
    seen.add(id);
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(h('button', { type: 'button', class: 'gloss', 'data-term': id, 'aria-haspopup': 'dialog', title: 'Voir la définition' }, m[1]));
    last = m.index + m[1].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
function markItalic(text, seen) {
  const out = [];
  const re = /\*([^*]+)\*/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(...linkTerms(text.slice(last, m.index), seen));
    out.push(h('em', null, ...linkTerms(m[1], seen)));
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(...linkTerms(text.slice(last), seen));
  return out;
}
function rich(text, seen) {
  const frag = document.createDocumentFragment();
  text.split('**').forEach((part, i) => {
    const nodes = markItalic(part, seen);
    if (i % 2) frag.append(h('strong', null, ...nodes)); else frag.append(...nodes);
  });
  return frag;
}

/* ---------- citations ---------- */
function citeLink(id) {
  const n = srcIndex[id]; const s = srcById[id];
  return h('a', { class: 'cite', href: `#/sources/${id}`, 'aria-label': `Source ${n} : ${s.titre}` }, `[${n}]`);
}
function cites(ids) {
  if (!ids || !ids.length) return null;
  const sorted = [...new Set(ids)].sort((a, b) => srcIndex[a] - srcIndex[b]);
  return h('span', { class: 'cites' }, ' ', ...sorted.flatMap((id, i) => [i ? ' ' : '', citeLink(id)]));
}


/* ---------- sections citées par source ---------- */
function collectIds(sec) {
  const ids = new Set();
  const add = (a) => (a || []).forEach((x) => ids.add(x));
  for (const b of sec.blocs) {
    add(b.s); add(b.oui?.s); add(b.non?.s); add(b.ids);
    (b.items || []).forEach((it) => add(it.s));
  }
  return ids;
}
const sectionsBySource = {};
for (const sec of SECTIONS) for (const id of collectIds(sec)) (sectionsBySource[id] ||= []).push(sec);
for (const l of LEXIQUE) for (const id of l.src || []) { (sectionsBySource[id] ||= []); if (!sectionsBySource[id].includes('lexique')) sectionsBySource[id].push('lexique'); }
for (const q of QUIZ) for (const id of q.s || []) { (sectionsBySource[id] ||= []); if (!sectionsBySource[id].includes('quiz')) sectionsBySource[id].push('quiz'); }

/* ---------- illustrations ---------- */
function figure(id, mini = false) {
  const fig = h('figure', { class: `illu ${mini ? 'illu-mini' : id === 'hero' ? 'illu-hero' : 'illu-section'}` });
  fig.append(art(id)); return fig;
}
const tileArt = (id) => { const f = h('div', { class: 'tile-art' }); f.append(art(id)); return f; };

/* ---------- mémoire locale (favoris, lecture, score) ---------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem('placebo.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('placebo.' + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
};
const isRead = (id) => store.get('read', []).includes(id);
const isFav = (id) => store.get('fav', []).includes(id);
function toggleIn(key, id, on) {
  const list = new Set(store.get(key, []));
  if (on) list.add(id); else list.delete(id);
  store.set(key, [...list]);
}

/* ---------- blocs ---------- */
function externalLink(href, label, cls = '') {
  return h('a', { href, class: cls, target: '_blank', rel: 'noopener noreferrer' }, label, h('span', { class: 'vh' }, ' (s’ouvre dans un nouvel onglet)'), h('span', { class: 'ext', 'aria-hidden': 'true' }, ' ↗'));
}
const citesLine = (s) => { const c = cites(s); return c ? h('p', { class: 'cites-line' }, 'Sources :', c) : null; };

function renderBlock(b, seen) {
  switch (b.t) {
    case 'h': return h('h3', null, b.x);
    case 'p': return h('p', null, rich(b.x, seen), cites(b.s));
    case 'ul': { const wrap = h('div'); wrap.append(h('ul', { class: 'list' }, ...b.i.map((x) => h('li', null, rich(x, seen))))); const c = citesLine(b.s); if (c) wrap.append(c); return wrap; }
    case 'note': return h('aside', { class: 'note' }, h('p', null, rich(b.x, seen), cites(b.s)));
    case 'cards': {
      const wrap = h('div', { class: 'kcards' }, ...b.items.map((it) => h('article', { class: 'kcard' }, h('h4', null, it.k), h('p', null, rich(it.x, seen), cites(it.s)))));
      return wrap;
    }
    case 'duo': {
      const col = (c, cls, mark) => h('section', { class: `duo-col ${cls}` }, h('h4', null, h('span', { class: 'duo-mark', 'aria-hidden': 'true' }, mark), c.titre),
        h('ul', { class: 'duo-list' }, ...c.i.map((x) => h('li', null, rich(x, seen)))), citesLine(c.s));
      return h('div', { class: 'duo' }, col(b.oui, 'duo-yes', '✓'), col(b.non, 'duo-no', '✕'));
    }
    case 'stats': { const w = h('div'); w.append(h('div', { class: 'stats' }, ...b.items.map((it) => h('div', { class: 'stat' }, h('strong', null, it.n), h('span', null, it.l))))); const c = citesLine(b.s); if (c) w.append(c); return w; }
    case 'regions': return h('div', { class: 'acc' }, ...b.items.map((it) => h('details', null, h('summary', null, h('span', null, it.nom)), h('div', { class: 'acc-body' }, h('p', null, rich(it.x, seen), cites(it.s))))));
    case 'domaines': return h('div', { class: 'acc' }, ...b.items.map((it) => h('details', null, h('summary', null, h('span', null, it.nom, h('span', { class: 'tag' }, it.tag))), h('div', { class: 'acc-body' }, ...it.x.map((p, i) => h('p', null, rich(p, seen), i === it.x.length - 1 ? cites(it.s) : null))))));
    case 'srcmain': return h('ul', { class: 'src-chips' }, ...b.ids.map((s) => h('li', null, h('a', { href: `#/sources/${s}` }, h('span', { class: 'n' }, `[${srcIndex[s]}]`), ' ', shortName(srcById[s])))));
    default: return null;
  }
}

/* ---------- vues ---------- */
function disclaimer(home) { return h('aside', { class: 'rappel', role: 'note' }, h('strong', null, 'Important : '), home ? 'Application éducative : elle ne remplace pas l’avis d’un médecin. N’arrêtez ni ne changez jamais un traitement sans en parler à un professionnel de santé.' : RAPPEL); }
function footer() { return h('footer', { class: 'foot' }, h('p', null, 'Information éducative, pas un avis médical. Ne modifiez ni n’arrêtez jamais un traitement sans l’avis d’un médecin.'), h('p', { class: 'muted' }, `Version ${VERSION} · sources consultées le ${CONSULTE}`)); }
function view(title, ...kids) { main.replaceChildren(...kids.flat().filter(Boolean)); document.title = title ? `${title} · Effet Placebo` : 'Effet Placebo : ce que dit la science'; }
function pageHead(eyebrow, title, lead) { return h('header', { class: 'page-head' }, eyebrow && h('p', { class: 'eyebrow' }, eyebrow), h('h1', { id: 'h1', tabindex: '-1' }, title), lead && h('p', { class: 'lead' }, lead)); }
const starIcon = () => svgIcon('<path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1L3.2 9.600l6.1-.8z"/>', 22);
const checkIcon = () => svgIcon('<circle cx="12" cy="12" r="9"/><path d="m8 12.300 2.800 2.800 5.200-5.800"/>', 22);

function progressCard() {
  const total = SECTIONS.length;
  const read = SECTIONS.filter((s) => isRead(s.id));
  const next = SECTIONS.find((s) => !isRead(s.id));
  const last = secById[store.get('last', '')];
  const box = h('section', { class: 'progress-card', 'aria-labelledby': 'pg-t' });
  box.append(h('h2', { id: 'pg-t' }, 'Votre parcours'),
    h('p', { class: 'pg-count', role: 'status', id: 'pg-count' }, `${read.length} section${read.length > 1 ? 's' : ''} sur ${total} lue${read.length > 1 ? 's' : ''}`),
    h('progress', { max: total, value: read.length, 'aria-label': 'Progression de lecture' }));
  if (next) {
    const target = last && !isRead(last.id) ? last : next;
    box.append(h('a', { class: 'btn big', id: 'pg-go', href: `#/section/${target.id}` }, read.length || last ? `Reprendre : ${target.titre}` : `Commencer : ${target.titre}`));
  } else box.append(h('p', { class: 'pg-done' }, 'Bravo, tout est lu. Testez-vous avec le quiz.'), h('a', { class: 'btn big', href: '#/quiz' }, 'Faire le quiz'));
  if (read.length) box.append(h('button', { type: 'button', class: 'btn ghost small', id: 'pg-reset', onclick: () => { store.set('read', []); store.set('last', ''); homeView(); $('#h1')?.focus({ preventScroll: true }); } }, 'Effacer ma progression'));
  return box;
}

function sectionCard(s, i) {
  return h('li', null, h('a', { class: 'card', href: `#/section/${s.id}` },
    h('span', { class: `card-n ${isRead(s.id) ? 'done' : ''}`, 'aria-hidden': 'true' }, isRead(s.id) ? '✓' : String(i + 1)),
    h('span', { class: 'card-t' }, h('strong', null, s.titre), h('span', null, s.court),
      h('span', { class: 'card-meta' }, `${s.duree} de lecture`, isRead(s.id) && h('span', { class: 'chip chip-read' }, 'Lue'), isFav(s.id) && h('span', { class: 'chip chip-fav' }, '★ Favori'))),
    h('span', { class: 'chev', 'aria-hidden': 'true' }, '›')));
}

const CHANSON = {
  titre: 'Placebo Power',
  artiste: 'PassCool',
  audio: 'https://cdn1.suno.ai/6110c310-4c9e-464a-9a6c-af4a01d70547.mp4',
  suno: 'https://suno.com/s/Nbjpkoz0MqpQQM98',
  duree: 184.92,
};
let muAudio = null;
let muPlaying = false;

function muMajBouton() {
  const btn = $('#mu-play');
  if (!btn) return;
  btn.setAttribute('aria-pressed', String(muPlaying));
  btn.setAttribute('aria-label', `${muPlaying ? 'Pause' : 'Lire'} « ${CHANSON.titre} »`);
  btn.textContent = muPlaying ? 'Pause' : 'Lire';
  const live = $('#mu-live');
  if (live) live.textContent = muPlaying ? `Lecture : ${CHANSON.titre}` : '';
}

function muEnsure() {
  if (muAudio) return muAudio;
  muAudio = new Audio();
  muAudio.id = 'mu-audio';
  muAudio.preload = 'none';
  muAudio.setAttribute('aria-hidden', 'true');
  document.body.append(muAudio);
  muAudio.addEventListener('play', () => { muPlaying = true; muMajBouton(); });
  muAudio.addEventListener('playing', () => { muPlaying = true; muMajBouton(); });
  muAudio.addEventListener('pause', () => { muPlaying = false; muMajBouton(); });
  muAudio.addEventListener('ended', () => { muPlaying = false; muMajBouton(); });
  muAudio.addEventListener('emptied', () => { muPlaying = false; muMajBouton(); });
  muAudio.addEventListener('error', () => {
    muPlaying = false;
    muMajBouton();
    const err = $('#mu-err');
    if (!err) return;
    err.hidden = false;
    err.replaceChildren(document.createTextNode('La chanson n’a pas pu démarrer. Vous pouvez l’écouter sur Suno.'));
  });
  return muAudio;
}

function muToggle() {
  const a = muEnsure();
  if (!a.paused) { a.pause(); return; }
  if (a.src !== CHANSON.audio) a.src = CHANSON.audio;
  const p = a.play();
  if (p && p.catch) p.catch(() => { muPlaying = false; muMajBouton(); });
}

function muPause() { if (muAudio && !muAudio.paused) muAudio.pause(); }

function musicCard() {
  const box = h('section', { class: 'music-card', 'aria-labelledby': 'mu-t' },
    h('h2', { id: 'mu-t' }, 'La chanson de l’app'),
    h('div', { class: 'mu-row' },
      h('button', { type: 'button', class: 'btn', id: 'mu-play', 'aria-pressed': 'false', 'aria-label': `Lire « ${CHANSON.titre} »`, onclick: muToggle }, 'Lire'),
      h('div', { class: 'mu-meta' },
        h('p', { class: 'mu-title' }, CHANSON.titre),
        h('p', { class: 'mu-by' }, `${CHANSON.artiste}, sur Suno`))),
    h('p', { class: 'vh', id: 'mu-live', 'aria-live': 'polite' }),
    h('p', { class: 'mu-err', id: 'mu-err', hidden: true }),
    externalLink(CHANSON.suno, 'Ouvrir sur Suno', 'btn ghost'));
  const a = box.querySelector('a.btn');
  if (a) a.id = 'mu-suno';
  queueMicrotask(muMajBouton);
  return box;
}

function homeView() {
  const form = h('form', { class: 'search-form', role: 'search', onsubmit: (e) => { e.preventDefault(); const q = new FormData(e.target).get('q').trim(); location.hash = `#/recherche${q ? '?q=' + encodeURIComponent(q) : ''}`; } },
    h('label', { for: 'hq', class: 'vh' }, 'Rechercher dans les sections'),
    h('input', { id: 'hq', name: 'q', type: 'search', placeholder: 'Rechercher : naloxone, dopamine, asthme…', autocomplete: 'off', enterkeyhint: 'search' }),
    h('button', { type: 'submit', class: 'btn' }, 'Chercher'));
  const list = h('ol', { class: 'cards' }); SECTIONS.forEach((s, i) => list.append(sectionCard(s, i)));
  const favs = SECTIONS.filter((s) => isFav(s.id));
  const favBlock = favs.length ? [h('h2', { class: 'sec-title' }, 'Mes favoris'), h('ul', { class: 'cards', id: 'favs' }, ...favs.map((s) => sectionCard(s, SECTIONS.indexOf(s))))] : [];
  const extras = h('ul', { class: 'extras' },
    ...[['lexique', 'Lexique', `${LEXIQUE.length} termes`, '#/lexique'], ['quiz', 'Quiz', `${QUIZ.length} questions`, '#/quiz'], ['sources', 'Sources', `${SOURCES.length} références`, '#/sources']]
      .map(([id, t, d, href]) => h('li', null, h('a', { class: 'tile', href }, tileArt(id), h('strong', null, t), h('span', null, d)))));
  view('', figure('hero'),
    h('header', { class: 'page-head home-head' }, h('p', { class: 'eyebrow' }, 'Un guide éducatif'), h('h1', { id: 'h1', tabindex: '-1' }, 'L’effet placebo : ce que dit la science'),
      h('p', { class: 'lead' }, 'Un phénomène réel du cerveau et du corps, pas « juste dans la tête ». Huit sections courtes, avec leurs sources, pour comprendre ce qu’il peut faire et ce qu’il ne peut pas faire.')),
    disclaimer(true), progressCard(), musicCard(), form,
    h('h2', { class: 'sec-title' }, `Les ${SECTIONS.length} sections`), list, ...favBlock,
    h('h2', { class: 'sec-title' }, 'Pour aller plus loin'), extras, footer());
}

function sectionView(id) {
  const sec = secById[id]; if (!sec) return notFound();
  const i = SECTIONS.indexOf(sec); const seen = new Set();
  store.set('last', sec.id);
  const ids = [...collectIds(sec)].sort((a, b) => srcIndex[a] - srcIndex[b]);
  const body = h('div', { class: 'prose' }, ...sec.blocs.map((b) => renderBlock(b, seen)));
  const prev = SECTIONS[i - 1], next = SECTIONS[i + 1];
  const live = h('p', { class: 'vh', role: 'status', id: 'live' });
  const favBtn = h('button', { type: 'button', class: 'btn ghost small act', id: 'fav-btn', 'aria-pressed': String(isFav(sec.id)) });
  const readBtn = h('button', { type: 'button', class: 'btn ghost small act', id: 'read-btn', 'aria-pressed': String(isRead(sec.id)) });
  const paint = () => {
    favBtn.replaceChildren(starIcon(), h('span', null, isFav(sec.id) ? 'Dans mes favoris' : 'Ajouter aux favoris')); favBtn.setAttribute('aria-pressed', String(isFav(sec.id)));
    readBtn.replaceChildren(checkIcon(), h('span', null, isRead(sec.id) ? 'Lue' : 'Marquer comme lue')); readBtn.setAttribute('aria-pressed', String(isRead(sec.id)));
  };
  favBtn.addEventListener('click', () => { const on = !isFav(sec.id); toggleIn('fav', sec.id, on); paint(); live.textContent = on ? 'Section ajoutée aux favoris.' : 'Section retirée des favoris.'; });
  readBtn.addEventListener('click', () => { const on = !isRead(sec.id); toggleIn('read', sec.id, on); paint(); live.textContent = on ? 'Section marquée comme lue.' : 'Section marquée comme non lue.'; });
  paint();
  const sentinel = h('div', { class: 'sentinel', 'aria-hidden': 'true' });
  view(sec.titre,
    h('nav', { class: 'crumb', 'aria-label': 'Fil d’Ariane' }, h('a', { href: '#/' }, '‹ Toutes les sections')),
    figure(sec.id),
    pageHead(`Section ${i + 1} sur ${SECTIONS.length} · ${sec.duree} de lecture`, sec.titre, sec.court),
    h('div', { class: 'actions' }, favBtn, readBtn), live,
    h('section', { class: 'retenir', 'aria-labelledby': 'rt' }, h('h2', { id: 'rt' }, 'L’essentiel'), h('ul', { class: 'list' }, ...sec.retenir.map((x) => h('li', null, x)))),
    body, disclaimer(),
    h('section', { class: 'fiche-src', 'aria-labelledby': 'fs' }, h('h2', { id: 'fs' }, 'Sources de cette section'),
      h('ul', { class: 'src-chips' }, ...ids.map((s) => h('li', null, h('a', { href: `#/sources/${s}` }, h('span', { class: 'n' }, `[${srcIndex[s]}]`), ' ', shortName(srcById[s]))))),
      h('p', null, h('a', { class: 'btn ghost', href: '#/sources' }, 'Voir le tableau complet des sources'))),
    h('nav', { class: 'pager', 'aria-label': 'Sections voisines' }, prev ? h('a', { class: 'btn ghost', href: `#/section/${prev.id}`, rel: 'prev' }, '‹ ', prev.titre) : h('span'), next ? h('a', { class: 'btn', href: `#/section/${next.id}`, rel: 'next' }, next.titre, ' ›') : h('span')),
    sentinel, footer());
  // Lecture : la section est marquée lue quand on atteint le bas de la page après avoir défilé.
  if ('IntersectionObserver' in window && !isRead(sec.id)) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting) && window.scrollY > 300 && sentinel.isConnected) { io.disconnect(); if (!isRead(sec.id)) { toggleIn('read', sec.id, true); paint(); live.textContent = 'Section marquée comme lue.'; } } }, { threshold: 0 });
    io.observe(sentinel); sectionIO?.disconnect(); sectionIO = io;
  }
}
let sectionIO = null;
function shortName(s) { return s.titre.length > 52 ? s.titre.slice(0, 50).trimEnd() + '…' : s.titre; }

function lexiqueView(focus) {
  const input = h('input', { id: 'lq', type: 'search', placeholder: 'Filtrer les termes…', autocomplete: 'off' });
  const ul = h('ul', { class: 'lex' });
  const sorted = [...LEXIQUE].sort((a, b) => a.terme.localeCompare(b.terme, 'fr'));
  const items = sorted.map((l) => {
    const li = h('li', { id: `lex-${l.id}`, class: 'lex-item' }, h('h2', null, l.terme), h('p', null, l.def), h('p', { class: 'cites-line' }, 'Sources :', cites(l.src)));
    ul.append(li); return { l, li };
  });
  const status = h('p', { class: 'muted', role: 'status', id: 'lex-status' });
  input.addEventListener('input', () => {
    const q = norm(input.value.trim()); let n = 0;
    items.forEach(({ l, li }) => { const ok = !q || norm(l.terme + ' ' + l.def + ' ' + l.variantes.join(' ')).includes(q); li.hidden = !ok; if (ok) n++; });
    status.textContent = q ? `${n} terme${n > 1 ? 's' : ''}` : '';
  });
  view('Lexique', pageHead(null, 'Lexique', 'Les mots difficiles, expliqués simplement. Dans les sections, les mots soulignés ouvrent leur définition.'),
    figure0('lexique'), h('div', { class: 'search-form single' }, h('label', { for: 'lq', class: 'vh' }, 'Filtrer le lexique'), input), status, ul,
    h('p', { class: 'muted' }, 'Définitions rédigées pour cette application à partir des sources indiquées.'), footer());
  if (focus && $(`#lex-${focus}`)) { const el = $(`#lex-${focus}`); el.classList.add('hl'); el.scrollIntoView({ block: 'start' }); }
}
function figure0(id) { return figure(id, true); }

/* ---------- recherche ---------- */
let INDEX = null;
function buildIndex() {
  const out = [];
  const flat = (b) => {
    if (b.t === 'p' || b.t === 'note' || b.t === 'h') return [b.x];
    if (b.t === 'ul') return [b.i.join(' · ')];
    if (b.t === 'cards') return b.items.map((c) => `${c.k}. ${c.x}`);
    if (b.t === 'regions') return b.items.map((c) => `${c.nom}. ${c.x}`);
    if (b.t === 'domaines') return b.items.map((c) => `${c.nom}. ${c.tag}. ${c.x.join(' ')}`);
    if (b.t === 'duo') return [`${b.oui.titre} ${b.oui.i.join(' · ')}`, `${b.non.titre} ${b.non.i.join(' · ')}`];
    if (b.t === 'stats') return [b.items.map((c) => `${c.n} ${c.l}`).join(' · ')];
    return [];
  };
  const clean = (t) => t.replace(/\*+/g, '');
  for (const s of SECTIONS) {
    let head = '';
    for (const b of s.blocs) {
      if (b.t === 'h') head = b.x;
      flat(b).forEach((t) => out.push({ type: 'Section', titre: head || s.titre, texte: clean(t), href: `#/section/${s.id}`, sec: s.titre }));
    }
    out.push({ type: 'Section', titre: s.titre, texte: s.court + ' ' + s.retenir.join(' '), href: `#/section/${s.id}`, sec: s.titre, top: true });
  }
  LEXIQUE.forEach((l) => out.push({ type: 'Lexique', titre: l.terme, texte: l.def, href: `#/lexique/${l.id}`, sec: 'Lexique', extra: l.variantes.join(' ') }));
  SOURCES.forEach((s) => out.push({ type: 'Source', titre: s.titre, texte: `${s.org} ${s.annee}`, href: `#/sources/${s.id}`, sec: 'Sources' }));
  out.forEach((r) => { r.n = norm(`${r.titre} ${r.texte} ${r.extra || ''}`); r.nt = norm(r.titre); });
  return out;
}
function search(q) {
  INDEX ||= buildIndex();
  const toks = norm(q).split(/\s+/).filter((t) => t.length >= 2);
  if (!toks.length) return [];
  const hits = [];
  for (const r of INDEX) {
    if (!toks.every((t) => r.n.includes(t))) continue;
    let sc = 0; toks.forEach((t) => { sc += r.nt.includes(t) ? 6 : 0; sc += r.n.split(t).length - 1; });
    if (r.type === 'Lexique') sc += 4; if (r.top) sc += 2;
    hits.push({ r, sc });
  }
  hits.sort((a, b) => b.sc - a.sc);
  const perSec = {}; const outHits = [];
  for (const { r } of hits) { const k = r.type + r.sec; perSec[k] = (perSec[k] || 0) + 1; if (perSec[k] <= 3) outHits.push(r); }
  return outHits.slice(0, 30);
}
function snippet(text, toks) {
  const n = norm(text); let at = -1;
  for (const t of toks) { const i = n.indexOf(t); if (i >= 0 && (at < 0 || i < at)) at = i; }
  let start = Math.max(0, at - 50); if (start > 0) { const sp = text.indexOf(' ', start); if (sp > 0 && sp < at) start = sp + 1; } const piece = text.slice(start, start + 170);
  return (start > 0 ? '… ' : '') + piece + (start + 170 < text.length ? ' …' : '');
}
function markInto(parent, text, toks) {
  const n = norm(text); const ranges = [];
  toks.forEach((t) => { let i = n.indexOf(t); while (i >= 0) { ranges.push([i, i + t.length]); i = n.indexOf(t, i + t.length); } });
  ranges.sort((a, b) => a[0] - b[0]);
  let pos = 0;
  for (const [a, b] of ranges) { if (a < pos) continue; if (a > pos) parent.append(text.slice(pos, a)); parent.append(h('mark', null, text.slice(a, b))); pos = b; }
  parent.append(text.slice(pos));
}
function searchView(q0) {
  const input = h('input', { id: 'sq', type: 'search', value: q0 || '', placeholder: 'Un mot, une région, une étude…', autocomplete: 'off', enterkeyhint: 'search' });
  const out = h('div', { class: 'results' });
  const status = h('p', { class: 'muted', role: 'status', id: 'sq-status' });
  let timer;
  const run = () => {
    const q = input.value.trim(); const toks = norm(q).split(/\s+/).filter((t) => t.length >= 2);
    out.replaceChildren();
    history.replaceState(null, '', q ? `#/recherche?q=${encodeURIComponent(q)}` : '#/recherche');
    if (!toks.length) { status.textContent = ''; out.append(h('p', { class: 'empty' }, 'Tapez au moins 2 lettres. Essayez « naloxone », « dopamine » ou « asthme ».')); return; }
    const res = search(q);
    status.textContent = res.length ? `${res.length} résultat${res.length > 1 ? 's' : ''}` : 'Aucun résultat';
    if (!res.length) { out.append(h('div', { class: 'empty' }, h('p', null, 'Rien ne correspond à « ', q, ' ». Essayez un autre mot, ou parcourez les sections.'), h('a', { class: 'btn ghost', href: '#/' }, 'Voir les sections'))); return; }
    const ul = h('ul', { class: 'res-hits' });
    res.forEach((r) => { const p = h('p', { class: 'hit-text' }); markInto(p, snippet(r.texte, toks), toks); const t = h('strong', { class: 'hit-t' }); markInto(t, r.titre, toks); ul.append(h('li', null, h('a', { class: 'hit', href: r.href }, h('span', { class: 'hit-type' }, r.type === r.sec ? r.type : `${r.type} · ${r.sec}`), t, p))); });
    out.append(ul);
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 120); });
  view('Recherche', pageHead(null, 'Recherche', 'Cherche dans les sections, le lexique et les sources.'),
    h('form', { class: 'search-form single', role: 'search', onsubmit: (e) => { e.preventDefault(); run(); input.blur(); } }, h('label', { for: 'sq', class: 'vh' }, 'Rechercher'), input, h('button', { type: 'submit', class: 'btn' }, 'Chercher')),
    status, out, footer());
  run();
}

/* ---------- quiz ---------- */
function quizView() {
  let i = 0, score = 0;
  const box = h('div', { class: 'quiz' });
  const best = () => store.get('quizBest', null);
  const start = () => { i = 0; score = 0; ask(); };
  const intro = () => {
    const b = best();
    box.replaceChildren(h('p', { class: 'lead' }, `${QUIZ.length} questions, avec une explication après chaque réponse. Rien n’est envoyé : seul votre meilleur score reste sur cet appareil.`),
      b != null && h('p', { class: 'best' }, `Meilleur score : ${b} sur ${QUIZ.length}`),
      h('button', { type: 'button', class: 'btn big', onclick: start }, 'Commencer le quiz'));
  };
  function ask() {
    const q = QUIZ[i]; let done = false;
    const name = `q${i}`;
    const fs = h('fieldset', { class: 'opts' }, h('legend', { id: 'qlegend' }, q.q));
    q.o.forEach((o, k) => fs.append(h('label', { class: 'opt' }, h('input', { type: 'radio', name, value: String(k) }), h('span', null, o))));
    const fb = h('div', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
    const go = h('button', { type: 'submit', class: 'btn big' }, 'Valider');
    const form = h('form', { class: 'qform', onsubmit: (e) => {
      e.preventDefault();
      if (done) { i++; if (i < QUIZ.length) ask(); else finish(); return; }
      const v = form.elements[name].value; if (v === '') { fb.replaceChildren(h('p', { class: 'warn' }, 'Choisissez une réponse.')); return; }
      done = true; const ok = Number(v) === q.a; if (ok) score++;
      fs.disabled = true;
      [...fs.querySelectorAll('.opt')].forEach((l, k) => { if (k === q.a) l.classList.add('good'); else if (String(k) === v) l.classList.add('bad'); });
      fb.replaceChildren(h('p', { class: ok ? 'ok' : 'ko' }, h('strong', null, ok ? 'Bonne réponse. ' : 'Pas tout à fait. '), ok ? '' : `La bonne réponse : ${q.o[q.a]}. `), h('p', null, q.e, cites(q.s)));
      go.textContent = i + 1 < QUIZ.length ? 'Question suivante' : 'Voir mon résultat'; go.focus();
    } }, fs, fb, go);
    box.replaceChildren(h('p', { class: 'qcount' }, `Question ${i + 1} sur ${QUIZ.length}`), h('progress', { max: QUIZ.length, value: i, 'aria-label': 'Avancement du quiz' }), form);
    fs.querySelector('input')?.focus({ preventScroll: true });
  }
  function finish() {
    const b = best(); const isBest = b == null || score > b; if (isBest) store.set('quizBest', score);
    box.replaceChildren(h('h2', { class: 'score' }, `${score} sur ${QUIZ.length}`), h('p', { class: 'lead', role: 'status' }, score >= 8 ? 'Très bien, vous avez bien compris l’essentiel.' : score >= 5 ? 'Bien. Les sections peuvent vous aider à revoir quelques points.' : 'C’est un début. Les sections sont là pour ça, prenez votre temps.'),
      isBest && h('p', { class: 'best' }, 'Nouveau meilleur score !'), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn big', onclick: start }, 'Recommencer'), h('a', { class: 'btn ghost big', href: '#/' }, 'Revoir les sections')));
    box.querySelector('h2').setAttribute('tabindex', '-1'); box.querySelector('h2').focus();
  }
  intro();
  view('Quiz', pageHead(null, 'Quiz', 'Testez ce que vous avez retenu.'), figure0('quiz'), box, footer());
}

/* ---------- sources ---------- */
function sourcesView(focus) {
  const rows = SOURCES.map((s, i) => {
    const secs = (sectionsBySource[s.id] || []).map((x) => (x === 'lexique' ? h('a', { href: '#/lexique' }, 'Lexique') : x === 'quiz' ? h('a', { href: '#/quiz' }, 'Quiz') : h('a', { href: `#/section/${x.id}` }, x.titre)));
    return h('tr', { id: `src-${s.id}` },
      h('td', { 'data-label': 'N°', class: 'c-n' }, `[${i + 1}]`),
      h('td', { 'data-label': 'Titre', class: 'c-t' }, h('div', null, externalLink(s.url, s.titre), h('span', { class: 'tag' }, s.langue))),
      h('td', { 'data-label': 'Auteurs / revue' }, s.org),
      h('td', { 'data-label': 'Année' }, s.annee),
      h('td', { 'data-label': 'Type' }, s.type),
      h('td', { 'data-label': 'Sections' }, h('ul', { class: 'sec-chips' }, ...secs.map((a) => h('li', null, a)))),
      h('td', { 'data-label': 'Lien', class: 'c-l' }, externalLink(s.url, s.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), 'url')));
  });
  const tbl = h('table', { class: 'src-table' }, h('caption', { class: 'vh' }, 'Sources utilisées'),
    h('thead', null, h('tr', null, ...['N°', 'Titre', 'Auteurs / revue', 'Année', 'Type', 'Sections', 'Lien'].map((x) => h('th', { scope: 'col' }, x)))), h('tbody', null, ...rows));
  view('Sources', pageHead(null, 'Sources', `Toutes les sources utilisées pour cette application : ${SOURCES.length} références, lues en ligne le ${CONSULTE}. Dans les sections, les numéros entre crochets, comme [1], renvoient à ce tableau.`),
    h('aside', { class: 'note' }, h('p', null, '**Important :** ce sont des documents publics, presque tous en anglais. Les chiffres cités viennent des résumés ou des textes de ces sources. Ils ne remplacent pas l’avis d’un médecin.'.split('**').map((t, k) => k % 2 ? h('strong', null, t) : t))),
    figure0('sources'), h('div', { class: 'table-wrap' }, tbl),
    h('p', { class: 'muted' }, 'Plusieurs études sont des essais sur de petits groupes, des volontaires sains ou des animaux (étude de 2024 sur la souris). La page indique ces limites à chaque fois.'), footer());
  if (focus && $(`#src-${focus}`)) { const el = $(`#src-${focus}`); el.classList.add('hl'); el.scrollIntoView({ block: 'center' }); }
}

function notFound() { view('Page introuvable', pageHead(null, 'Page introuvable', 'Cette page n’existe pas.'), h('p', null, h('a', { class: 'btn', href: '#/' }, 'Retour aux sections')), footer()); }

/* ---------- onglets ---------- */
const TABS = [
  ['accueil', 'Accueil', '#/', '<path d="M4 11.500 12 4l8 7.500"/><path d="M6 10v10h12V10"/>'],
  ['recherche', 'Recherche', '#/recherche', '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>'],
  ['lexique', 'Lexique', '#/lexique', '<path d="M5 19 9.500 5h1L15 19"/><path d="M7 14h6"/><path d="M18 8v11"/>'],
  ['quiz', 'Quiz', '#/quiz', '<circle cx="12" cy="12" r="8.500"/><path d="M9.500 9.500c0-3 5-3 5 0 0 2-2.500 2-2.500 4.500"/><path d="M12 17.200v.1"/>'],
  ['sources', 'Sources', '#/sources', '<path d="M7 3.500h7l4 4v13H7z"/><path d="M14 3.500v4h4"/><path d="M10 12h5M10 16h5"/>'],
];
function buildTabs() {
  const nav = $('#tabs');
  TABS.forEach(([id, label, href, d]) => nav.append(h('a', { href, 'data-tab': id }, svgIcon(d), h('span', null, label))));
}
function setTab(name) { document.querySelectorAll('#tabs a').forEach((a) => { if (a.dataset.tab === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }

/* ---------- routeur ---------- */
function route(first) {
  const raw = location.hash.replace(/^#\/?/, ''); const [path, query = ''] = raw.split('?'); const parts = path.split('/').filter(Boolean);
  const params = new URLSearchParams(query);
  const [a, b] = parts;
  sectionIO?.disconnect();
  if (a) muPause();
  if (!a) { setTab('accueil'); homeView(); }
  else if (a === 'section') { setTab('accueil'); sectionView(b); }
  else if (a === 'recherche') { setTab('recherche'); searchView(params.get('q') || ''); }
  else if (a === 'lexique') { setTab('lexique'); lexiqueView(b); }
  else if (a === 'quiz') { setTab('quiz'); quizView(); }
  else if (a === 'sources') { setTab('sources'); sourcesView(b); }
  else { setTab(''); notFound(); }
  if (!first) { if (!(a === 'sources' && b) && !(a === 'lexique' && b)) window.scrollTo(0, 0); if (!(a === 'recherche')) $('#h1')?.focus({ preventScroll: true }); }
}
let lastPath = '';
window.addEventListener('hashchange', () => { const p = location.hash.split('?')[0]; if (p === lastPath && p === '#/recherche') return; lastPath = p; route(false); });

/* ---------- boîte de définition ---------- */
const dlg = $('#gloss'); let opener = null;
document.addEventListener('click', (e) => {
  const t = e.target.closest('button.gloss'); if (!t) return;
  const l = lexById[t.dataset.term]; if (!l) return; opener = t;
  $('#gloss-t').textContent = l.terme; $('#gloss-d').textContent = l.def;
  const s = $('#gloss-s'); s.replaceChildren('Sources :', cites(l.src));
  $('#gloss-l').setAttribute('href', `#/lexique/${l.id}`);
  dlg.showModal();
});
$('#gloss-x').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('close', () => { opener?.focus(); });
dlg.addEventListener('click', (e) => { if (e.target.closest('a')) dlg.close(); });

/* ---------- installation et hors ligne ---------- */
let deferred = null; const installBtn = $('#install');
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; installBtn.hidden = false; });
installBtn.addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; installBtn.hidden = true; });
window.addEventListener('appinstalled', () => { installBtn.hidden = true; });
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

buildTabs(); lastPath = location.hash.split('?')[0]; route(true);
