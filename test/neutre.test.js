import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "vite";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const [html, script, shared, home] = await Promise.all(["../neutre/index.html", "../src/neutre.js", "../src/shared.js", "../index.html"].map(read));

// What a reader sees: entities and line breaks flattened.
const plain = (source) => source.replace(/<[^>]+>/g, " ").replace(/&nbsp;|\u00a0/g, " ").replace(/\s+/g, " ").trim();
const body = html.slice(html.indexOf("<body"));
const text = plain(body.replace(/<svg[\s\S]*?<\/svg>/g, " "));
const transcript = [...html.matchAll(/<li data-chapter="([^"]+)">([\s\S]*?)<\/li>/g)].map(([, chapter, line]) => [chapter, plain(line)]);
const phraseStarts = JSON.parse(script.match(/^const phraseStarts = (\[[^\]]*\]);$/m)[1]);

test("/neutre is in the build, with its text in the HTML and nothing religious in what it loads", async (context) => {
  const outDir = await mkdtemp(join(tmpdir(), "neutre-build-"));
  context.after(() => rm(outDir, { recursive: true, force: true }));
  // No public directory: the other tests rewrite it while this one builds.
  await build({ root: fileURLToPath(new URL("..", import.meta.url)), publicDir: false, logLevel: "silent", build: { outDir, emptyOutDir: true } });
  const page = await readFile(join(outDir, "neutre/index.html"), "utf8");
  assert.match(page, /<h1 id="hero-title">Son prénom, <em>révélé à la fin\.<\/em><\/h1>/);
  assert.match(page, /<div class="mobile-art"[^>]*aria-hidden="true"/);
  const loaded = [...page.matchAll(/(?:src|href)="\/(assets\/[^"]+)"/g)].map(([, file]) => file);
  assert.ok(loaded.length >= 3 && (await readdir(join(outDir, "assets"))).length);
  const everything = [page, ...await Promise.all(loaded.map((file) => readFile(join(outDir, file), "utf8")))].join("\n")
    // The shared stylesheet names the sibling pages' body classes in its reduced-motion selector: only those are excluded.
    .replace(/:not\(\.(vitrail|zellige)\)/g, "").replace(/url\(.?data:[^)]*\)/g, "");
  assert.doesNotMatch(everything, /\p{Script=Arabic}|\bAmal\b|\bGabriel\b|Allah|Coran|sourate|invocation|musulman|islam|catholique|chrétien|\bBible\b|verset|psaume|\bDieu\b|\bsaint(?:e|s|es)?\b|bénédiction|prière|baptême|aqiqa|vitrail|zellige/iu);
});

test("the copy is on the page as written", () => {
  assert.match(html, /<title>Faire-part de naissance à écouter · Bébé Bonjour<\/title>/);
  assert.match(html, /<meta name="description" content="Une annonce de naissance lue à voix haute, avec vos souhaits pour votre enfant et son prénom révélé à la fin\." \/>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/www\.bebebonjour\.com\/neutre" \/>/);
  for (const line of [
    "Faire-part de naissance à écouter", "Son prénom, révélé à la fin.",
    "Une annonce lue à voix haute pour partager la bonne nouvelle et vos souhaits pour votre enfant. Puis son prénom apparaît.",
    "Commander mon annonce", "Offert aux 50 premières familles, puis 10 € · En français · Voix incluse", "En échange, dites-nous ce qui vous a manqué.",
    "Une annonce pour Camille", "Voici une annonce imaginée pour vous donner une idée de ce que vos proches découvriront.", "Écouter l'annonce de Camille",
    "Une page, un texte, une voix.", "Tout tient dans un lien. Vos proches ouvrent la page, écoutent votre annonce et découvrent son prénom.",
    "L'annonce Offerte", "Offerte aux 50 premières familles, puis 10 €. En échange, dites-nous ce qui vous a manqué.",
    "Une page à son prénom, faite pour le téléphone", "Vos souhaits mis en forme dans le texte", "Le texte lu par une voix de synthèse",
    "Deux corrections si un mot ne vous convient pas", "Un lien à partager, en ligne pendant 12 mois", "Aucun paiement ni carte bancaire demandé.",
    "De votre demande à son annonce.", "Son prénom, sa date de naissance et ce que vous lui souhaitez.",
    "Nous mettons vos souhaits en forme et préparons le texte, la voix et la page à son prénom.",
    "Vous recevez son lien par courriel. Vous pouvez demander une correction ou la partager telle quelle.",
    "Avant de commander.", "Pas pour tout de suite ?", "Me prévenir", "Annoncez sa naissance avec sa propre page.", "Faire-part de naissance à écouter",
  ]) assert.ok(text.includes(line), line);
  assert.doesNotMatch(text, /placeholder|provisoire|synthèse de test|\btest\b|démo/i);
});

test("the player reads the five lines of Camille's recording", async () => {
  assert.deepEqual(transcript, [
    ["La bonne nouvelle", "Avec beaucoup de joie, Claire et Antoine vous annoncent la naissance de leur enfant."],
    ["Les souhaits", "Ils lui souhaitent de grandir entouré d'amour, de rire souvent et de trouver sa place dans le monde."],
    ["Son prénom", "Son prénom est…"],
    ["Son prénom", "Camille."],
    ["Bienvenue", "Bienvenue parmi nous, Camille."],
  ]);
  assert.equal(plain(html.match(/data-chapter-phrase>([^<]*)</)[1]), transcript[0][1]);
  assert.equal(html.match(/data-chapter-bar/g).length, 4);
  assert.match(html, /data-chapter-number>1 \/ 4</);
  assert.equal(phraseStarts.length, transcript.length);
  assert.ok(phraseStarts.every((start, i) => (i ? start > phraseStarts[i - 1] : start === 0)));
  assert.match(html, /<audio data-example-audio preload="none" src="\/exemple\/camille\/recit-fr\.mp3">/);
  await Promise.all(["recit-fr.mp3", "partage.jpg"].map((file) => stat(new URL(`../public/exemple/camille/${file}`, import.meta.url))));
  assert.ok((await stat(new URL("../public/exemple/camille/partage.jpg", import.meta.url))).size < 200_000);
});

test("the mobile gains a piece per line, the name on the fourth, and is whole at rest", () => {
  assert.deepEqual([...new Set([...html.matchAll(/data-pane="(\d)"/g)].map(([, n]) => n))].sort(), ["1", "2", "3", "4", "5"]);
  assert.match(html, /<svg[^>]*data-pane="4"(?:(?!<\/svg>)[\s\S])*class="mobile-name"[^>]*>Camille</);
  const handlers = {};
  const toggles = () => { const set = new Set(); return { set, toggle: (name, on) => on ? set.add(name) : set.delete(name) }; };
  const panes = [1, 2, 3, 4, 5].map((n) => ({ dataset: { pane: String(n) }, classList: toggles() }));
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
  assert.equal(at(phraseStarts[3] - 0.1), 3);
  assert.ok(!page.set.has("revealed"));
  assert.equal(at(phraseStarts[3]), 4);
  assert.ok(page.set.has("revealed"));
  assert.equal(at(phraseStarts[4]), 5);
  assert.equal(at(phraseStarts[1], true), 2);
  assert.equal(at(0, true), 5);
  assert.ok(!page.set.has("revealed"));
});

test("orders say which announcement, the home links here, and this page links to no other version", () => {
  const orders = (page) => [...page.matchAll(/href="(\/delivery[^"]*)"/g)].map(([, href]) => href);
  assert.deepEqual(orders(html), Array(4).fill("/delivery?annonce=neutre"));
  assert.equal([...home.matchAll(/<a[^>]*href="\/neutre">Annonce neutre<\/a>/g)].length, 2);
  assert.doesNotMatch(html, /href="(\/|\/catholique\/?|\/exemple\/[^"]*)"|sibling-link/);
});

test("structured data matches what is visible, and the page is listed for search engines", async () => {
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])["@graph"];
  const item = (type) => graph.find((node) => node["@type"] === type);
  const visible = [...body.matchAll(/<summary>([\s\S]*?)<\/summary>\s*<p>([\s\S]*?)<\/p>/g)].map(([, question, answer]) => [plain(question), plain(answer)]);
  assert.equal(visible.length, 6);
  assert.deepEqual(item("FAQPage").mainEntity.map((q) => [plain(q.name), plain(q.acceptedAnswer.text)]), visible);
  assert.equal(item("WebPage").url, "https://www.bebebonjour.com/neutre");
  const homeOffer = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])["@graph"].find((node) => node["@type"] === "Service").offers;
  assert.deepEqual(item("Product").offers, { ...homeOffer, url: "https://www.bebebonjour.com/delivery?annonce=neutre" });
  const image = "https://www.bebebonjour.com/exemple/camille/partage.jpg";
  assert.equal(item("Product").image, image);
  assert.ok(html.includes(`<meta property="og:image" content="${image}" />`));
  assert.match(await read("../public/llms.txt"), /\(https:\/\/www\.bebebonjour\.com\/neutre\)/);
  assert.match(await read("../scripts/prenoms.mjs"), /'\/neutre', '\/catholique'\]/);
});

test("its motion keeps playing under reduced motion; smooth scrolling does not", async () => {
  const [css, base] = await Promise.all([read("../src/neutre.css"), read("../src/styles.css")]);
  assert.doesNotMatch(css, /prefers-reduced-motion/);
  const reduced = base.slice(base.indexOf("prefers-reduced-motion")).replace(/\/\*[\s\S]*?\*\//g, "");
  assert.match(reduced, /body:not\(\.vitrail\):not\(\.zellige\):not\(\.mobile\) \*,/);
  assert.match(html, /<body class="mobile">/);
});
