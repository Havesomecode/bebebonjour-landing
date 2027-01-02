import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const css = await readFile(new URL("../src/styles.css", import.meta.url), "utf8");
// The home script: the shared module plus Amal's lines, joined for source assertions and the VM.
const main = (await Promise.all(["../src/shared.js", "../src/main.js"].map((path) => readFile(new URL(path, import.meta.url), "utf8"))))
  .join("\n").replace(/^(import .*\n|export )/gm, "");

const publicSurface = `${html}\n${main}`;

test("public landing speaks as a finished service rather than a test harness", () => {
  for (const internalPhrase of [
    /TEST-A/i,
    /synth[ée]tique/i,
    /\.test\b/i,
    /paiement test/i,
    /demande test/i,
    /d[ée]mo du parcours/i,
    /jeton d’accès/i,
  ]) {
    assert.doesNotMatch(publicSurface, internalPhrase);
  }
  assert.doesNotMatch(html, /id="intake-form"|id="job-status"/);
  assert.doesNotMatch(main, /window\.prompt|createFulfillmentClient|SESSION_KEY/);
});

test("public landing has one real intake path and a listenable real example", () => {
  const intakeLinks = [...html.matchAll(/<a\b[^>]*href="\/delivery\?annonce=musulmane"[^>]*>[\s\S]*?<\/a>/g)];
  assert.equal(intakeLinks.length, 4, "all four public CTAs must share the intake path");
  for (const [link] of intakeLinks) assert.doesNotMatch(link, /target=/);
  assert.doesNotMatch(publicSurface, /tally\.so/i);
  assert.match(html, /href="\/exemple\/amal\/"/);
  assert.match(html, /<audio data-example-audio preload="none" src="\/exemple\/amal\/recit-fr\.mp3"><\/audio>/);
  assert.match(html, /<button class="listen" type="button" data-listen/);
  assert.match(main, /audio\.play\(\)/);
  assert.doesNotMatch(html, /href="\/demo/);
});

test("launch offer: offered to the first 50 families, then 10 €, no 39 € and no payment step", () => {
  assert.doesNotMatch(html, /39(&nbsp;| )?€|<s>/);
  assert.match(html, /<strong>Offert aux 50 premières familles, puis 10&nbsp;€<\/strong>/);
  assert.match(html, /<strong>Offerte<\/strong>/);
  assert.match(html, /Offert aux 50 premières familles, puis 10&nbsp;€\. En échange, dites-nous ce qui vous a manqué\./);
  assert.equal(html.match(/En échange, dites-nous ce qui vous a manqué\./g).length, 2);
  assert.match(html, /En français ou en arabe, offerte aux 50 premières familles, puis 10 €\./);
  assert.match(html, /Ensuite, l’annonce coûtera 10&nbsp;€, payés une fois\./);
  const steps = [...html.matchAll(/<h3>([^<]+)<\/h3>/g)].map(([, title]) => title);
  assert.deepEqual(steps, [
    "Vous décrivez",
    "Nous lisons ce que vous écrivez",
    "Nous créons votre annonce",
    "Votre annonce arrive",
  ]);
  assert.match(html, />Recevoir mon annonce offerte<\/a>/);
  assert.doesNotMatch(publicSurface, /payez|lien de paiement|mot de passe|buy\.stripe\.com/i);
});

test("the landing tells buyers the voice is synthetic and who can open the page", () => {
  assert.match(html, /voix de synthèse/);
  assert.match(html, /Toute personne à qui vous donnez le lien\./);
  assert.match(html, /n’apparaît pas dans les\s+moteurs de recherche/);
  assert.doesNotMatch(publicSurface, /espace client|bebebonjour-ops|convex/i);
});

test("the copyright year has a no-JavaScript fallback", () => {
  assert.match(html, /<span data-year>2026<\/span>/);
});

test("landing uses the warm editorial design system without gradient decoration", () => {
  assert.match(css, /--paper:\s*#[0-9a-f]{6}/i);
  assert.match(css, /--ink:\s*#[0-9a-f]{6}/i);
  assert.match(html, /<h1 id="hero-title">Son prénom, <em>révélé à la fin\.<\/em><\/h1>/);
  assert.match(css, /--forest:\s*#2f5443/i);
  assert.match(css, /--clay:\s*#94432f/i);
  for (const [family, file] of [["Newsreader", "newsreader"], ["Newsreader", "newsreader-italic"], ["Instrument Sans", "instrument-sans"]]) {
    assert.match(css, new RegExp(`@font-face\\s*\\{[^}]*font-family:\\s*["']${family}["'][^}]*url\\(["']?\/fonts\/${file}\\.woff2`, "i"));
  }
  assert.doesNotMatch(css, /https?:\/\//i);
  assert.doesNotMatch(css, /(?:linear|radial|conic)-gradient/i);
});

test("self-hosted fonts are valid WOFF2 files", async () => {
  for (const name of ["newsreader", "newsreader-italic", "instrument-sans"]) {
    const font = await readFile(new URL(`../public/fonts/${name}.woff2`, import.meta.url));
    assert.equal(font.subarray(0, 4).toString(), "wOF2");
  }
});

test("Amal player shows the lines of the example page", async () => {
  const example = await readFile(new URL("../public/exemple/amal/index.html", import.meta.url), "utf8");
  for (const phrase of ["Son prénom veut dire l'espérance et l'élan du cœur.", "Rapporté par at-Tirmidhî (2060) et Abû Dâwûd (4737), authentique", "Qu'Allah la bénisse et la garde."]) {
    assert.ok(main.includes(phrase));
    assert.ok(example.includes(phrase.replaceAll("'", "&#39;")));
  }
  assert.doesNotMatch(main, /tendresse|petite lumière|comptine|bonnet/);
  assert.match(example, /Sourate Az-Zumar, 39:53/);
  assert.match(example, /Récitation : Aaqib Azeez/);
  const pageStarts = [...example.matchAll(/data-start="([\d.]+)"/g)].map((m) => Number(m[1]));
  const playerStarts = [...main.matchAll(/\[([\d.]+), "/g)].map((m) => Number(m[1]));
  assert.deepEqual(playerStarts, pageStarts.slice(0, playerStarts.length));
  assert.equal(playerStarts.length, 11);
  assert.match(main, /textContent/);
  assert.match(main, /currentTime/);
  assert.match(main, /duration/);
});

test("player follows the narration line by line and resets after playback", async () => {
  const handlers = {};
  const label = { textContent: "Écouter l’annonce d’Amal" };
  const icon = { textContent: "▶" };
  const chapter = { textContent: "" };
  const number = { textContent: "" };
  const phrase = { textContent: "" };
  const bars = Array.from({ length: 5 }, () => ({ style: {} }));
  const toggles = () => { const set = new Set(); return { set, toggle: (name, on) => on ? set.add(name) : set.delete(name) }; };
  const panes = [1, 2, 3, 4, 5, 6].map((n) => ({ dataset: { pane: String(n) }, classList: toggles() }));
  const body = { classList: toggles() };
  const lit = () => panes.filter((pane) => !pane.classList.set.has("unlit")).length;
  const listen = {
    querySelector: (selector) => selector === "[data-listen-label]" ? label : icon,
    setAttribute: (_name, value) => { listen.pressed = value; },
    addEventListener: (event, callback) => { handlers[`button:${event}`] = callback; },
  };
  const audio = {
    duration: 95, currentTime: 0, paused: true,
    addEventListener: (event, callback) => { handlers[event] = callback; },
    play: async () => { audio.paused = false; handlers.play(); },
    pause: () => { audio.paused = true; handlers.pause(); },
  };
  const elements = { "[data-listen]": listen, "[data-example-audio]": audio,
    "[data-chapter-label]": chapter, "[data-chapter-number]": number, "[data-chapter-phrase]": phrase };
  // The panel listens after the player: fire every listener of an event, in order.
  audio.addEventListener = (event, callback) => { const earlier = handlers[event]; handlers[event] = () => { earlier?.(); callback(); }; };
  const document = { body, querySelector: (selector) => elements[selector], querySelectorAll: (selector) => selector === "[data-pane]" ? panes : bars };
  runInNewContext(main, { document, window: { scrollY: 0, addEventListener() {} } });
  await handlers["button:click"]();
  assert.equal(label.textContent, "Pause");
  assert.equal(listen.pressed, "true");
  assert.equal(lit(), 1, "the first line lays the heart of the rosette only");
  audio.currentTime = 30;
  handlers.timeupdate();
  assert.equal(lit(), 5, "during the recitation everything is laid but the name");
  assert.ok(!body.classList.set.has("revealed"));
  assert.equal(chapter.textContent, "Dans le Coran");
  assert.equal(number.textContent, "3 / 5");
  assert.match(phrase.textContent, /Sourate Az-Zumar, 39:53/);
  audio.currentTime = 63.5;
  handlers.timeupdate();
  assert.equal(number.textContent, "4 / 5");
  assert.equal(phrase.textContent, "Nous l'avons appelée Amal.");
  assert.equal(lit(), 6, "the name is the last piece");
  assert.ok(body.classList.set.has("revealed"));
  assert.deepEqual(bars.slice(0, 3).map((bar) => bar.style.width), ["100%", "100%", "100%"]);
  assert.equal(bars[4].style.width, "0%");
  audio.currentTime = 93;
  handlers.timeupdate();
  assert.equal(phrase.textContent, "Qu'Allah la bénisse et la garde.");
  audio.paused = true; // a browser pauses at the end, then fires "ended"
  handlers.ended();
  assert.equal(number.textContent, "1 / 5");
  assert.equal(phrase.textContent, "Au nom d'Allah, le Tout Miséricordieux, le Très Miséricordieux.");
  assert.equal(label.textContent, "Écouter l’annonce d’Amal");
  assert.deepEqual(bars.map((bar) => bar.style.width), ["0%", "0%", "0%", "0%", "0%"]);
  assert.equal(lit(), 6, "at rest the panel is whole");
  assert.ok(!body.classList.set.has("revealed"));
});

test("the home page says what a Muslim family receives, as the app does it", () => {
  const text = html.replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
  for (const line of [
    "Faire-part de naissance à écouter, pour les familles musulmanes",
    "Une annonce lue à voix haute : la bonne nouvelle, ce que veut dire son prénom, un verset du Coran récité. Puis son prénom et une invocation.",
    "Un verset du Coran choisi d’après le sens de son prénom",
    "Le verset récité par un récitant, jamais par la voix de synthèse",
    "Une invocation avec sa source, puis vos vœux",
    "Un récitant, Aaqib Azeez. La voix de synthèse ne lit jamais le Coran : elle dit seulement la référence du verset.",
    "D’un hadith authentique, rapporté par at-Tirmidhî (2060) et Abû Dâwûd (4737).",
    "Amal est un exemple. Sa page a été créée comme le sera celle de votre bébé.",
  ]) assert.ok(text.includes(line), line);
  assert.equal(html.match(/data-chapter-phrase>([^<]*)</)[1], "Au nom d'Allah, le Tout Miséricordieux, le Très Miséricordieux.", "the player rests on the first line of the announcement");
  assert.doesNotMatch(text, /Bible|Psaume|\bsaint\b|Crampon|évangile|bénédiction|Seigneur|vitrail/i);
});

test("the zellige panel has its six steps and the name in both scripts, and keeps moving under reduced motion", async () => {
  const panel = html.match(/<svg class="zellige-svg"[\s\S]*?<\/svg>/)[0];
  assert.deepEqual([...new Set([...html.matchAll(/data-pane="(\d)"/g)].map(([, pane]) => pane))].sort(), ["1", "2", "3", "4", "5", "6"]);
  assert.match(panel, /<g data-pane="6">(?:(?!<\/g>)[\s\S])*>Amal<\/text>(?:(?!<\/g>)[\s\S])*>أمل<\/text>/);
  assert.match(html, /<body class="zellige">/);
  const zellige = await readFile(new URL("../src/zellige.css", import.meta.url), "utf8");
  assert.doesNotMatch(zellige, /prefers-reduced-motion|https?:\/\/(?!www\.w3\.org)/);
  assert.match(css, /body:not\(\.vitrail\):not\(\.zellige\):not\(\.mobile\) \*,/);
});

test("primary actions remain usable on touch and reduced-motion is explicit", () => {
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /animation:\s*none\s*!important/);
  assert.match(css, /transition:\s*none\s*!important/);
});

test("small editorial labels and focus indicators retain accessible contrast", () => {
  assert.match(css, /--clay:\s*#94432f/i);
  assert.match(css, /outline:\s*3px solid var\(--forest\)/);
});

test("the feedback button leaves the corner to the player, then stays once its form is open", () => {
  const handlers = {};
  const widget = { isConnected: true, remove() { widget.isConnected = false; } };
  let top = 566;
  const player = { getBoundingClientRect: () => ({ top, bottom: top + 210, left: 24, right: 366 }) };
  const document = {
    querySelector: (selector) => selector === "body > script ~ div" ? widget : null,
    querySelectorAll: () => [player],
    body: { append: (element) => { element.isConnected = true; } },
  };
  runInNewContext(main, {
    document,
    window: { scrollY: 0, innerWidth: 390, innerHeight: 664, addEventListener: (event, callback) => { handlers[event] = callback; } },
  });
  handlers.load();
  assert.equal(widget.isConnected, false, "the first screen of a phone shows the player there");
  top = 300;
  handlers.scroll();
  assert.equal(widget.isConnected, true);
  top = 566;
  handlers.message({ origin: "https://example.test", data: { type: "havesome-feedback:ready" } });
  handlers.scroll();
  assert.equal(widget.isConnected, false, "another origin cannot pin the button");
  handlers.message({ origin: "https://havesome-feedback.havesomecode.io", data: { type: "havesome-feedback:ready" } });
  handlers.scroll();
  assert.equal(widget.isConnected, true);
});
