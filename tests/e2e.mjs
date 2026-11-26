// Test Playwright 412x915. Usage : node tests/e2e.mjs [URL de base] [--shots]   (défaut : serveur local à lancer soi-même)
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
const BASE = (process.argv.find((a) => /^https?:/.test(a)) || 'http://localhost:38417/').replace(/\/?$/, '/');
const SHOTS = '/workspace/qa/effet-placebo';
const live = !/localhost|127\.0\.0\.1/.test(BASE);
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-CA' });
const page = await ctx.newPage();
const errs = []; let pass = 0, fail = 0;
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.text()); });
page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(BASE)) errs.push(`HTTP ${r.status()} ${r.url()}`); });
const ok = (c, msg) => { if (c) { pass++; } else { fail++; console.log('  ✗ ' + msg); } };
const go = async (h = '') => { await page.goto('about:blank'); await page.goto(BASE + h); await page.waitForSelector('#h1'); };

// 1. accueil
await go();
ok(await page.locator('html').getAttribute('lang') === 'fr', 'lang=fr');
ok(await page.locator('h1').count() === 1, 'un seul h1 (accueil)');
ok(await page.locator('ol.cards .card').count() === 8, '8 cartes de sections');
ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'pas de défilement horizontal');
ok((await page.locator('.rappel').innerText()).includes('ne remplace pas'), 'rappel « pas un avis médical » sur l’accueil');
ok((await page.locator('.rappel').innerText()).includes('N’arrêtez ni'), 'rappel : ne jamais arrêter un traitement sans médecin');
ok((await page.locator('#pg-count').innerText()).startsWith('0 section sur 8'), 'progression : 0 section sur 8 au départ');

ok(await page.locator('#mu-play').count() === 1, 'accueil : bouton Lire de la chanson');
ok((await page.locator('.music-card .mu-title').innerText()) === 'Placebo Power', 'titre Placebo Power');
ok((await page.getAttribute('#mu-suno', 'href')) === 'https://suno.com/s/Nbjpkoz0MqpQQM98', 'lien Ouvrir sur Suno');
ok(await page.locator('audio').count() === 0, 'pas d’élément audio avant le toucher');
await page.click('#mu-play');
await page.waitForFunction(() => { const a = document.querySelector('audio'); return a && a.src.includes('6110c310-4c9e-464a-9a6c-af4a01d70547') && !a.paused; }, null, { timeout: 20000 });
ok(true, 'lecture : l’audio public démarre après le toucher');
await page.click('#mu-play');
await page.waitForFunction(() => { const a = document.querySelector('audio'); return a && a.paused; }, null, { timeout: 8000 });
ok(true, 'pause');

// 2. chaque section
const ids = await page.$$eval('ol.cards .card', (a) => a.map((x) => x.getAttribute('href').split('/').pop()));
const srcIds = await page.evaluate(async () => (await import('./js/sources.js')).SOURCES.map((s) => s.id));
for (const id of ids) {
  await go('#/section/' + id);
  ok(await page.locator('h1').count() === 1, `${id}: un h1`);
  ok(await page.locator('.rappel').count() >= 1, `${id}: rappel`);
  ok(await page.locator('.fiche-src .src-chips li').count() >= 1, `${id}: sources de la section`);
  const levels = await page.$$eval('main h1,main h2,main h3,main h4', (a) => a.map((x) => +x.tagName[1]));
  ok(levels.every((l, i) => i === 0 || l <= levels[i - 1] + 1), `${id}: niveaux de titres sans saut`);
  const hrefs = await page.$$eval('a.cite', (a) => a.map((x) => x.getAttribute('href').split('/').pop()));
  ok(hrefs.every((h) => srcIds.includes(h)), `${id}: toutes les citations pointent vers une source`);
  ok(hrefs.length >= 3, `${id}: citations dans le texte (${hrefs.length})`);
}
// dépliants (mécanismes : régions ; preuves : domaines)
await go('#/section/mecanismes');
ok(await page.locator('.acc details').count() === 5, 'mécanismes : 5 régions du cerveau');
await page.locator('.acc details summary').first().click();
ok(await page.locator('.acc details[open]').count() === 1, 'une région s’ouvre');
const regs = await page.$$eval('.acc summary', (a) => a.map((x) => x.textContent));
for (const need of ['Thalamus', 'insula', 'somatosensoriel', 'Ganglions', 'préfrontal']) ok(regs.some((r) => r.includes(need)), `région « ${need} » présente`);
await go('#/section/preuves');
ok(await page.locator('.acc details').count() === 7, 'preuves : 7 domaines');
const doms = (await page.$$eval('.acc summary', (a) => a.map((x) => x.textContent))).join(' ');
for (const need of ['Douleur', 'Nausées', 'Dépression', 'intestin irritable', 'Migraine', 'Parkinson', 'Asthme']) ok(doms.includes(need), `domaine « ${need} »`);
await go('#/section/possible-ou-non');
ok(await page.locator('.duo-yes').count() === 1 && await page.locator('.duo-no').count() === 1, 'possible ou non : deux colonnes');
ok(await page.locator('.stat').count() === 4, 'asthme : 4 chiffres');

// 3. lexique lié depuis le texte
await go('#/section/mecanismes');
const gl = page.locator('button.gloss').first();
ok(await gl.count() === 1, 'termes du lexique liés dans le texte');
await gl.click();
ok(await page.locator('dialog#gloss[open]').count() === 1, 'définition ouverte');
ok((await page.locator('#gloss-d').innerText()).length > 20, 'définition non vide');
await page.keyboard.press('Escape');
ok(await page.locator('dialog#gloss[open]').count() === 0, 'définition fermée (Échap)');
await go('#/lexique');
const nLex = await page.locator('.lex-item').count();
ok(nLex >= 30, `lexique : ${nLex} termes`);
await page.fill('#lq', 'dopamine');
ok(await page.locator('.lex-item:not([hidden])').count() >= 1, 'filtre du lexique');
await go('#/lexique/naloxone');
ok(await page.locator('#lex-naloxone.hl').count() === 1, 'lien direct vers un terme');

// 4. recherche (sans accents)
await go('#/recherche?q=naloxone');
ok(await page.locator('.hit').count() >= 3, 'recherche : résultats pour « naloxone »');
await page.fill('#sq', 'serotonine');
await page.waitForTimeout(300);
ok(await page.locator('.hit').count() >= 2, 'recherche sans accent : « serotonine » trouve « sérotonine »');
await page.fill('#sq', 'Ecole');
await page.fill('#sq', 'meta-analyse');
await page.waitForTimeout(300);
ok(await page.locator('.hit').count() >= 2, 'recherche : « meta-analyse » sans accent');
await page.fill('#sq', 'zzzzqq');
await page.waitForTimeout(300);
ok(await page.locator('.empty').count() === 1, 'recherche : état vide');
await go('#/');
await page.fill('#hq', 'asthme'); await page.keyboard.press('Enter');
await page.waitForSelector('.hit');
ok(page.url().includes('recherche?q=asthme'), 'recherche depuis l’accueil');

// 5. quiz
const quiz = await page.evaluate(async () => (await import('./js/quiz.js')).QUIZ);
ok(quiz.length === 12, 'quiz : 12 questions');
await go('#/quiz');
await page.evaluate(() => localStorage.removeItem('placebo.quizBest'));
await page.click('text=Commencer le quiz');
for (let i = 0; i < quiz.length; i++) {
  await page.locator('.opt input').nth(quiz[i].a).check();
  await page.click('button[type=submit]');
  ok(await page.locator('.feedback .ok').count() === 1, `quiz Q${i + 1} : bonne réponse reconnue`);
  ok((await page.locator('.feedback').innerText()).length > 40, `quiz Q${i + 1} : explication`);
  await page.click('button[type=submit]');
}
ok((await page.locator('.score').innerText()).startsWith('12 sur 12'), 'quiz : score 12/12');
await go('#/quiz');
ok((await page.locator('.best').innerText()).includes('12 sur 12'), 'quiz : meilleur score gardé après rechargement');
await page.click('text=Commencer le quiz');
await page.locator('.opt input').nth((quiz[0].a + 1) % 4).check(); await page.click('button[type=submit]');
ok(await page.locator('.feedback .ko').count() === 1 && await page.locator('.opt.good').count() === 1, 'quiz : mauvaise réponse corrigée');

// 6. favoris et progression
await page.evaluate(() => { localStorage.removeItem('placebo.read'); localStorage.removeItem('placebo.fav'); localStorage.removeItem('placebo.last'); });
await go('#/section/mecanismes');
await page.click('#fav-btn');
ok(await page.locator('#fav-btn[aria-pressed="true"]').count() === 1, 'favori : bouton activé');
await page.click('#read-btn');
ok(await page.locator('#read-btn[aria-pressed="true"]').count() === 1, 'lecture : « Lue » activé');
await page.reload(); await page.waitForSelector('#h1');
ok(await page.locator('#fav-btn[aria-pressed="true"]').count() === 1 && await page.locator('#read-btn[aria-pressed="true"]').count() === 1, 'favori et lecture gardés après rechargement');
await go();
ok(await page.locator('#favs .card').count() === 1, 'accueil : section « Mes favoris »');
ok((await page.locator('#pg-count').innerText()).startsWith('1 section sur 8'), 'accueil : progression 1 sur 8');
ok((await page.locator('.cards .card').nth(3).innerText()).includes('Lue'), 'carte marquée « Lue »');
// lecture automatique : atteindre le bas de la section la marque comme lue
await go('#/section/definition');
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.waitForTimeout(500);
ok(await page.locator('#read-btn[aria-pressed="true"]').count() === 1, 'lecture automatique en bas de page');
await go();
ok((await page.locator('#pg-count').innerText()).startsWith('2 sections sur 8'), 'accueil : progression 2 sur 8');
await page.click('#pg-reset');
ok((await page.locator('#pg-count').innerText()).startsWith('0 section sur 8'), 'progression remise à zéro');
await page.evaluate(() => localStorage.removeItem('placebo.fav'));

// 7. sources : tableau
await go('#/sources');
const nRows = await page.locator('.src-table tbody tr').count();
ok(nRows === srcIds.length, `sources : ${nRows} lignes`);
ok(await page.locator('.src-table tbody tr:not(:has(.sec-chips li))').count() === 0, 'chaque source liée à une section');
ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sources : lisible à 412 px sans défilement horizontal');
await go('#/sources/harvard');
ok(await page.locator('#src-harvard.hl').count() === 1, 'lien direct vers une source');
const ext = await page.$$eval('.src-table td.c-l a', (a) => a.map((x) => x.href));
ok(ext.length === srcIds.length, 'sources : un lien cliquable par ligne');
const secLinks = await page.$$eval('.src-table .sec-chips a', (a) => a.length);
ok(secLinks >= 40, `sources : ${secLinks} liens vers des sections`);

// 7b. pas d’astérisques bruts (*italique* / **gras**) dans les pages rendues
{
  const routes = ['', ...ids.map((id) => `#/section/${id}`), '#/lexique', '#/quiz', '#/sources', '#/recherche?q=placebo'];
  for (const r of routes) {
    await go(r);
    await page.$$eval('details', (ds) => ds.forEach((d) => { d.open = true; }));
    const leftover = await page.$eval('#main', (el) => {
      const t = el.innerText;
      const i = t.indexOf('*');
      return i < 0 ? '' : t.slice(Math.max(0, i - 24), i + 24).replace(/\s+/g, ' ');
    });
    ok(!leftover, `${r || 'accueil'} : pas d’astérisque brut` + (leftover ? ` (« ${leftover} »)` : ''));
  }
}

// 8. cibles tactiles >= 44 px
const small = [];
for (const [route, sel] of [['', '.btn,.card,.tile,.tabs a,.brand,input[type=search]'], ['#/section/mecanismes', '.btn,.src-chips a,.crumb a,.tabs a,button.gloss,a.cite,summary'], ['#/section/preuves', 'summary,.btn'], ['#/sources', '.sec-chips a,.src-table a.url,.c-t a'], ['#/recherche?q=douleur', '.hit']]) {
  await go(route);
  const r = await page.$$eval(sel, (els) => els.filter((e) => e.offsetParent).map((e) => { const b = e.getBoundingClientRect(); return { s: e.className || e.tagName, w: Math.round(b.width), h: Math.round(b.height) }; }).filter((x) => x.h < 44 || x.w < 44));
  r.forEach((x) => small.push(`${route} ${x.s} ${x.w}x${x.h}`));
}
ok(small.length === 0, 'cibles tactiles >= 44 px : ' + small.slice(0, 5).join(' | '));

// 8b. le centre de chaque gloss / citation appartient à l’élément (toutes les fiches)
const miss = [];
for (const id of ids) {
  await go('#/section/' + id);
  await page.$$eval('details', (ds) => ds.forEach((d) => { d.open = true; }));
  const n = await page.locator('button.gloss, a.cite').count();
  for (let i = 0; i < n; i++) {
    const loc = page.locator('button.gloss, a.cite').nth(i);
    await loc.evaluate((e) => {
      const header = 64, footer = 88;
      const b0 = e.getBoundingClientRect();
      const cy = b0.top + b0.height / 2;
      const mid = header + (innerHeight - footer - header) / 2;
      if (cy < header || cy > innerHeight - footer) window.scrollBy(0, cy - mid);
    });
    const r = await loc.evaluate((e) => {
      const b = e.getBoundingClientRect();
      const x = b.left + b.width / 2, y = b.top + b.height / 2;
      const top = document.elementFromPoint(x, y);
      return { ok: !!(top && (top === e || e.contains(top))), t: (e.textContent || '').trim().slice(0, 40), w: +b.width.toFixed(2), h: +b.height.toFixed(2), cls: e.className, hit: top ? ((top.className || '') + ' ' + top.tagName).trim() : 'null' };
    });
    if (!r.ok) miss.push(`${id} «${r.t}» ${r.w}x${r.h} -> ${r.hit}`);
    if (r.w < 44 || r.h < 44) miss.push(`${id} «${r.t}» ${r.cls} ${r.w}x${r.h} < 44`);
  }
}
ok(miss.length === 0, 'elementFromPoint au centre = l’élément : ' + miss.slice(0, 6).join(' | '));

// 9. manifeste + installabilité
const mres = await page.request.get(BASE + 'manifest.webmanifest'); const man = await mres.json();
ok(mres.status() === 200 && man.display === 'standalone' && man.lang === 'fr' && man.name && man.short_name, 'manifeste : champs de base');
ok(man.icons.some((i) => i.sizes === '192x192') && man.icons.some((i) => i.sizes === '512x512') && man.icons.some((i) => i.purpose === 'maskable'), 'manifeste : icônes 192, 512, maskable');
for (const i of man.icons) { const r = await page.request.get(new URL(i.src, BASE + 'manifest.webmanifest').href); ok(r.status() === 200, 'icône ' + i.src); }
ok(new URL(man.start_url, BASE).href.startsWith(new URL(man.scope, BASE).href), 'start_url dans le scope');
{
  const tmp = fs.mkdtempSync('/tmp/placebo-pw-');
  const pc = await chromium.launchPersistentContext(tmp, { executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'], viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  const pp = pc.pages()[0] || await pc.newPage();
  await pp.goto(BASE); await pp.waitForSelector('#h1'); await pp.evaluate(() => navigator.serviceWorker.ready);
  const cdp = await pc.newCDPSession(pp);
  const inst = await cdp.send('Page.getInstallabilityErrors');
  ok(inst.installabilityErrors.length === 0, 'installable (aucune erreur Chrome) : ' + JSON.stringify(inst.installabilityErrors));
  const pm = await cdp.send('Page.getAppManifest');
  ok(!pm.errors?.length, 'manifeste sans erreur : ' + JSON.stringify(pm.errors));
  await pc.close(); fs.rmSync(tmp, { recursive: true, force: true });
}

// 10. service worker + hors ligne
await go();
await page.evaluate(() => navigator.serviceWorker.ready);
await page.reload(); await page.waitForSelector('#h1');
const sw = await page.evaluate(async () => ({ ctrl: !!navigator.serviceWorker.controller, keys: await caches.keys() }));
ok(sw.ctrl, 'service worker actif et contrôle la page');
ok(sw.keys.length === 1 && /^placebo-\d+\.\d+\.\d+/.test(sw.keys[0]), 'cache versionné : ' + sw.keys);
await ctx.setOffline(true);
await page.reload(); await page.waitForSelector('#h1');
ok(await page.locator('ol.cards .card').count() === 8, 'hors ligne : l’accueil se charge');
await page.goto(BASE + '#/section/mecanismes'); await page.waitForSelector('#h1');
ok((await page.locator('h1').innerText()) === 'Mécanismes dans le cerveau', 'hors ligne : une section s’ouvre');
await page.goto(BASE + '#/sources'); await page.waitForSelector('.src-table');
ok(await page.locator('.src-table tbody tr').count() === srcIds.length, 'hors ligne : tableau des sources');
await page.goto(BASE + '#/quiz'); await page.waitForSelector('text=Commencer le quiz');
ok(true, 'hors ligne : quiz');
await ctx.setOffline(false);

// 11. captures
if (process.argv.includes('--shots')) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const tag = live ? 'live' : 'local';
  await go(); await page.screenshot({ path: path.join(SHOTS, `01-accueil-${tag}.png`) });
  await go('#/section/mecanismes'); await page.locator('.acc').first().scrollIntoViewIfNeeded(); await page.locator('.acc summary').first().click(); await page.evaluate(() => window.scrollBy(0, -120)); await page.screenshot({ path: path.join(SHOTS, `02-mecanismes-${tag}.png`) });
  await go('#/sources'); await page.locator('.src-table tbody tr').nth(0).scrollIntoViewIfNeeded(); await page.evaluate(() => window.scrollBy(0, -60)); await page.screenshot({ path: path.join(SHOTS, `03-sources-${tag}.png`) });
}

// 12. console
const real = errs.filter((e) => !/Failed to load resource: net::ERR_INTERNET_DISCONNECTED/.test(e) && !/ERR_INTERNET_DISCONNECTED/.test(e));
ok(real.length === 0, 'console propre : ' + real.slice(0, 3).join(' | '));
await browser.close();
console.log(`${fail ? 'ÉCHEC' : 'TOUT EST OK'} : ${pass} contrôles réussis, ${fail} échecs (${BASE})`);
process.exit(fail ? 1 : 0);
