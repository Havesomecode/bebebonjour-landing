import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const catalog = JSON.parse(read('content/prenoms/catalog-excerpt.json'));
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// Non-breaking spaces, so French punctuation never starts a line.
const french = s => s.replace(/ (?=[?!:;»])|(?<=«) /g, '\u00a0');
function text(s) {
  return french(s).split(/([\u0600-\u06ff]+(?:[\s\u0600-\u06ff]*[\u0600-\u06ff])?)/g).map((part, i) => i % 2 ? `<span lang="ar" dir="rtl">${escape(part)}</span>` : escape(part)).join('');
}
function inline(s) {
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  return s.split(pattern).map(part => {
    if (part.startsWith('**') && part.endsWith('**')) return `<strong>${text(part.slice(2, -2))}</strong>`;
    if (part.startsWith('*') && part.endsWith('*')) return `<em>${text(part.slice(1, -1))}</em>`;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const url = link[2].replace(/^https:\/\/www\.bebebonjour\.com(?=\/)/, '');
      if (!url.startsWith('/') || url.startsWith('//')) throw new Error(`Unexpected link: ${url}`);
      return `<a href="${escape(url)}">${text(link[1])}</a>`;
    }
    return text(part);
  }).join('');
}
const looseFrench = s => s.replace(/^\s*«\s*/, '').replace(/\s*»\s*$/, '').replace(/[.\s]+$/, '').replaceAll('’', "'").normalize('NFC');
function renderBody(body, entry) {
  return body.trim().split(/\n\s*\n/).map(block => {
    const lines = block.split('\n');
    if (lines[0].startsWith('> ')) {
      if (lines.length !== 3 || lines.some(line => !line.startsWith('> '))) throw new Error('Expected a three-line verse');
      const [ar, fr, citation] = lines.map(line => line.slice(2));
      let originalAr, originalFr;
      for (const { verses } of entry?.religious?.islam || []) {
        for (let i = 0; i < (verses?.ar?.length || 0); i++) {
          const a = verses.ar[i]?.quote, f = verses.fr?.[i]?.quote;
          if (a && f && ar.normalize('NFC') === a.normalize('NFC') && looseFrench(fr) === looseFrench(f)) [originalAr, originalFr] = [a, f];
        }
      }
      if (!originalAr) throw new Error('Draft verse differs from catalog');
      return `<blockquote>\n  <p class="verse-ar" lang="ar" dir="rtl">${escape(originalAr)}</p>\n  <p class="verse-fr">« ${escape(originalFr)} »</p>\n  <cite>${escape(citation)}</cite>\n</blockquote>`;
    }
    if (lines.every(line => line.startsWith('- '))) return `<ul>\n${lines.map(line => `  <li>${inline(line.slice(2))}</li>`).join('\n')}\n</ul>`;
    const heading = block.match(/^(#{1,2}) (.*)$/);
    if (heading) return `<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`;
    if (lines.length !== 1) throw new Error('Unexpected multiline paragraph');
    if (/^[\u0600-\u06ff\s]+$/.test(block) && /[\u0600-\u06ff]/.test(block)) return `<p class="message-ar" lang="ar" dir="rtl">${escape(block)}</p>`;
    return `<p>${inline(block)}</p>`;
  }).join('\n');
}
const host = 'https://www.bebebonjour.com';
const org = { '@type': 'Organization', '@id': `${host}/#organization`, name: 'Bébé Bonjour', url: `${host}/` };
const json = value => JSON.stringify(value).replaceAll('<', '\\u003c');
const breadcrumb = items => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: host + path })) });
const trail = items => `<nav class="breadcrumb" aria-label="Fil d’Ariane">${items.map(([name, path], i) => i === items.length - 1 ? `<span aria-current="page">${escape(name)}</span>` : `<a href="${path}">${escape(name)}</a>`).join(' <span aria-hidden="true">›</span> ')}</nav>`;
const homeTrail = [['Accueil', '/'], ['Prénoms', '/prenoms/']];
function shell({ title, description, path, type, graph, body, footer = '', script = '' }) {
  const url = host + path;
  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="${type}">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:locale" content="fr_FR">
  <meta property="og:site_name" content="Bébé Bonjour">
  <meta name="theme-color" content="#f5f0e6">
  <link rel="icon" href="/favicon.ico">
  <link rel="stylesheet" href="/prenoms/prenoms.css">
  <script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': graph })}</script>
  ${script}
  <script type="module" src="https://frictions.havesomecode.io/f.js?p=bebebonjour"></script>
</head>
<body>
  <header class="site-header">
    <a class="wordmark" href="/" aria-label="Bébé Bonjour, accueil"><span>Bébé</span> Bonjour</a>
    <a class="button" href="/delivery?annonce=musulmane">Commander</a>
  </header>
  ${body}
  <footer>
    <a class="wordmark" href="/">Bébé Bonjour</a>
    <p>Faire-part de naissance à écouter · Français &amp; arabe</p>
    <p><a href="/prenoms/">Sens des prénoms</a> · <a href="/guides/">Guides</a> · <a href="/exemple/amal/">Écouter l’exemple d’Amal</a></p>
    <p>© 2026 Bébé Bonjour · <a href="/confidentialite/">Confidentialité</a></p>
    ${footer}
  </footer>
  <script src="https://havesome-feedback.havesomecode.io/widget.js" data-project="bebebonjour" data-color="#2f5443" defer></script>
</body>
</html>
`;
}
function loadPages(section) {
  return readdirSync(resolve(root, `content/${section}`)).filter(file => file.endsWith('.md')).map(file => {
    try {
      const slug = file.slice(0, -3);
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new Error('Invalid filename');
      const match = read(`content/${section}/${file}`).match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
      if (!match) throw new Error('Invalid front matter');
      const meta = Object.fromEntries(match[1].split('\n').map(line => { const at = line.indexOf(': '); if (at < 1) throw new Error(`Invalid field: ${line}`); return [line.slice(0, at), line.slice(at + 2)]; }));
      if (meta.slug !== `/${section}/${slug}/` || !meta.title || !meta.meta_description || (section === 'prenoms' && !Object.hasOwn(catalog, meta.catalog))) throw new Error('Invalid metadata');
      const heading = match[2].match(/^# (.+)$/m)?.[1];
      const name = section === 'prenoms' ? heading?.split(/\s+(?=\(|:)/)[0]?.trim() : meta.title;
      if (!heading || !name || (section === 'prenoms' && name === heading)) throw new Error('Missing displayed name');
      const entry = catalog[meta.catalog];
      return { slug, meta, heading, name, entry, body: renderBody(match[2], entry) };
    } catch (error) { throw new Error(`${file}: ${error.message}`); }
  }).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}
const pages = loadPages('prenoms'), guides = loadPages('guides');
const guideTrail = [['Accueil', '/'], ['Guides', '/guides/']];
const guideLinks = list => list.map(p => `<a href="${p.meta.slug}">${escape(p.meta.title)}</a>`).join(' · ');
function articlePage(page, items, footer) {
  const { meta, heading, body } = page, url = host + meta.slug;
  return shell({ title: meta.title, description: meta.meta_description, path: meta.slug, type: 'article',
    graph: [{ '@type': 'Article', headline: heading, description: meta.meta_description, inLanguage: 'fr', url, mainEntityOfPage: url, author: org, publisher: org }, breadcrumb(items)],
    body: `<main><article>\n${trail(items)}\n${body}\n</article></main>`, footer });
}
function namePage(page) {
  const { meta, name, entry } = page;
  const peers = pages.filter(p => p.entry.gender === entry.gender);
  const at = peers.indexOf(page), close = [];
  for (const offset of [-2, -1, 1, 2, 3]) {
    const other = peers[(at + offset + peers.length * 2) % peers.length];
    if (other !== page && !close.includes(other)) close.push(other);
  }
  const links = [...close.map(p => `<a href="${p.meta.slug}">${escape(p.name)}</a>`), '<a href="/prenoms/">Tous les prénoms</a>'].join(' · ');
  return articlePage(page, [...homeTrail, [name, meta.slug]], `<p>Prénoms proches : ${links}</p><p>Guides : ${guideLinks(guides)}</p>`);
}
const title = 'Sens des prénoms en français et en arabe | Bébé Bonjour';
const description = 'Cherchez un prénom et lisez son sens, son origine, ses orthographes et son écriture en arabe.';
const groups = new Map();
for (const p of pages) { const letter = p.name.normalize('NFD').replace(/\p{M}/gu, '')[0].toUpperCase(); if (!groups.has(letter)) groups.set(letter, []); groups.get(letter).push(p); }
const letters = [...groups.keys()];
const sections = letters.map(letter => `<section class="letter-section" data-letter="${escape(letter)}"><h2 id="lettre-${letter.toLowerCase()}">${escape(letter)}</h2><ul>${groups.get(letter).map(p => {
  const e = p.entry, meaning = e.general[0].meaning.fr;
  const search = [p.name, e.canonical?.latin, e.canonical?.arabic, ...(e.aliases?.latin || []), ...(e.aliases?.arabic || []), meaning].filter(Boolean).join(' ');
  return `<li data-search="${escape(search)}"><a class="name-card" href="${p.meta.slug}"><span class="name-card-heading"><span class="name-latin">${escape(p.name)}</span>${e.canonical?.arabic ? `<span class="name-arabic" lang="ar" dir="rtl">${escape(e.canonical.arabic)}</span>` : ''}</span><span class="name-meaning">${escape(meaning)}</span></a></li>`;
}).join('')}</ul></section>`).join('\n');
const index = shell({ title, description, path: '/prenoms/', type: 'website',
  graph: [{ '@type': 'CollectionPage', name: title, description, url: host + '/prenoms/', inLanguage: 'fr', isPartOf: { '@id': `${host}/#website` }, publisher: org, mainEntity: { '@type': 'ItemList', itemListElement: pages.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: host + p.meta.slug })) } }, breadcrumb(homeTrail)],
  script: '<script src="/prenoms/prenoms.js" defer></script>',
  body: `<main class="index-main">${trail(homeTrail)}<h1>Que veut dire son prénom ?</h1><p>Cherchez un prénom pour lire son sens, son origine et ses orthographes.</p><p>Pour l’annoncer ensuite, lisez <a href="/guides/">nos guides</a>.</p><div class="search" hidden><label for="search">Chercher un prénom</label><input id="search" type="search" placeholder="Noor, Mohammed, نور…"><p class="search-status" aria-live="polite"></p><button type="button" class="clear-search" hidden>Effacer la recherche</button></div><nav class="letters" aria-label="Aller à une lettre">${letters.map(l => `<a href="#lettre-${l.toLowerCase()}" data-letter="${escape(l)}">${escape(l)}</a>`).join('')}</nav>${sections}</main>` });
const guideTitle = 'Guides : annoncer une naissance en français et en arabe | Bébé Bonjour';
const guideDescription = 'Textes de faire-part, félicitations, réponses à mabrouk et invitation à l’aqiqa, en arabe avec leur traduction française, prêts à copier.';
const guideIndex = shell({ title: guideTitle, description: guideDescription, path: '/guides/', type: 'website',
  graph: [{ '@type': 'CollectionPage', name: guideTitle, description: guideDescription, url: host + '/guides/', inLanguage: 'fr', isPartOf: { '@id': `${host}/#website` }, publisher: org, mainEntity: { '@type': 'ItemList', itemListElement: guides.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: host + p.meta.slug })) } }, breadcrumb(guideTrail)],
  body: `<main class="index-main">${trail(guideTrail)}<h1>Annoncer une naissance en français et en arabe</h1><p>Des textes à copier, en arabe avec leur traduction, et des repères pour choisir le prénom.</p><ul class="guide-list">${guides.map(p => `<li><a class="name-card" href="${p.meta.slug}"><span class="name-latin">${text(p.meta.title)}</span><span class="name-meaning">${escape(p.meta.meta_description)}</span></a></li>`).join('')}</ul></main>` });
const rendered = new Map([['/prenoms/', index], ['/guides/', guideIndex],
  ...pages.map(p => [p.meta.slug, namePage(p)]),
  ...guides.map(p => [p.meta.slug, articlePage(p, [...guideTrail, [p.name, p.meta.slug]], `<p>Autres guides : ${guideLinks(guides.filter(other => other !== p))}</p>`)])]);
const titles = new Map(), descriptions = new Map();
for (const [path, html] of rendered) {
  for (const [pattern, seen, label] of [[/<title>(.*?)<\/title>/, titles, 'title'], [/<meta name="description" content="([^"]*)">/, descriptions, 'meta description']]) {
    const value = html.match(pattern)[1];
    if (seen.has(value)) throw new Error(`${path}: duplicate ${label} with ${seen.get(value)}`);
    seen.set(value, path);
  }
  for (const [, link] of html.matchAll(/<a\b[^>]*\bhref="(\/(?:prenoms|guides)\/[^"]*)"/g)) if (!rendered.has(link)) throw new Error(`${path}: broken link ${link}`);
}
const output = resolve(root, 'public/prenoms'), guideOutput = resolve(root, 'public/guides');
for (const item of readdirSync(output, { withFileTypes: true })) if (item.isDirectory()) rmSync(resolve(output, item.name), { recursive: true });
rmSync(guideOutput, { recursive: true, force: true });
for (const [path, html] of rendered) { const dir = resolve(root, 'public', '.' + path); mkdirSync(dir, { recursive: true }); writeFileSync(resolve(dir, 'index.html'), html); }
const urls = ['/', '/confidentialite/', '/prenoms/', ...pages.map(p => p.meta.slug), '/guides/', ...guides.map(p => p.meta.slug), '/neutre', '/catholique'];
writeFileSync(resolve(root, 'public/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(url => `  <url><loc>${host}${url}</loc></url>`).join('\n')}\n</urlset>\n`);
