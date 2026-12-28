import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { spawnSync } from 'node:child_process';

const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

test('search filters normalized aliases, updates URL and clears', () => {
  const handlers = {}, input = { value: '', addEventListener: (e, f) => handlers[e] = f, focus() { this.focused = true; } };
  const clear = { hidden: true, addEventListener: (e, f) => handlers['clear'] = f }, status = {}, search = { hidden: true };
  const card = { dataset: { search: 'Noor Noûr نور lumière' }, hidden: false };
  const section = { dataset: { letter: 'N' }, hidden: false, querySelectorAll: () => [card] };
  const letter = { dataset: { letter: 'N' }, hidden: false };
  const nodes = { '#search': input, '.search': search, '.search-status': status, '.clear-search': clear };
  const document = { querySelector: s => nodes[s], querySelectorAll: s => s === '.letter-section' ? [section] : [letter] };
  const location = { href: 'https://www.bebebonjour.com/prenoms/?q=NOUR' }; let url;
  runInNewContext(readFileSync('public/prenoms/prenoms.js', 'utf8'), { document, location, URL, history: { replaceState: (_, __, value) => { url = value; } } });
  assert.equal(search.hidden, false); assert.equal(card.hidden, false); assert.equal(status.textContent, '1 prénom');
  input.value = 'absent'; handlers.input(); assert.equal(card.hidden, true); assert.equal(section.hidden, true); assert.equal(letter.hidden, true);
  assert.equal(status.textContent, 'Aucun prénom trouvé pour « absent ».'); assert.match(String(url), /q=absent/);
  handlers.clear(); assert.equal(input.value, ''); assert.equal(input.focused, true); assert.equal(card.hidden, false);
});

test('generator discovers pages, preserves verses and removes stale pages', t => {
  const dir = mkdtempSync(join(tmpdir(), 'prenoms-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  cpSync('scripts', join(dir, 'scripts'), { recursive: true });
  cpSync('content', join(dir, 'content'), { recursive: true });
  cpSync('public/prenoms', join(dir, 'public/prenoms'), { recursive: true });
  const catalogPath = join(dir, 'content/prenoms/catalog-excerpt.json');
  const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
  catalog.zabriel = { canonical: { latin: 'Zabriel' }, aliases: { latin: ['Zabi'], arabic: [] }, gender: 'boy', general: [{ meaning: { fr: 'un <sens> "cité"' } }] };
  const verse = catalog.adam.religious.islam[0];
  catalog.adam.religious.islam = [{ verses: { ar: [], fr: [] } }, { verses: { ar: [{quote:'autre'}, ...verse.verses.ar], fr: [{quote:'autre'}, ...verse.verses.fr] } }];
  writeFileSync(catalogPath, JSON.stringify(catalog));
  const fixture = join(dir, 'content/prenoms/zabriel.md');
  writeFileSync(fixture, '---\nslug: /prenoms/zabriel/\ncatalog: zabriel\ntitle: Zabriel\nmeta_description: Un <sens> "cité"\n---\n\n# Zabriel : sens\n\nUn prénom.\n');
  const run = () => spawnSync(process.execPath, ['scripts/prenoms.mjs'], { cwd: dir, encoding: 'utf8' });
  let result = run(); assert.equal(result.status, 0, result.stderr);
  const read = p => readFileSync(join(dir, p), 'utf8');
  const index = read('public/prenoms/index.html'), sitemap = read('public/sitemap.xml');
  assert.match(sitemap, /<loc>https:\/\/www\.bebebonjour\.com\/catholique<\/loc>/);
  assert.match(index, /class="button" href="\/delivery\?annonce=musulmane">Commander<\/a>/);
  assert.match(index, /href="\/prenoms\/zabriel\/"/); assert.match(index, /un &lt;sens&gt; &quot;cité&quot;/);
  assert.match(sitemap, /<loc>https:\/\/www\.bebebonjour\.com\/prenoms\/zabriel\/<\/loc>/);
  assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].slice(0, 3).map(x => x[1]), ['https://www.bebebonjour.com/', 'https://www.bebebonjour.com/confidentialite/', 'https://www.bebebonjour.com/prenoms/']);
  for (const slug of ['adam', 'mohamed', 'inaya', 'noor', 'lina', 'zabriel']) {
    const html = read(`public/prenoms/${slug}/index.html`);
    const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
    assert.equal(scripts.length, 3); assert.match(scripts[1][0], /type="module" src="https:\/\/frictions\.havesomecode\.io\/f\.js\?p=bebebonjour"/); assert.match(scripts[2][0], /havesome-feedback\.havesomecode\.io\/widget\.js" data-project="bebebonjour"/); const graph = JSON.parse(scripts[0][1])['@graph'];
    assert.equal(graph[0]['@type'], 'Article'); assert.equal(graph[1]['@type'], 'BreadcrumbList');
    assert.equal(graph[1].itemListElement.at(-1).item, `https://www.bebebonjour.com/prenoms/${slug}/`);
    assert.match(html, /aria-label="Fil d’Ariane"/);
    const close = html.match(/Prénoms proches : ([\s\S]*?)<\/p>/)[1];
    assert.ok([...close.matchAll(/href="\/prenoms\/[^"]+\/"/g)].length <= 5);
    assert.ok(!close.includes(`href="/prenoms/${slug}/"`));
    if (['adam', 'mohamed', 'noor'].includes(slug)) {
      const quote = catalog[slug === 'mohamed' ? 'muhammad' : slug].religious.islam.at(-1).verses.ar.at(-1).quote;
      assert.ok(html.includes(esc(quote)));
      if (quote !== quote.normalize('NFC')) assert.ok(!html.includes(quote.normalize('NFC')));
    }
  }
  const graph = JSON.parse(index.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  assert.equal(graph[0]['@type'], 'CollectionPage'); assert.equal(graph[0].mainEntity.itemListElement.length, readdirSync(join(dir, 'content/prenoms')).filter(f => f.endsWith('.md')).length);
  assert.match(index, /<script src="\/prenoms\/prenoms.js" defer><\/script>/);
  const guide = 'annoncer-naissance-famille-au-pays', guideHtml = read(`public/guides/${guide}/index.html`), guidesIndex = read('public/guides/index.html');
  assert.match(guideHtml, /<p class="message-ar" lang="ar" dir="rtl">[^<]+<\/p>/);
  assert.match(guideHtml, /<strong>[^<]+<\/strong>/); assert.match(guideHtml, /<span lang="ar" dir="rtl">[^<]+<\/span>/);
  assert.match(guideHtml, /Autres guides :/); assert.match(index, /href="\/guides\/">nos guides/);
  assert.match(guidesIndex, new RegExp(`href="/guides/${guide}/"`));
  assert.match(sitemap, new RegExp(`<loc>https://www.bebebonjour.com/guides/${guide}/</loc>`));
  for (const html of [guideHtml, guidesIndex]) {
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    assert.equal(graph[0]['@type'], html === guideHtml ? 'Article' : 'CollectionPage');
    assert.equal(graph[1]['@type'], 'BreadcrumbList');
    if (html === guidesIndex) assert.equal(graph[0].mainEntity.itemListElement.length, 6);
  }
  const guidePath = join(dir, `content/guides/${guide}.md`), original = readFileSync(guidePath, 'utf8');
  writeFileSync(guidePath, original + '\n[Absent](/prenoms/absent/)\n');
  result = run(); assert.notEqual(result.status, 0); assert.match(result.stderr, /annoncer-naissance-famille-au-pays/); assert.match(result.stderr, /\/prenoms\/absent\//);
  const otherGuide = read('content/guides/choisir-prenom-francais-arabe.md');
  for (const field of ['title', 'meta_description']) {
    const value = otherGuide.match(new RegExp(`^${field}: (.*)$`, 'm'))[1];
    writeFileSync(guidePath, original.replace(new RegExp(`^${field}: .*$`, 'm'), `${field}: ${value}`));
    result = run(); assert.notEqual(result.status, 0); assert.match(result.stderr, /duplicate/);
  }
  rmSync(guidePath); result = run(); assert.equal(result.status, 0, result.stderr);
  assert.ok(!existsSync(join(dir, `public/guides/${guide}`)));
  rmSync(fixture); result = run(); assert.equal(result.status, 0, result.stderr);
  assert.ok(!existsSync(join(dir, 'public/prenoms/zabriel')));
  const adam = join(dir, 'content/prenoms/adam.md'); writeFileSync(adam, readFileSync(adam, 'utf8').replace('Et Il apprit à Adam', 'Altéré à Adam'));
  result = run(); assert.notEqual(result.status, 0); assert.match(result.stderr, /adam\.md/);
});
