import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const css = await readFile(new URL("../src/styles.css", import.meta.url), "utf8");
// The home script: the shared module plus Amal's lines, joined for source assertions and the VM.
const main = (await Promise.all(["../src/shared.js", "../src/main.js"].map((path) => readFile(new URL(path, import.meta.url), "utf8"))))
  .join("\n").replace(/^(import .*\n|export )/gm, "");
const fulfillmentClient = await readFile(
  new URL("../src/fulfillment-client.js", import.meta.url),
  "utf8",
);
const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");
const vercel = JSON.parse(
  await readFile(new URL("../vercel.json", import.meta.url), "utf8"),
);

const feedbackOrigin = "https://havesome-feedback.havesomecode.io";
const sensorOrigin = "https://frictions.havesomecode.io";
const hostedOrigin = "https://bebebonjour-fulfillment.vercel.app";

test("public landing exposes no provider, operator, or hidden test controls", () => {
  assert.doesNotMatch(html, /buy\.stripe\.com|bebebonjour-fulfillment|id="intake-form"|id="job-status"/i);
  assert.doesNotMatch(main, /createFulfillmentClient|window\.prompt|sessionStorage/i);
  assert.doesNotMatch(css, /https?:\/\//i);
  assert.doesNotMatch(html, /tally\.so/i);
  assert.equal([...html.matchAll(/href="\/delivery\?annonce=musulmane"/g)].length, 4);
});

test("the Amal example is a static, non-indexed copy with no private capability", async () => {
  const example = await readFile(new URL("../public/exemple/amal/index.html", import.meta.url), "utf8");
  const audio = await readFile(new URL("../public/exemple/amal/recit-fr.mp3", import.meta.url));
  assert.match(example, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(example, /<script src="\/exemple\/amal\/announcement\.js"><\/script>/);
  assert.doesNotMatch(example, /<script>|convex|\/announcements\/|[a-f0-9]{64}/i);
  assert.equal(audio[0], 0xff, "MPEG frame sync");
  assert.equal(audio[1] & 0xe0, 0xe0, "MPEG frame sync");
  assert.ok(audio.length > 100_000);
});

test("robots.txt points to a sitemap of indexable pages only", async () => {
  const robots = await readFile(new URL("../public/robots.txt", import.meta.url), "utf8");
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /^Sitemap: https:\/\/www\.bebebonjour\.com\/sitemap\.xml$/m);
  assert.doesNotMatch(robots, /announcements/, "noindex must stay readable by crawlers");
});

test("dormant hosted client remains pinned but is absent from the public bundle entry", () => {
  assert.match(fulfillmentClient, new RegExp(
    `const CANONICAL_HOSTED_API_BASE_URL = ${JSON.stringify(`${hostedOrigin}/api/customer-flow`)}`,
  ));
  assert.doesNotMatch(main, /fulfillment-client/);
  assert.doesNotMatch(main, /VITE_[A-Z_]*TEST_ACCESS_TOKEN/);
});

test("public CSP permits first-party resources, the feedback service and the breakdown sensor only", () => {
  const cspHeaders = vercel.headers
    .flatMap(({ headers }) => headers)
    .filter(({ key }) => key === "Content-Security-Policy");
  assert.equal(cspHeaders.length, 1);

  const directiveEntries = cspHeaders[0].value.split(";").map((directive) => {
    const [name, ...sources] = directive.trim().split(/\s+/);
    return [name, sources];
  });
  assert.equal(
    new Set(directiveEntries.map(([name]) => name)).size,
    directiveEntries.length,
  );

  assert.deepEqual(Object.fromEntries(directiveEntries), {
    "default-src": ["'self'"],
    "base-uri": ["'self'"],
    "connect-src": ["'self'", feedbackOrigin, sensorOrigin],
    "font-src": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
    "frame-src": [feedbackOrigin],
    "img-src": ["'self'", "data:"],
    "object-src": ["'none'"],
    "script-src": ["'self'", feedbackOrigin, sensorOrigin],
    "style-src": ["'self'", "'unsafe-inline'"],
  });
});

test("the order privacy notice explains religious choices and announcement access", async () => {
  const privacy = await readFile(new URL("../public/confidentialite/index.html", import.meta.url), "utf8");
  const order = privacy.split("<h2>Commande</h2>")[1].split("<h2>")[0];
  for (const fact of [/annonce catholique, musulmane ou neutre/, /ne vous demandons pas votre religion/, /laisser deviner vos convictions/, /enregistré avec votre commande/, /Toute personne qui a le lien de l'annonce peut la lire et l'écouter, contenu religieux compris/, /faire supprimer en écrivant à contact@bebebonjour.com avec le prénom de l'enfant/]) assert.match(order, fact);
});

test("the order privacy notice identifies information sent to OpenAI by announcement type", async () => {
  const privacy = await readFile(new URL("../public/confidentialite/index.html", import.meta.url), "utf8");
  const order = privacy.split("<h2>Commande</h2>")[1].split("<h2>")[0];
  for (const fact of [/OpenAI/, /Pour une annonce musulmane[^.]*prénom de l'enfant[^.]*prénom en arabe[^.]*signification du prénom[^.]*verset[^.]*invocation[^.]*« Pourquoi ce prénom \? »/, /Pour une annonce catholique[^.]*prénom de l'enfant[^.]*sexe[^.]*signification du prénom[^.]*« Ce que vous lui souhaitez »/, /Pour une annonce neutre[^.]*sexe[^.]*« Ce que vous lui souhaitez »/, /Nous ne transmettons à OpenAI ni votre courriel, ni le champ « Noms des parents », ni la date de naissance/]) assert.match(order, fact);
});

test("the privacy page says what the feedback button sends and stores", async () => {
  const privacy = await readFile(new URL("../public/confidentialite/index.html", import.meta.url), "utf8");
  for (const fact of [/l'adresse de la page/, /votre courriel et une capture de la page/, /empreinte de votre adresse IP/, /Votre navigateur retient/]) assert.match(privacy, fact);
});

test("the privacy page covers relatives' messages: voice, retention, deletion", async () => {
  const privacy = await readFile(new URL("../public/confidentialite/index.html", import.meta.url), "utf8");
  for (const fact of [/message vocal de 30 secondes/, /qu'ils retirent de l'annonce, est effacé au bout de 12 mois/, /tous ses messages et tous ses enregistrements disparaissent/, /vous voulez le faire effacer/]) assert.match(privacy, fact);
});

test("the privacy page covers the family's own voice: use, retention, deletion", async () => {
  const privacy = await readFile(new URL("../public/confidentialite/index.html", import.meta.url), "utf8");
  for (const fact of [/Votre voix sert uniquement à cette annonce/, /elle ne sert pas à créer une autre voix/, /Chaque enregistrement est effacé au bout de 12 mois/, /la garde jusqu'à la version suivante/, /sa narration et tous les enregistrements disparaissent/]) assert.match(privacy, fact);
});

test("the breakdown sensor is on the home and error pages, and the privacy page explains it", async () => {
  const tag = `<script type="module" src="${sensorOrigin}/f.js?p=bebebonjour"></script>`;
  const [notFound, demo, privacy] = await Promise.all(["../public/404.html", "../demo.html", "../public/confidentialite/index.html"]
    .map((path) => readFile(new URL(path, import.meta.url), "utf8")));
  for (const page of [html, notFound]) assert.ok(page.includes(tag));
  assert.ok(!demo.includes(sensorOrigin));
  assert.match(privacy, /le type d'erreur[^.]*le modèle de la page/);
  assert.match(privacy, /Les annonces des familles n'en ont pas\./);
});

test("internal operating notes keep the hosted boundary explicit", () => {
  assert.doesNotMatch(readme, /VITE_FULFILLMENT_API_APPROVED_HOSTED_ORIGIN/);
  assert.match(readme, /memory only/i);
  assert.match(readme, /Content-Security-Policy/);
});

test("release notes describe the free-launch, operator-read order path", () => {
  assert.match(readme, /All four public CTAs use `\/delivery`/i);
  assert.match(readme, /https:\/\/api-production-c9013a1c\.up\.railway\.app/);
  assert.match(readme, /private Operations console is not a customer-facing status portal/i);
  assert.match(readme, /operator reads every request before any generation/i);
  assert.match(readme, /free during the launch/i);
  assert.match(readme, /€10/);
  assert.doesNotMatch(readme, /€39|39 €/);
});

test("delivery, announcements and interest routes proxy to the exact Railway origin on the same domain", () => {
  const origin = "https://api-production-c9013a1c.up.railway.app";
  assert.equal(vercel.redirects, undefined);
  assert.deepEqual(vercel.rewrites, [
    { source: "/delivery", destination: `${origin}/delivery` },
    { source: "/delivery/", destination: `${origin}/delivery` },
    { source: "/delivery/:path*", destination: `${origin}/delivery/:path*` },
    { source: "/announcements/:path*", destination: `${origin}/announcements/:path*` },
    { source: "/demo", destination: "/demo.html" },
    { source: "/interest/subscribe", destination: `${origin}/interest/subscribe` },
    { source: "/interest/confirm", destination: `${origin}/interest/confirm` },
    { source: "/interest/unsubscribe", destination: `${origin}/interest/unsubscribe` },
  ]);
});

test("metadata, error page and machine-readable service facts stay public and consistent", async () => {
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const offer = graph.find(item => item['@type'] === 'Service').offers;
  assert.equal(offer.description, 'Offert aux 50 premières familles, puis 10 €.');
  assert.ok(html.replaceAll('&nbsp;', ' ').includes(offer.description));
  assert.equal(offer.price, '0');
  assert.match(await readFile(new URL('../public/404.html', import.meta.url), 'utf8'), /name="robots" content="noindex/);
  assert.doesNotMatch(await readFile(new URL('../public/llms.txt', import.meta.url), 'utf8'), /\/announcements\//);
  assert.ok(!vercel.rewrites.some(r => r.source === '/(.*)'));
});

test("a push deploys nothing: the page goes online from Pilotage with the API", () => {
  assert.equal(vercel.git.deploymentEnabled, false);
});

test("landing CSP does not apply to the proxied delivery pages, which send their own", () => {
  const source = new RegExp(`^${vercel.headers[0].source.replace(/^\//, "/")}$`);
  for (const path of ["/", "/demo", "/anything"]) assert.match(path, source);
  for (const path of ["/delivery", "/delivery/review", "/announcements/abc"]) assert.doesNotMatch(path, source);
  assert.match("/deliveryfoo", source);
});
