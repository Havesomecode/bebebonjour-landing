// Draws the zellige panel of the home page and writes it between the <!-- zellige --> marks of index.html.
// Run by hand after changing the drawing: node scripts/zellige.mjs
// The drawing never moves: what moves over it (glaze, sparks, halo) is HTML in index.html, so the browser
// does not repaint these paths on every frame.
// Each [data-pane] group is one step of the narration (src/shared.js, lightByLine): 1 the heart of the
// rosette, 2 and 3 its rings, 4 the arch, 5 the field and the frame, 6 the name.
import { readFile, writeFile } from "node:fs/promises";

const n2 = (v) => Math.round(v * 10) / 10;
const polar = (cx, cy, deg, r) => [cx + r * Math.sin((deg * Math.PI) / 180), cy - r * Math.cos((deg * Math.PI) / 180)];
const poly = (points, fill, extra = "") => `<path d="M${points.map(([x, y]) => `${n2(x)} ${n2(y)}`).join("L")}Z" fill="${fill}"${extra}/>`;
const pick = (list, i) => list[((i % list.length) + list.length) % list.length];

// Eight-point star (khatam): two squares, tips at radius R.
const star8 = (cx, cy, R, turn = 0) => Array.from({ length: 16 }, (_, k) => polar(cx, cy, turn + k * 22.5, k % 2 ? R * 0.7654 : R));
// The cross left between four touching stars of radius R.
const CROSS = [[0, -1], [0.2929, -0.7071], [0.2929, -0.2929], [0.7071, -0.2929], [1, 0], [0.7071, 0.2929], [0.2929, 0.2929], [0.2929, 0.7071], [0, 1], [-0.2929, 0.7071], [-0.2929, 0.2929], [-0.7071, 0.2929], [-1, 0], [-0.7071, -0.2929], [-0.2929, -0.2929], [-0.2929, -0.7071]];
const cross = (cx, cy, R) => CROSS.map(([x, y]) => [cx + x * R, cy + y * R]);

const GROUND = "#e2d6ba", IVORY = "#fdf8ea", IVORY2 = "#f3e9d0", HONEY = "#e0ad45", SAFFRON = "#eec562", CLAY = "#b8583a";
const GREENS = ["#234338", "#2f5443", "#2a5c4b"], FOREST = "#2f5443", EMERALD = "#3f7a5d", TEAL = "#2b6b6a", BLUE = "#2f5b8a";

// A pointed horseshoe arch: two arcs of radius ARC, centred 14 px either side of the axis.
const ARC = 152.5, APEX = 108.1, OPENING = `M96 542V325A${ARC} ${ARC} 0 0 1 220 ${APEX}A${ARC} ${ARC} 0 0 1 344 325V542Z`;
const panes = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };

// The field: stars and crosses, cut by the opening. The part inside the head of the arch is laid first.
// Tiles that the rosette covers whole are not drawn.
const CX = 220, CY = 232, R = 31, field = { 4: [], 5: [] }, hidden = (x, y) => Math.hypot(x - CX, y - CY) < 50;
for (let row = -2; row <= 5; row++) for (let col = -1; col <= 5; col++) {
  const crossX = 96 + col * 62, crossY = 232 + row * 62, starX = crossX + R, starY = crossY + R;
  const crossPane = crossY < 330 ? 4 : 5, starPane = starY < 330 ? 4 : 5;
  if (!hidden(crossX, crossY)) field[crossPane].push(poly(cross(crossX, crossY, R), pick(GREENS, col * 2 + row * 3)));
  if (!hidden(starX, starY)) field[starPane].push(poly(star8(starX, starY, R), (col + row) % 2 ? IVORY : IVORY2), poly(star8(starX, starY, R * 0.42, 22.5), (col + row) % 2 ? HONEY : CLAY, ' stroke-width="1.2"'));
}

// The rosette: sixteen-fold, three rings out from a star, ending in a sixteen-point outline.
const a = (i) => i * 22.5, b = (i) => (i + 0.5) * 22.5, at = (deg, r) => polar(CX, CY, deg, r);
const zigzag = (tip, valley) => Array.from({ length: 32 }, (_, k) => at(k * 11.25, k % 2 ? valley : tip));
panes[1].push(poly(zigzag(11, 24), HONEY), `<circle cx="${CX}" cy="${CY}" r="5.5" fill="${IVORY}" stroke-width="1.4"/>`);
for (let i = 0; i < 16; i++) {
  panes[1].push(poly([at(a(i), 11), at(b(i - 1), 24), at(a(i), 44), at(b(i), 24)], i % 2 ? FOREST : EMERALD));
  const ring1 = [at(b(i), 24), at(a(i + 1), 44), at(a(i + 1) - 4, 50), at(a(i + 1), 56), at(b(i), 70), at(a(i), 56), at(a(i) + 4, 50), at(a(i), 44)];
  panes[2].push(poly(ring1, i % 2 ? IVORY : IVORY2), poly([at(a(i), 44), at(a(i) + 4, 50), at(a(i), 56), at(a(i) - 4, 50)], CLAY, ' stroke-width="1.4"'));
  const ring2 = [at(a(i), 56), at(b(i), 70), at(b(i) - 2.8, 77), at(b(i), 84), at(a(i), 98), at(b(i - 1), 84), at(b(i - 1) + 2.8, 77), at(b(i - 1), 70)];
  panes[3].push(poly(ring2, i % 2 ? TEAL : BLUE), poly([at(b(i), 70), at(b(i) + 2.8, 77), at(b(i), 84), at(b(i) - 2.8, 77)], SAFFRON, ' stroke-width="1.4"'));
}
panes[3].unshift(poly(zigzag(106, 90), HONEY, ' stroke-width="1.6"'));

// The arch: wedges around its head, alternately clay and ivory, meeting in a keystone; two glazed jambs.
const WEDGES = 13, INNER = ARC + 1, OUTER = ARC + 16.5, spring = 115.2, from = (r) => (Math.asin(14 / r) * 180) / Math.PI;
for (const side of [1, -1]) for (let i = 0; i < WEDGES; i++) {
  const edge = (r, t) => polar(220 - side * 14, 260, side * (from(r) + (t * (spring - from(r))) / WEDGES), r), steps = [0, 0.5, 1];
  panes[4].push(poly([...steps.map((t) => edge(INNER, i + t)), ...steps.map((t) => edge(OUTER, i + 1 - t))], i % 2 ? IVORY : CLAY));
}
for (const x of [80, 344]) panes[5].push(`<path d="M${x} 329H${x + 16}V542H${x}Z" fill="${GREENS[0]}"/>`, `<path d="M${x} 329H${x + 16}V343H${x}Z" fill="${HONEY}"/>`, `<path d="M${x + 8} 349V536" fill="none" stroke="${HONEY}" stroke-width="1.5"/>`);
for (const x of [90, 350]) panes[4].push(poly(star8(x, 80, 19), FOREST), poly(star8(x, 80, 8.5, 22.5), HONEY, ' stroke-width="1.2"'));

// The frame: one green tile per 32 px with a set-in diamond, a honey tile at each corner.
const tile = (x, y, i) => {
  const cx = x + 16, cy = y + 16, diamond = (r) => [[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]];
  if (i === "corner") return `<path d="M${x} ${y}h32v32h-32Z" fill="${HONEY}"/>` + poly(star8(cx, cy, 12), GREENS[0], ' stroke-width="1.2"');
  return `<path d="M${x} ${y}h32v32h-32Z" fill="${pick(GREENS, i)}"/>` + poly(diamond(10), IVORY, ' stroke-width="1.2"') + poly(diamond(4.5), i % 2 ? CLAY : HONEY, ' stroke="none"');
};
for (let i = 0; i < 12; i++) for (const y of [18, 626]) panes[5].push(tile(28 + i * 32, y, i % 11 ? Math.min(i, 11 - i) : "corner"));
for (let j = 1; j < 19; j++) for (const x of [28, 380]) panes[5].push(tile(x, 18 + j * 32, Math.min(j, 19 - j)));

// The name, in both scripts as on the announcement.
panes[6].push(
  `<path d="M70 554H370V616H70Z" fill="${CLAY}"/>`,
  poly(star8(88, 585, 12), SAFFRON, ' stroke-width="1.4"'), poly(star8(352, 585, 12), SAFFRON, ' stroke-width="1.4"'),
  `<path d="M106 560H334V610H106Z" fill="#fffcf2" stroke="#b98a2a" stroke-width="1.5"/>`,
  `<text class="zellige-name" x="172" y="598" text-anchor="middle" stroke="none">Amal</text>`,
  poly(star8(226, 586, 5), HONEY, ' stroke="none"'),
  `<text class="zellige-name-ar" x="276" y="597" text-anchor="middle" stroke="none" lang="ar" direction="rtl">أمل</text>`,
);

// Carved plaster between the arch and the frame: a faint lattice of diamonds.
const PLASTER = `<pattern id="zellige-plaster" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M8 0L16 8L8 16L0 8Z" fill="#e9dfc6"/></pattern>`;

const group = (pane, content, extra = "") => `<g data-pane="${pane}"${extra}>${content}</g>`;
const svg = `<svg class="zellige-svg" viewBox="0 0 440 690" aria-hidden="true" focusable="false">
<defs>
<clipPath id="zellige-opening"><path d="${OPENING}"/></clipPath>
<clipPath id="zellige-clip" clipPathUnits="objectBoundingBox"><path transform="scale(${1 / 440} ${1 / 690})" d="${OPENING}"/></clipPath>
${PLASTER}
</defs>
<path d="M14 6H426V672H14Z" fill="#cfc3a4"/><path d="M20 11H420V666H20Z" fill="#ebe1c8"/>
<path d="M6 664H434L426 680H14Z" fill="#ddd1b3"/><path d="M14 680H426V686H14Z" fill="#b9aa86"/>
<path d="M28 18H412V658H28Z" fill="${GROUND}"/><path d="M60 50H380V626H60Z" fill="#f4ecd8"/><path d="M60 50H380V626H60Z" fill="url(#zellige-plaster)"/>
<path d="${OPENING}" fill="${GROUND}"/>
<g stroke="${GROUND}" stroke-width="2" stroke-linejoin="round">
<g clip-path="url(#zellige-opening)">
${group(4, field[4].join(""))}
${group(5, field[5].join(""))}
${group(3, panes[3].join(""))}
${group(2, panes[2].join(""))}
${group(1, panes[1].join(""))}
<path d="${OPENING}" transform="translate(4 5)" fill="none" stroke="#1b2a20" stroke-opacity=".2" stroke-width="9"/>
</g>
${group(4, panes[4].join(""))}
${group(5, panes[5].join(""))}
${group(6, panes[6].join(""))}
</g>
<path d="${OPENING}" fill="none" stroke="#8d7f5c" stroke-width="1.5"/>
<path d="M60 50H380V626H60Z" fill="none" stroke="#b9aa86" stroke-width="1.5"/>
</svg>`;

const page = new URL("../index.html", import.meta.url);
const html = await readFile(page, "utf8");
const drawn = html.replace(/<!-- zellige -->[\s\S]*<!-- \/zellige -->/, () => `<!-- zellige -->\n${svg}\n<!-- /zellige -->`);
if (!drawn.includes(svg)) throw new Error("index.html has no <!-- zellige --> … <!-- /zellige --> marks");
await writeFile(page, drawn);
