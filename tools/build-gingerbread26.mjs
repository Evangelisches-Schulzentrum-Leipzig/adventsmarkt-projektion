// Generates assets/img/gingerbread26.svg from the 2026 outline (assets/img/outline26.svg)
// and the hand-editable elements sheet. Run: node tools/build-gingerbread26.mjs
// NOTE: this overwrites assets/img/gingerbread26.svg. If you edited that file by hand, run tools/embed-svgs.mjs instead.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const img = (n) => path.join(root, 'assets', 'img', n);
const W = 1538, H = 867;

// ---------- helpers ----------
const f = (n) => +n.toFixed(1);
function mulberry32(a) {
    return () => {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const rng = mulberry32(2026);
const rr = (a, b) => a + rng() * (b - a);
const lerp = (a, b, t) => a + (b - a) * t;
const line = (x0, y0, x1, y1) => (x) => lerp(y0, y1, (x - x0) / (x1 - x0));

// Bounding box of an absolute M/L/H/V/C/Z path (control points included, good enough for layout)
function bbox(d) {
    let x = 0, y = 0, sx = 0, sy = 0;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const add = (px, py) => { minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py); };
    for (const m of d.matchAll(/([MLHVCZ])([^MLHVCZ]*)/g)) {
        const cmd = m[1];
        const n = (m[2].match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || []).map(Number);
        if (cmd === 'M') { x = n[0]; y = n[1]; sx = x; sy = y; add(x, y); for (let i = 2; i < n.length; i += 2) { x = n[i]; y = n[i + 1]; add(x, y); } }
        else if (cmd === 'L') { for (let i = 0; i < n.length; i += 2) { x = n[i]; y = n[i + 1]; add(x, y); } }
        else if (cmd === 'H') { for (const v of n) { x = v; add(x, y); } }
        else if (cmd === 'V') { for (const v of n) { y = v; add(x, y); } }
        else if (cmd === 'C') { for (let i = 0; i < n.length; i += 2) add(n[i], n[i + 1]); x = n[n.length - 2]; y = n[n.length - 1]; }
        else if (cmd === 'Z') { x = sx; y = sy; }
    }
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
}

// ---------- read outline ----------
const outlineSrc = fs.readFileSync(img('outline26.svg'), 'utf8');
const paths = [...outlineSrc.matchAll(/<path\b([^>]*)\/>/g)].map((m) => {
    const a = m[1];
    return { d: (a.match(/ d="([^"]+)"/) || [])[1], fill: (a.match(/ fill="([^"]+)"/) || [])[1] };
});
const outlineD = paths[paths.length - 1].d; // stroke-only path containing every edge
const pieces = paths.slice(0, paths.length - 1).map((p, i) => ({ i, ...p, bb: bbox(p.d) }));

// Index = order of <path> in outline26.svg
const WINDOW_IDX = [88, 89, 90, 91, 92, 93, 94, 95, 96, 97];
const GROUPS = {
    wallPanel: [1, 13, 15, 16, 17, 18, 19, 20, 58, 60, 68, 6],
    spandrel: [39, 33, 32, 49, 56, 66],
    archRing: [22, 23, 24, 25, 27, 28, 29, 30, 35, 36, 37, 38, 52, 54, 55, 61, 63, 64, 87],
    keystone: [41, 31, 42, 53, 62],
    impost: [40, 34, 26, 21, 57, 65, 86, 50, 51, 59, 67],
    cornice: [46, 44, 43, 48, 14],
    slab: [47],
    frieze: [45],
    plinth: [7],
    hoodTop: [84, 80, 76, 73, 69, 81, 70],
    hoodLeg: [85, 83, 82, 79, 78, 77, 75, 74, 71, 72],
    pediment: [2, 3, 4, 5, 8, 9, 10, 11, 12, 98]
};
const cls = {};
for (const [g, list] of Object.entries(GROUPS)) for (const i of list) cls[i] = g;

// ---------- facade lines (measured on outline26) ----------
const slabTop = line(3, 7.5, 1536, 25.5);
const friezeTop = line(37.5, 60.5, 1487.5, 83.5);
const friezeBot = line(38.2, 120.7, 1489.25, 136.3);
const corniceTop = line(126.5, 535, 1493, 541.4);
const corniceMid = line(30, 545.7, 1488, 553.8);
const plinthTop = () => 822.5;

// ---------- frosting cap (icing strip with scalloped bottom edge + drips) ----------
function frost(x0, x1, topY, th, dmin, dmax, o = {}) {
    const { dripChance = 0.22, dripMin = 14, dripMax = 28, cell = [16, 30] } = o;
    let d = `M${f(x0)} ${f(topY(x0))}L${f(x1)} ${f(topY(x1))}`;
    let x = x1;
    while (x > x0 + 4) {
        const drip = rng() < dripChance;
        const w = drip ? rr(8, 11) : rr(cell[0], cell[1]);
        const xl = Math.max(x0, x - w);
        const dep = drip ? rr(dripMin, dripMax) : rr(dmin, dmax);
        const yr = topY(x) + th, yl = topY(xl) + th;
        d += `L${f(x)} ${f(yr)}C${f(x)} ${f(yr + dep * 1.33)} ${f(xl)} ${f(yl + dep * 1.33)} ${f(xl)} ${f(yl)}`;
        x = xl;
    }
    return d + 'Z';
}

// ---------- candy builders ----------
const ORDER = [0, 3, 2, 1, 4];
let candyCounter = 0;
const nextK = () => ORDER[candyCounter++ % ORDER.length];

function smartie(x, y, r, k = nextK()) {
    return `<g class="cd"><circle class="k${k}" cx="${f(x)}" cy="${f(y)}" r="${r}" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/><ellipse cx="${f(x - r * .3)}" cy="${f(y - r * .35)}" rx="${f(r * .38)}" ry="${f(r * .22)}" fill="#fff" opacity=".6"/></g>`;
}
function gumdrop(x, y, r, k = nextK()) {
    const d = `M${f(x - r)} ${f(y + r * .7)}A${r} ${f(r * 1.05)} 0 0 1 ${f(x + r)} ${f(y + r * .7)}Z`;
    return `<g class="cd"><path class="k${k}" d="${d}" stroke="#fff" stroke-opacity=".5" stroke-width="1.6"/><ellipse cx="${f(x - r * .32)}" cy="${f(y - r * .22)}" rx="${f(r * .32)}" ry="${f(r * .2)}" fill="#fff" opacity=".6"/><path d="M${f(x - r * .8)} ${f(y + r * .5)}H${f(x + r * .8)}" stroke="#fff" stroke-opacity=".5" stroke-width="1.3" stroke-dasharray="1.6 3.4" stroke-linecap="round"/></g>`;
}
function pearls(d, w = 6.5, gap = 13, cls2 = 'pearl') {
    return `<path class="${cls2}" d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="0 ${gap}"/>`;
}
function peppermint(cx, cy, r, idx) {
    const n = 8, swirl = 1.0, wedges = [];
    for (let i = 0; i < n; i++) {
        const a1 = (i / n) * Math.PI * 2, a2 = a1 + (Math.PI * 2) / n / 2;
        const all = [];
        for (let t = 0; t <= 1.001; t += .125) all.push([Math.cos(a1 + swirl * t) * r * t, Math.sin(a1 + swirl * t) * r * t]);
        for (let k = 1; k < 4; k++) { const a = a1 + swirl + (a2 - a1) * k / 4; all.push([Math.cos(a) * r, Math.sin(a) * r]); }
        for (let t = 1; t >= -0.001; t -= .125) { const tt = Math.max(t, 0); all.push([Math.cos(a2 + swirl * tt) * r * tt, Math.sin(a2 + swirl * tt) * r * tt]); }
        wedges.push(`M${all.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}Z`);
    }
    return `<g class="med" id="med${idx}" data-cx="${cx}" data-cy="${cy}" transform="translate(${cx} ${cy})">
<circle r="${r + 3}" fill="#7a3512"/><circle r="${r}" fill="#fffaf0"/>
<g class="med-spin"><path d="${wedges.join('')}" class="k0"/></g>
<circle r="${r}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3"/>
<ellipse cx="${f(-r * .3)}" cy="${f(-r * .42)}" rx="${f(r * .34)}" ry="${f(r * .17)}" fill="#fff" opacity=".55" transform="rotate(-25 ${f(-r * .3)} ${f(-r * .42)})"/>
<g class="med-face" opacity="0"><circle r="${r - 4}" fill="#fffaf0"/><text class="med-txt" text-anchor="middle" y="${f(r * .4)}" font-size="${f(r * 1.2)}"></text></g>
</g>`;
}
function star(cx, cy, R, r, n) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n; const rad = i % 2 ? r : R; pts.push(`${f(cx + Math.cos(a) * rad)} ${f(cy + Math.sin(a) * rad)}`); }
    return 'M' + pts.join('L') + 'Z';
}

// ---------- windows ----------
const windows = WINDOW_IDX.map((i) => pieces[i]);
const upper = windows.filter((p) => p.bb.h > 250).sort((a, b) => a.bb.x - b.bb.x);
const lower = windows.filter((p) => p.bb.h <= 250).sort((a, b) => a.bb.x - b.bb.x);

function windowSvg(p, id, isUpper, n) {
    const { x, y, w, h, cx } = p.bb;
    const bottom = y + h;
    let deco = '';
    if (isUpper) {
        const gy = y + h * .36, sag = 34;
        deco += `<path d="M${f(x - 5)} ${f(gy)}Q${f(cx)} ${f(gy + sag * 2)} ${f(x + w + 5)} ${f(gy)}" fill="none" stroke="#7a3512" stroke-width="2.4"/>`;
        for (let k = 0; k < 7; k++) {
            const t = (k + .5) / 7, px = lerp(x - 5, x + w + 5, t);
            const py = (1 - t) * (1 - t) * gy + 2 * t * (1 - t) * (gy + sag * 2) + t * t * gy;
            deco += `<circle class="bulb k${ORDER[k % 5]}" cx="${f(px)}" cy="${f(py + 5)}" r="6.5"/>`;
        }
        for (const sx of [x + w * .25, x + w * .75]) deco += `<path d="${star(sx, y + h * .68, 15, 7, 5)}" fill="#fff6c0" stroke="#e08a1e" stroke-width="2"/>`;
    } else {
        const tw = w * .6, th = h * .7, tb = bottom - 4;
        deco += `<path d="M${f(cx - tw / 2)} ${f(tb)}H${f(cx + tw / 2)}L${f(cx)} ${f(tb - th)}Z" fill="#2e9a45" stroke="#14602a" stroke-width="2.5" stroke-linejoin="round"/>`;
        deco += `<path d="M${f(cx - tw * .36)} ${f(tb - th * .36)}H${f(cx + tw * .36)}M${f(cx - tw * .22)} ${f(tb - th * .64)}H${f(cx + tw * .22)}" stroke="#14602a" stroke-width="2"/>`;
        for (const [fx, fy] of [[-.2, .15], [.18, .22], [-.08, .45], [.1, .55], [0, .78]]) deco += `<circle class="bulb k${nextK()}" cx="${f(cx + tw * fx)}" cy="${f(tb - th * fy)}" r="5.5"/>`;
        deco += `<path d="${star(cx, tb - th - 4, 13, 6, 5)}" fill="#ffe14a" stroke="#d98a10" stroke-width="2"/>`;
    }
    const mull = isUpper
        ? `M${f(cx)} ${f(y - 6)}V${f(bottom + 4)}M${f(x - 4)} ${f(y + h * .53)}H${f(x + w + 4)}`
        : `M${f(cx)} ${f(y - 6)}V${f(bottom + 4)}M${f(x - 4)} ${f(y + h * .45)}H${f(x + w + 4)}`;
    const shine = `<path d="M${f(x + w * .12)} ${f(bottom - 4)}L${f(x + w * .42)} ${f(y + 10)}H${f(x + w * .55)}L${f(x + w * .25)} ${f(bottom - 4)}Z" fill="#fff" opacity=".18"/>`;
    return `<g id="${id}" class="win ${isUpper ? 'upper' : 'lower'}" data-n="${n}" data-cx="${f(cx)}" data-bottom="${f(bottom)}" data-w="${f(w)}" data-h="${f(h)}" data-x="${f(x)}" data-y="${f(y)}">
<clipPath id="clip-${id}"><path d="${p.d}"/></clipPath>
<path class="off" d="${p.d}" fill="#000"/>
<g clip-path="url(#clip-${id})">
<g class="lit"><path class="glow" d="${p.d}" fill="url(#g-glow)"/><path class="tint" d="${p.d}" fill="#37e05a" opacity="0"/>${shine}<g class="deco">${deco}</g></g>
<g class="slot" transform="translate(${f(cx)} ${f(bottom)})"></g>
<g class="mull">
<path d="${mull}" fill="none" stroke="#5a2a10" stroke-width="8" stroke-linecap="round" opacity=".45" transform="translate(1.5 2.2)"/>
<path d="${mull}" fill="none" stroke="#fffaf0" stroke-width="6" stroke-linecap="round"/>
</g>
</g></g>`;
}

// ---------- wall ----------
const FILL = {
    wallPanel: 'url(#g-dough)', spandrel: 'url(#g-dough-light)', archRing: 'url(#g-dough-light)',
    keystone: '#fff0cf', impost: '#b4561f', cornice: '#b4561f', slab: 'url(#g-cane)', frieze: 'url(#g-dough-light)',
    plinth: '#8a3f17', hoodTop: '#b4561f', hoodLeg: 'url(#g-cane-v)', pediment: '#fff7ea'
};
let wall = '', speck = '';
for (const p of pieces) {
    if (!cls[p.i]) continue;
    const g = cls[p.i];
    wall += `<path id="p${p.i}" class="pc ${g}" d="${p.d}" fill="${FILL[g]}"/>`;
    if (['wallPanel', 'spandrel', 'archRing', 'frieze', 'cornice', 'impost', 'hoodTop'].includes(g)) speck += `<path d="${p.d}" fill="url(#g-speck)"/>`;
}

// ---------- decorations ----------
const frostPaths = [
    frost(8, 1532, slabTop, 5, 3, 8, { dripChance: 0, cell: [20, 36] }),
    frost(40, 1486, (x) => friezeTop(x) - 3, 4, 5, 12, { dripChance: .26, dripMin: 14, dripMax: 24 }),
    frost(130, 1493, (x) => corniceTop(x) - 2, 6, 3, 8, { dripChance: .12, dripMin: 8, dripMax: 14, cell: [18, 34] }),
    frost(10, 1500, plinthTop, 6, 5, 11, { dripChance: 0, cell: [22, 44] })
];
const frostSvg = `<g id="frost">${frostPaths.map((d) => `<path class="frost" d="${d}"/>`).join('')}</g>`;

let friezeCandy = '';
for (let x = 62; x < 1470; x += 29) friezeCandy += smartie(x, lerp(friezeTop(x), friezeBot(x), .56), 10.5);

let archCandy = '', sidePearls = '', keyCandy = '';
// Arch geometry is taken from the arch-ring pieces of each window (they are not concentric with the glass)
const ringPieces = GROUPS.archRing.map((i) => pieces[i]);
upper.forEach((p) => {
    const { x, y, w, h, cx: wcx } = p.bb;
    const mine = ringPieces.filter((r) => Math.abs(r.bb.cx - wcx) < 125);
    const x0 = Math.min(...mine.map((r) => r.bb.x)), x1 = Math.max(...mine.map((r) => r.bb.x + r.bb.w));
    const top = Math.min(...mine.map((r) => r.bb.y));
    const Ro = (x1 - x0) / 2, cx = (x0 + x1) / 2, cy = top + Ro;
    const Rr = Ro - 10; // middle of the outer ring band
    const n = Math.round((Math.PI * Rr) / 20.5);
    for (let k = 0; k <= n; k++) {
        const th = Math.PI + (Math.PI * k) / n;
        archCandy += smartie(cx + Math.cos(th) * Rr, cy + Math.sin(th) * Rr, 6.2);
    }
    sidePearls += pearls(`M${f(x - 8)} ${f(cy + 6)}V${f(y + h - 6)}M${f(x + w + 6)} ${f(cy + 6)}V${f(y + h - 6)}`, 5, 12);
});
GROUPS.keystone.forEach((i) => { const b = pieces[i].bb; keyCandy += gumdrop(b.cx, b.y + b.h * .62, 10); });

const pierX = [82, 368, 637, 897, 1163, 1440];
let piers = '';
pierX.forEach((px) => { for (const yy of [348, 418, 488]) piers += gumdrop(px + (yy - 348) * .01, yy, 13.5); });

const midPearls = pearls(`M30 ${f(corniceMid(30))}L1488 ${f(corniceMid(1488))}`, 5, 13);
let hoodPearls = '';
GROUPS.hoodTop.forEach((i) => { const b = pieces[i].bb; if (b.w > 100) hoodPearls += pearls(`M${f(b.x + 10)} ${f(b.cy)}H${f(b.x + b.w - 10)}`, 4.5, 11); });
let pedDots = '';
[[104, 312], [386, 595], [663, 879], [934, 1138], [1204, 1410]].forEach(([a, b]) => { pedDots += pearls(`M${a + 14} 858.5H${b - 14}`, 5, 14, 'pearl pearl-c'); });

const medX = [86, 358, 629, 896, 1163, 1424];
const medallions = medX.map((x, i) => peppermint(x, 706, 46, i)).join('');

let windowsSvg = '';
upper.forEach((p, i) => { windowsSvg += windowSvg(p, `win-u${i + 1}`, true, i); });
lower.forEach((p, i) => { windowsSvg += windowSvg(p, `win-l${i + 1}`, false, i + 5); });

// outline = icing piping, split in sub-paths so it can be drawn on one by one
const icing = outlineD.split(/(?=M)/).filter((s) => s.trim()).map((d) => `<path class="ic" d="${d}"/>`).join('');

// frieze text plate
const plate = `M62 ${f(friezeTop(62) + 8)}L1476 ${f(friezeTop(1476) + 8)}L1476 ${f(friezeBot(1476) - 6)}L62 ${f(friezeBot(62) - 6)}Z`;
const midLine = (x) => lerp(friezeTop(x), friezeBot(x), .5);
const textAngle = Math.atan2(midLine(1476) - midLine(62), 1476 - 62) * 180 / Math.PI;

// ---------- original gingerbread man artwork -> symbol (greeters in the anniversary scene) ----------
let gmSymbol = '';
{
    let g = fs.readFileSync(img('gingerbread-man.svg'), 'utf8');
    g = g.replace(/<\?xml[^>]*\?>/, '').replace(/<!--[\s\S]*?-->/g, '').replace(/<metadata[\s\S]*?<\/metadata>/g, '').replace(/<sodipodi:namedview[\s\S]*?\/>/g, '');
    g = g.replace(/\s+(inkscape|sodipodi):[\w-]+="[^"]*"/g, '');
    const defs = (g.match(/<defs[\s\S]*?<\/defs>/) || [''])[0].replace(/^<defs[^>]*>|<\/defs>$/g, '');
    const body = (g.match(/<g\s[\s\S]*<\/g>/) || [''])[0];
    const inner = (defs + body).replace(/\bid="([^"]+)"/g, 'id="gm-$1"').replace(/url\(#([^)]+)\)/g, 'url(#gm-$1)').replace(/(xlink:)?href="#([^"]+)"/g, 'href="#gm-$2"');
    gmSymbol = `<symbol id="gm-asset" viewBox="0 0 764.94 993.26" overflow="visible">${inner}</symbol>`;
}

// ---------- assemble ----------
const style = `
#gb26{--k0:#ff3b3b;--k1:#ff8fc8;--k2:#3ddc5c;--k3:#ffd23a;--k4:#3aa0ff;--frost:#fffaf0;--ic:#fffaf0}
#gb26 .k0{fill:var(--k0)}#gb26 .k1{fill:var(--k1)}#gb26 .k2{fill:var(--k2)}#gb26 .k3{fill:var(--k3)}#gb26 .k4{fill:var(--k4)}
#gb26 .pc{stroke:#6b300f;stroke-width:1;stroke-linejoin:round}
#gb26 .frost{fill:var(--frost);stroke:#c9a98a;stroke-width:1.2;stroke-linejoin:round}
#gb26 .ic{fill:none;stroke:var(--ic);stroke-width:3.4;stroke-linejoin:round;stroke-linecap:round}
#gb26 .icsh{fill:none;stroke:#4b200a;stroke-opacity:.65;stroke-width:5.5;stroke-linejoin:round;stroke-linecap:round}
#gb26 .pearl{stroke:var(--frost)}
#gb26 .pearl-c{stroke:var(--k1)}
#gb26 .cd{transform-box:fill-box;transform-origin:center}
#gb26 .bulb{stroke:#fff;stroke-opacity:.6;stroke-width:1.2}
#gb26 .med-txt{font-family:'Archivo Black',sans-serif;fill:#d4202a;stroke:#fff;stroke-width:3;paint-order:stroke}
#gb26 .plate-txt{font-family:'Archivo Black',sans-serif;font-size:42px;letter-spacing:3px;text-anchor:middle;fill:#d4202a}
`;

const svg = `<svg id="gb26" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
<style>${style}</style>
<defs>
<linearGradient id="g-dough" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}"><stop offset="0" stop-color="#f0963f"/><stop offset=".55" stop-color="#dc7a2b"/><stop offset="1" stop-color="#c25f1d"/></linearGradient>
<linearGradient id="g-dough-light" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}"><stop offset="0" stop-color="#f8b566"/><stop offset=".6" stop-color="#eb9440"/><stop offset="1" stop-color="#d97a2b"/></linearGradient>
<radialGradient id="g-glow" cx=".5" cy=".62" r=".75"><stop offset="0" stop-color="#fff7c4"/><stop offset=".5" stop-color="#ffc656"/><stop offset="1" stop-color="#ff8a1f"/></radialGradient>
<pattern id="g-speck" width="70" height="70" patternUnits="userSpaceOnUse"><g fill="#6b300f" opacity=".32"><circle cx="8" cy="12" r="1.8"/><circle cx="31" cy="6" r="1.2"/><circle cx="52" cy="17" r="2"/><circle cx="20" cy="33" r="1.4"/><circle cx="44" cy="40" r="1.7"/><circle cx="64" cy="48" r="1.2"/><circle cx="10" cy="56" r="2"/><circle cx="35" cy="62" r="1.4"/><circle cx="57" cy="66" r="1.6"/></g><g fill="#ffd9a0" opacity=".3"><circle cx="24" cy="20" r="1.2"/><circle cx="60" cy="32" r="1.3"/><circle cx="40" cy="52" r="1.2"/><circle cx="6" cy="40" r="1.1"/></g></pattern>
<pattern id="g-cane" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="30" height="30" fill="#fffaf0"/><rect width="15" height="30" fill="#e8262b"/></pattern>
<pattern id="g-cane-v" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="14" height="14" fill="#fffaf0"/><rect width="7" height="14" fill="#e8262b"/></pattern>
<clipPath id="clip-greeters"><rect x="0" y="0" width="${W}" height="822"/></clipPath>
<clipPath id="clip-plate"><rect id="plate-wipe" x="${W / 2}" y="0" width="0" height="200"/></clipPath>
${gmSymbol}
</defs>
<g id="shapes">
<g id="wall">${wall}</g>
<g id="wall-speck" pointer-events="none">${speck}</g>
<g id="windows">${windowsSvg}</g>
<g id="icing-shadow" transform="translate(1.4 2.4)"><path class="icsh" d="${outlineD}"/></g>
<g id="icing">${icing}</g>
${frostSvg}
<g id="pearls">${midPearls}${sidePearls}${hoodPearls}${pedDots}</g>
<g id="candy">
<g id="candy-frieze">${friezeCandy}</g>
<g id="candy-arches">${archCandy}</g>
<g id="candy-keys">${keyCandy}</g>
<g id="candy-piers">${piers}</g>
</g>
<g id="medallions">${medallions}</g>
<g id="plate" opacity="0"><g clip-path="url(#clip-plate)">
<path d="${plate}" fill="#fffaf0" stroke="#6b300f" stroke-width="5" stroke-linejoin="round"/>
<path d="${plate}" fill="none" stroke="#d4202a" stroke-width="2.5" stroke-dasharray="2 9" stroke-linecap="round"/>
<g id="plate-deco"></g>
<text id="plate-text" class="plate-txt" x="${W / 2}" y="${f(midLine(W / 2) + 15)}" transform="rotate(${f(textAngle)} ${W / 2} ${f(midLine(W / 2))})"></text>
<rect id="plate-shine" x="-120" y="40" width="60" height="110" fill="#fff" opacity=".55" transform="skewX(-22)"/>
</g></g>
<g id="greeters" clip-path="url(#clip-greeters)"></g>
<g id="snow"></g>
<g id="actors"></g>
</g>
</svg>
`;

fs.writeFileSync(img('gingerbread26.svg'), svg);
console.log('gingerbread26.svg written:', (svg.length / 1024).toFixed(0), 'KB;', 'upper', upper.length, 'lower', lower.length, 'text angle', f(textAngle));
await import('./embed-svgs.mjs');
