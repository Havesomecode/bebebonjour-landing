// Draws the paper cot mobile of /neutre and writes it between the <!-- mobile --> marks of neutre/index.html.
// Run by hand after changing the drawing: node scripts/mobile.mjs
// Each hanging piece is its own HTML layer, turned around the knot it hangs from (inline transform-origin),
// so the browser moves bitmaps instead of repainting paths on every frame. A piece hung under another is
// nested in it, so every thread stays attached. Each svg[data-pane] is one line of the narration
// (src/shared.js, lightByLine): 1 ring and sun, 2 cloud and balloon, 3 twig and boat, 4 the name, 5 the trimmings.
import { readFile, writeFile } from "node:fs/promises";

const W = 440, H = 690;
const INK = "#33233b", PAPER = "#fffaf3", CREAM = "#f1e4d3", CORAL = "#d9694a", CORAL2 = "#b94f37", PEACH = "#f0a283",
  OCHRE = "#e2aa3d", OCHRE2 = "#bd8426", BUTTER = "#f5cd6c", TEAL = "#3f8a86", TEAL2 = "#2c6a68", SAGE = "#8db5a3",
  BLUE = "#9dbfcb", BLUE2 = "#6f9aab", WOOD = "#b9845a", WOOD2 = "#8d5e3f", WOOD3 = "#ddb083", THREAD = "#7d6070";

const n = (v) => Math.round(v * 10) / 10;
const p = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${extra}/>`;
const c = (x, y, r, fill, extra = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${fill}"${extra}/>`;
const line = (d, stroke, width, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"${extra}/>`;
const stitch = (d, stroke) => line(d, stroke, 1.5, ' stroke-dasharray="4 5"');
const at = (x, y, inner, turn = 0) => `<g transform="translate(${n(x)} ${n(y)})${turn ? ` rotate(${turn})` : ""}">${inner}</g>`;
// The soft shadow a cut piece throws: its silhouette again, a little lower and to the right.
const shadow = (inner) => `<g transform="translate(7 11)" opacity=".13">${inner.replace(/fill="(?!none)[^"]*"/g, 'fill="#6b2f2a"').replace(/stroke="[^"]*"/g, 'stroke="#6b2f2a"')}</g>`;
const thread = (x1, y1, x2, y2) => line(`M${x1} ${y1}L${x2} ${y2}`, THREAD, 1.4) + c(x1, y1, 3.2, WOOD2);
// A paper bead threaded on a string.
const bead = (x, y, r, a, b) => c(x, y, r, a) + p(`M${x} ${y - r}A${r} ${r} 0 0 1 ${x} ${y + r}Z`, b) + c(x - r * 0.35, y - r * 0.4, n(r * 0.22), PAPER);

const svg = (pane, inner) => `<svg viewBox="0 0 ${W} ${H}" data-pane="${pane}" focusable="false">${inner}</svg>`;
const sway = (name, x, y, inner) => `<div class="sway sway-${name}" style="transform-origin:${n((x / W) * 100)}% ${n((y / H) * 100)}%">\n${inner}\n</div>`;

// ---- the wooden ring, seen a little from below, and its cord ----
const back = "M52 140A168 30 0 0 1 388 140", front = "M52 140A168 30 0 0 0 388 140";
const ring = [
  shadow(line(back, WOOD, 7) + line(front, WOOD, 12)),
  line("M220 -150V40", THREAD, 2.4),
  line("M220 40L56 138M220 40L384 138", THREAD, 1.5),
  line(back, WOOD2, 8), line(front, WOOD2, 14), line(front, WOOD, 10),
  line("M60 146A168 30 0 0 0 380 146", WOOD3, 2.4, ' opacity=".85"'),
  c(52, 140, 7, WOOD2), c(388, 140, 7, WOOD2),
  c(220, 40, 10, WOOD), c(217, 37, 3, WOOD3), c(220, 20, 5.5, CORAL), c(220, 8, 4, TEAL),
].join("");
const wraps = line(front, CORAL, 14.5, ' stroke-linecap="butt" stroke-dasharray="7 70" stroke-dashoffset="-34"')
  + line(front, TEAL, 14.5, ' stroke-linecap="butt" stroke-dasharray="7 70" stroke-dashoffset="-46"');

// ---- 1: the sun ----
// Rounded paper rays, long and short, clear of the disc's edge; a sleeping face.
const rays = (turn, fill, len, width) => Array.from({ length: 10 }, (_, i) =>
  `<rect x="${-width / 2}" y="${-len}" width="${width}" height="${len - 30}" rx="${width / 2}" fill="${fill}" transform="rotate(${turn + i * 36})"/>`).join("");
const sunShape = rays(18, CORAL, 57, 9) + rays(0, OCHRE, 68, 13) + c(0, 0, 42, OCHRE);
const sun = at(82, 250, shadow(sunShape) + sunShape
  + c(0, 0, 36, BUTTER) + p("M0 -36A36 36 0 0 1 0 36Z", "#f0c157") + stitch("M0 -31A31 31 0 1 1 -.1 -31", OCHRE2)
  + line("M-18 -4Q-12 2 -6 -4M6 -4Q12 2 18 -4", INK, 2.2) + line("M-8 11Q0 18 8 11", INK, 2.2)
  + c(-19, 8, 5, PEACH) + c(19, 8, 5, PEACH));

// ---- 2: two clouds and their drops; the balloon ----
const cloudPath = "M-54 24C-72 24 -74 -6 -50 -8C-52 -32 -22 -40 -9 -22C0 -46 40 -42 40 -13C66 -18 76 24 50 24Z";
const drop = (x, len, a, b) => line(`M${x} 22V${22 + len}`, THREAD, 1.1) + at(x, 22 + len,
  p("M0 0C3 7 9 11 9 18A9 9 0 0 1 -9 18C-9 11 -3 7 0 0Z", a) + p("M0 0C3 7 9 11 9 18A9 9 0 0 1 0 27Z", b));
const behind = `<path d="${cloudPath}" fill="${BLUE}" transform="translate(16 -15) scale(.86)"/>`;
const cloud = at(160, 360, shadow(behind + p(cloudPath, PAPER))
  + drop(-32, 30, BLUE, BLUE2) + drop(2, 52, TEAL, TEAL2) + drop(32, 22, BLUE, BLUE2)
  + behind + p(cloudPath, PAPER) + p("M-64 8C-40 20 -20 4 0 13C22 22 44 2 65 10C66 18 60 24 50 24H-54C-60 24 -63 18 -64 8Z", "#e3ebec")
  + stitch("M-55 14C-62 2 -54 0 -43 -1C-44 -24 -20 -29 -10 -12C-4 -36 32 -35 32 -5C50 -10 60 4 55 14", BLUE2));

const env = "M0 64C-20 52 -54 26 -54 -9C-54 -43 -30 -66 0 -66C30 -66 54 -43 54 -9C54 26 20 52 0 64Z";
const gore = (sx, fill) => `<path d="${env}" fill="${fill}" transform="scale(${sx} 1)"/>`;
const basket = p("M-17 84H17L13 104H-13Z", WOOD) + p("M-19 81H19V88H-19Z", WOOD2);
const balloon = at(352, 262, shadow(p(env, CORAL) + basket)
  + line("M-13 58L-15 82M13 58L15 82M0 64V82", THREAD, 1.3)
  + p(env, CORAL) + gore(0.72, PAPER) + gore(0.44, TEAL) + gore(0.16, BUTTER)
  + p("M0 -66C30 -66 54 -43 54 -9C54 26 20 52 0 64Z", INK, ' opacity=".09"')
  + p("M-49 14Q-41 25 -33 17Q-25 29 -16 21Q-8 33 0 24Q8 33 16 21Q25 29 33 17Q41 25 49 14Q44 27 36 35Q0 48 -36 35Q-44 27 -49 14Z", OCHRE)
  + stitch("M-37 31Q0 44 37 31", PAPER)
  + basket + line("M-14 93H14M-13 99H13M-6 89V104M6 89V104", WOOD3, 1.3) + c(0, -67, 4, WOOD2));

// ---- 3: the leafy twig and the folded boat ----
const leaf = (x, y, turn, size, a, b) => at(x, y, `<g transform="scale(${size})">`
  + p("M0 0C7 -15 27 -18 42 0C27 18 7 15 0 0Z", a) + p("M0 0C7 -15 27 -18 42 0Z", b) + line("M3 0H31", PAPER, 1.2, ' opacity=".8"') + "</g>", turn);
const leaves = [
  leaf(-46, 14, 168, 0.82, TEAL, TEAL2), leaf(-30, 5, -112, 0.94, SAGE, "#a9cbbb"), leaf(-24, 5, 96, 0.9, TEAL, TEAL2),
  leaf(4, -2, -72, 1, TEAL, "#54a19c"), leaf(8, -2, 66, 0.96, SAGE, "#a9cbbb"),
  leaf(32, -6, -96, 0.78, SAGE, "#a9cbbb"), leaf(46, -8, -14, 0.8, TEAL, "#54a19c"),
].join("");
const twigStem = "M-52 16C-24 0 16 -2 50 -9";
const berries = [[-12, 14], [-3, 21], [24, 9]].map(([x, y]) => line(`M${x - 3} 1L${x} ${y}`, WOOD2, 1.6) + c(x, y, 6, CORAL) + c(x - 2, y - 2, 1.6, PEACH)).join("");
const twig = at(72, 456, shadow(leaves + line(twigStem, WOOD2, 6)) + berries + line(twigStem, WOOD2, 6) + leaves + c(0, 0, 3.6, WOOD3));

const hull = "M-62 0L-26 4L0 -44L26 4L62 0L36 34H-36Z";
const wave = "M-58 34Q-46 24 -34 34Q-22 24 -10 34Q2 24 14 34Q26 24 38 34Q50 24 58 34Q40 50 0 49Q-40 50 -58 34Z";
const boat = at(336, 462, shadow(p(hull, PAPER) + p(wave, BLUE))
  + p("M0 -44L26 4H-26Z", BUTTER) + p("M0 -44L26 4H0Z", OCHRE) + p("M-62 0L-26 4H26L62 0L36 34H-36Z", CORAL)
  + p("M-62 0L-26 4L-36 34Z", CORAL2) + p("M62 0L26 4L36 34Z", PEACH) + line("M-26 4H26", CORAL2, 1.6)
  + stitch("M-26 27H26", PAPER) + p(wave, BLUE) + stitch("M-42 39Q0 46 42 39", PAPER));

// ---- 4: the name, on a luggage tag ----
const tag = "M112 512H328L356 540V608Q356 620 344 620H96Q84 620 84 608V540Z";
const under = `<path d="${tag}" fill="${TEAL}" transform="rotate(-3.2 220 566)"/><path d="${tag}" fill="${OCHRE}" transform="rotate(2 220 566)"/>`;
const nameTag = shadow(under + p(tag, PAPER)) + thread(220, 170, 220, 526) + under + p(tag, PAPER)
  + p("M328 512L356 540H336Q328 540 328 532Z", CREAM)
  + stitch("M116 521H320L347 547V606Q347 611 342 611H98Q93 611 93 606V547Z", CORAL)
  + c(220, 530, 10, OCHRE) + c(220, 530, 4.5, "#8d6a62") + line("M220 508Q212 518 220 530Q228 518 220 508", THREAD, 1.6)
  + `<text class="mobile-name" x="220" y="592" text-anchor="middle">Camille</text>`;

// ---- 5: trimmings ----
const pennants = [[113, 631], [149, 642], [185, 649], [220, 651], [255, 649], [291, 642], [327, 631]].map(([x, y], i) => {
  const [a, b] = [[CORAL, CORAL2], [OCHRE, OCHRE2], [TEAL, TEAL2], [BLUE, BLUE2]][i % 4];
  return p(`M${x - 13} ${y - 2}H${x + 13}A13 15 0 0 1 ${x - 13} ${y - 2}Z`, a) + p(`M${x} ${y - 2}H${x + 13}A13 15 0 0 1 ${x} ${y + 13}Z`, b) + c(x, y + 3, 2.4, PAPER);
}).join("");
const garland = line("M94 618Q220 682 346 618", THREAD, 1.4) + pennants;
const dot = (x, y, r, fill) => c(x + 3, y + 5, r, "#6b2f2a", ' opacity=".12"') + c(x, y, r, fill);
const curl = (x, y, turn, stroke) => at(x, y, line("M-9 3Q-3 -7 3 0T13 -3", stroke, 3.6), turn);
const confetti = [
  dot(262, 214, 5, CORAL), dot(284, 344, 6.5, OCHRE), dot(254, 438, 4, TEAL), dot(176, 232, 4, BLUE2), dot(30, 372, 5, TEAL),
  dot(420, 430, 5.5, OCHRE), dot(418, 196, 4, TEAL), dot(132, 196, 3.5, CORAL), dot(150, 492, 5, CORAL), dot(398, 540, 4, BLUE2),
  dot(44, 560, 4.5, OCHRE), curl(276, 272, -24, TEAL), curl(404, 370, 70, BLUE2), curl(36, 540, -50, CORAL),
].join("");

const drawing = [
  sway("arm", 220, -150, [
    svg(1, ring), svg(5, wraps),
    sway("sun", 80, 157, [
      svg(1, thread(80, 157, 82, 190) + sun),
      sway("twig", 82, 312, svg(3, thread(82, 312, 72, 456) + twig) + svg(5, bead(79, 352, 7, CORAL, CORAL2) + bead(77, 381, 5, OCHRE, OCHRE2))),
    ].join("\n")),
    sway("cloud", 164, 168, svg(2, thread(164, 168, 158, 334) + cloud) + svg(5, bead(162, 232, 5.5, TEAL, TEAL2) + bead(161, 262, 8, PEACH, CORAL) + bead(160, 290, 4, OCHRE, OCHRE2))),
    sway("balloon", 350, 159, [
      svg(2, thread(350, 159, 352, 196) + balloon),
      sway("boat", 346, 366, svg(3, thread(346, 366, 336, 418) + boat) + svg(5, bead(341, 392, 6, TEAL, TEAL2))),
    ].join("\n")),
    sway("tag", 220, 170, sway("kick", 220, 170, [
      svg(4, nameTag), svg(5, bead(220, 362, 5, BLUE, BLUE2) + bead(220, 392, 9, OCHRE, OCHRE2) + bead(220, 423, 6, CORAL, CORAL2) + garland),
    ].join("\n"))),
  ].join("\n")),
  sway("confetti", 220, 345, svg(5, confetti)),
].join("\n");

const file = new URL("../neutre/index.html", import.meta.url);
const html = await readFile(file, "utf8");
await writeFile(file, html.replace(/<!-- mobile -->[\s\S]*<!-- \/mobile -->/, () => `<!-- mobile -->\n${drawing}\n<!-- /mobile -->`));
