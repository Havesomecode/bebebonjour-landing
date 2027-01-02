import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "vite";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const [html, script, shared, home] = await Promise.all(["../catholique/index.html", "../src/catholique.js", "../src/shared.js", "../index.html"].map(read));

// What a reader sees: entities and line breaks flattened.
const plain = (source) => source.replace(/<[^>]+>/g, " ").replace(/&nbsp;|\u00a0/g, " ").replace(/\s+/g, " ").trim();
const body = html.slice(html.indexOf("<body"));
const text = plain(body.replace(/<svg[\s\S]*?<\/svg>/g, " "));
const transcript = [...html.matchAll(/<li data-chapter="([^"]+)">([\s\S]*?)<\/li>/g)].map(([, chapter, line]) => [chapter, plain(line)]);
const phraseStarts = JSON.parse(script.match(/^const phraseStarts = (\[[^\]]*\]);$/m)[1]);

test("/catholique is in the build, with its text in the HTML and nothing Muslim in what it loads", async (context) => {
  const outDir = await mkdtemp(join(tmpdir(), "catholique-build-"));
  context.after(() => rm(outDir, { recursive: true, force: true }));
  // No public directory: the other tests rewrite it while this one builds.
  await build({ root: fileURLToPath(new URL("..", import.meta.url)), publicDir: false, logLevel: "silent", build: { outDir, emptyOutDir: true } });
  const page = await readFile(join(outDir, "catholique/index.html"), "utf8");
  assert.match(page, /<h1 id="hero-title">Son prénom, <em>révélé à la fin\.<\/em><\/h1>/);
  assert.match(page, /<svg class="vitrail-svg"/);
  const loaded = [...page.matchAll(/(?:src|href)="\/(assets\/[^"]+)"/g)].map(([, file]) => file);
  assert.ok(loaded.length >= 3 && (await readdir(join(outDir, "assets"))).length);
  const everything = [page, ...await Promise.all(loaded.map((file) => readFile(join(outDir, file), "utf8")))].join("\n")
    .replaceAll("Annonce musulmane", "").replace(/url\(.?data:[^)]*\)/g, "");
  assert.doesNotMatch(everything, /\p{Script=Arabic}|\bAmal\b|Allah|Coran|Sourate|invocation|dou['’]a|musulman|islam|\barabe|aqiqa|mabrouk/iu);
});

test("the copy of docs/annonce-catholique.md is on the page as written", () => {
  assert.match(html, /<title>Faire-part de naissance catholique à écouter · Bébé Bonjour<\/title>/);
  assert.match(html, /<meta name="description" content="Une annonce de naissance lue à voix haute : le sens de son prénom, un verset de la Bible, son saint patron, une bénédiction\. Puis son prénom\." \/>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/www\.bebebonjour\.com\/catholique" \/>/);
  for (const line of [
    "Faire-part de naissance à écouter, pour les familles catholiques", "Son prénom, révélé à la fin.",
    "Une annonce lue à voix haute : la bonne nouvelle, ce que veut dire son prénom, un verset de la Bible. Puis son prénom, son saint patron et une bénédiction.",
    "Commander mon annonce", "Offert aux 50 premières familles, puis 10 € · En français · Voix incluse", "Écouter l'annonce de Gabriel",
    "Gabriel est un exemple. Sa page a été créée comme le sera celle de votre bébé.", "Annoncez sa naissance avec sa propre page.", "Recevoir mon annonce offerte",
    "Faire-part de naissance à écouter · Annonce catholique", "Une page, un texte, une voix.",
    "Tout tient dans un lien. Vos proches l'ouvrent, écoutent la bonne nouvelle, le sens de son prénom et un verset, puis découvrent son prénom et son saint patron.",
    "Une page à son prénom, faite pour le téléphone", "Un verset de la Bible choisi d'après le sens de son prénom", "Son saint patron et le jour de sa fête",
    "Une bénédiction, puis vos vœux", "Le texte lu par une voix de synthèse", "Deux corrections si un mot ne vous convient pas", "Un lien à partager, en ligne pendant 12 mois",
    "Son prénom, sa date de naissance, ce que vous lui souhaitez. Nous vous proposons le verset et la bénédiction : vous gardez ou vous changez.",
    "Si nous ne connaissons pas encore son prénom, une personne de l'équipe cherche son saint et lit votre demande avant la création.",
    "Le texte, la voix et la page à son prénom. Pendant le lancement, elle vous est offerte.",
    "Par courriel, avec son lien. Vous demandez une correction ou vous la partagez telle quelle.",
  ]) assert.ok(text.includes(line), line);
  assert.doesNotMatch(text, /placeholder|provisoire|synthèse de test|\btest\b|démo/i);
});

test("the example is the documented announcement of Gabriel", () => {
  assert.deepEqual(transcript.map(([, line]) => line), [
    "Avec joie, et en rendant grâce à Dieu, Claire et Antoine vous annoncent la naissance de leur fils, le 14 décembre 2026.",
    "Son prénom veut dire « Dieu est ma force ».",
    "Pour l'accueillir, cette parole du livre des Psaumes :",
    "« Dieu est notre refuge et notre force ; un secours que l’on rencontre toujours dans la détresse. » Psaume 46, 2",
    "Nous l'avons appelé Gabriel.",
    "Son saint patron est saint Gabriel, l'archange. On fêtera Gabriel le 29 septembre.",
    "Pour vous qui écoutez, cette bénédiction de saint Paul :",
    "« Que le Dieu de l’espérance vous remplisse de toute joie et de toute paix dans la foi, afin que, par la vertu de l’Esprit-Saint, vous abondiez en espérance ! » Romains 15, 13",
    "Nous lui souhaitons de grandir entouré, de rire souvent avec sa grande sœur Jeanne, et de savoir toujours qu'il est attendu à la maison.",
    "Que Dieu le bénisse et le garde. Bienvenue, Gabriel.",
  ]);
  assert.deepEqual([...new Set(transcript.map(([chapter]) => chapter))], ["La bonne nouvelle", "Le sens de son prénom", "Dans la Bible", "Son prénom", "Son saint patron", "La bénédiction"]);
  assert.equal(plain(html.match(/data-chapter-phrase>([^<]*)</)[1]), transcript[0][1]);
  assert.equal(phraseStarts.length, transcript.length);
  assert.ok(phraseStarts.every((start, i) => (i ? start > phraseStarts[i - 1] : start === 0)));
});

const examplePage = new URL("../public/exemple/gabriel/index.html", import.meta.url);
test("the player follows Gabriel's page", { skip: !existsSync(examplePage) && "public/exemple/gabriel/index.html not supplied yet" }, async () => {
  const example = await readFile(examplePage, "utf8");
  assert.deepEqual(phraseStarts, [...example.matchAll(/data-start="([\d.]+)"/g)].map(([, start]) => Number(start)));
});

test("the window lights line by line, the name last, and is whole at rest", () => {
  const handlers = {};
  const toggles = () => { const set = new Set(); return { set, toggle: (name, on) => on ? set.add(name) : set.delete(name) }; };
  const panes = [1, 2, 3, 4, 5, 6].map((n) => ({ dataset: { pane: String(n) }, classList: toggles() }));
  const page = toggles();
  const audio = { paused: true, currentTime: 0, addEventListener: (event, callback) => { (handlers[event] ??= []).push(callback); } };
  const element = { querySelector: () => ({}), addEventListener() {}, textContent: "" };
  const document = {
    body: { classList: page },
    querySelector: (selector) => selector === "[data-example-audio]" ? audio : selector === "[data-listen]" ? element : null,
    querySelectorAll: (selector) => selector === "[data-pane]" ? panes : selector === "[data-transcript] li" ? transcript.map(([chapter, line]) => ({ dataset: { chapter }, textContent: line })) : [],
  };
  runInNewContext(`${shared}\n${script}`.replace(/^(import .*\n|export )/gm, ""), { document, window: { scrollY: 0, addEventListener() {} } });
  const at = (time, paused = false) => {
    Object.assign(audio, { currentTime: time, paused });
    handlers.timeupdate.at(-1)();
    return panes.filter((pane) => !pane.classList.set.has("unlit")).length;
  };
  assert.equal(at(0), 1);
  assert.equal(at(phraseStarts[2]), 3);
  assert.equal(at(phraseStarts[4] - 0.1), 4);
  assert.ok(!page.set.has("revealed"));
  assert.equal(at(phraseStarts[4]), 6);
  assert.ok(page.set.has("revealed"));
  assert.equal(at(phraseStarts.at(-1), true), 6);
  assert.equal(at(0, true), 6);
  assert.ok(!page.set.has("revealed"));
});

test("orders say which announcement, and each home links to the other", () => {
  const orders = (page) => [...page.matchAll(/href="(\/delivery[^"]*)"/g)].map(([, href]) => href);
  assert.deepEqual(orders(html), Array(4).fill("/delivery?annonce=catholique"));
  assert.deepEqual(orders(home), Array(4).fill("/delivery?annonce=musulmane"));
  assert.equal([...html.matchAll(/<a[^>]*href="\/">Annonce musulmane<\/a>/g)].length, 2);
  assert.equal([...home.matchAll(/<a[^>]*href="\/catholique">Annonce catholique<\/a>/g)].length, 2);
});

test("structured data matches what is visible, and the page is listed for search engines", async () => {
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])["@graph"];
  const item = (type) => graph.find((node) => node["@type"] === type);
  const visible = [...body.matchAll(/<summary>([\s\S]*?)<\/summary>\s*<p>([\s\S]*?)<\/p>/g)].map(([, question, answer]) => [plain(question), plain(answer)]);
  assert.equal(visible.length, 10);
  assert.deepEqual(item("FAQPage").mainEntity.map((q) => [plain(q.name), plain(q.acceptedAnswer.text)]), visible);
  assert.equal(item("WebPage").url, "https://www.bebebonjour.com/catholique");
  const homeOffer = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])["@graph"].find((node) => node["@type"] === "Service").offers;
  assert.deepEqual(item("Product").offers, { ...homeOffer, url: "https://www.bebebonjour.com/delivery?annonce=catholique" });
  assert.match(await read("../public/llms.txt"), /\(https:\/\/www\.bebebonjour\.com\/catholique\)/);
  assert.match(await read("../scripts/prenoms.mjs"), /'\/catholique'\]/);
});

test("its motion keeps playing under reduced motion; smooth scrolling does not", async () => {
  const [css, base] = await Promise.all([read("../src/catholique.css"), read("../src/styles.css")]);
  assert.doesNotMatch(css, /prefers-reduced-motion/);
  const reduced = base.slice(base.indexOf("prefers-reduced-motion")).replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(reduced, /scroll-behavior:\s*auto\s*!important/);
  assert.doesNotMatch(reduced.replaceAll("body:not(.vitrail):not(.zellige):not(.mobile) *", ""), /\*[^{}]*\{[^}]*(animation|transition):\s*none/);
  assert.match(html, /<body class="vitrail">/);
});
