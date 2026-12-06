// Generates assets/img/gingerbread26.svg from the 2026 outline (assets/img/outline26.svg)
// and the hand-editable elements sheet. Run: node tools/build-gingerbread26.mjs
// NOTE: this overwrites assets/img/gingerbread26.svg. If you edited that file by hand, run tools/embed-svgs.mjs instead.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { polylines, rayFar } from './geom.mjs';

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

// ---------- frosting cap: irregular thickness, uneven blobs and drips of very different length ----------
function frost(x0, x1, topY, th, o = {}) {
    const { dripRate = 0.2, longRate = 0.22, maxLong = 58 } = o;
    const phase = rr(0, 6.28), phase2 = rr(0, 6.28);
    // thickness wanders slowly along the strip
    const thick = (x) => th * (1 + .28 * Math.sin(x * .011 + phase) + .18 * Math.sin(x * .029 + phase2));
    const yAt = (x) => topY(x) + thick(x);
    let d = `M${f(x0)} ${f(topY(x0))}L${f(x1)} ${f(topY(x1))}L${f(x1)} ${f(yAt(x1))}`;
    let x = x1, streak = 0;
    while (x > x0 + 3) {
        const y0 = yAt(x);
        // drips come in clusters
        const drip = rng() < dripRate * (streak > 0 ? 2.2 : 1);
        if (drip) {
            streak = 2;
            const w = rr(6, 11);
            const xl = Math.max(x0, x - w), xc = (x + xl) / 2 + rr(-1.2, 1.2);
            const long = rng() < longRate;
            const L = long ? rr(24, maxLong) : rr(8, 22);
            const rb = Math.min(w * .5 + rr(.8, 2.2), 7);
            const yl = yAt(xl), yb = Math.max(y0, yl) + L;
            // right flank down, rounded drop at the end, left flank up
            d += `C${f(x)} ${f(y0 + L * .55)} ${f(xc + rb)} ${f(yb - rb * 1.4)} ${f(xc + rb * .9)} ${f(yb - rb * .5)}`;
            d += `C${f(xc + rb * .8)} ${f(yb + rb * .5)} ${f(xc - rb * .8)} ${f(yb + rb * .5)} ${f(xc - rb * .9)} ${f(yb - rb * .5)}`;
            d += `C${f(xc - rb)} ${f(yb - rb * 1.4)} ${f(xl)} ${f(yl + L * .5)} ${f(xl)} ${f(yl)}`;
            x = xl;
        } else {
            streak = Math.max(0, streak - 1);
            const w = rr(9, 44);
            const xl = Math.max(x0, x - w), yl = yAt(xl);
            const dep = rr(2, 10) * (w > 28 ? 1.15 : 1);
            d += `C${f(x - w * .1)} ${f(y0 + dep * 1.4)} ${f(xl + w * rr(.05, .3))} ${f(yl + dep * rr(.8, 1.6))} ${f(xl)} ${f(yl)}`;
            x = xl;
        }
    }
    return d + 'Z';
}

// ---------- candy builders ----------
const ORDER = [0, 3, 2, 1, 4];
let candyCounter = 0;
const nextK = () => ORDER[candyCounter++ % ORDER.length];

const RIM = 'stroke="#4a2008" stroke-opacity=".3" stroke-width="1.6"';
function smartie(x, y, r, k = nextK()) {
    return `<g class="cd"><circle class="k${k}" cx="${f(x)}" cy="${f(y)}" r="${r}" ${RIM}/></g>`;
}
// Gumdrop: flat dome standing on its base; `rot` turns it (0 = dome points up, in degrees)
function gumdrop(x, y, r, rot = 0, k = nextK()) {
    const d = `M${f(-r)} ${f(r * .45)}A${r} ${f(r * 1.05)} 0 0 1 ${f(r)} ${f(r * .45)}Z`;
    let grains = '';
    for (let i = 0; i < 5; i++) grains += `<circle cx="${f(rr(-r * .6, r * .6))}" cy="${f(rr(-r * .65, r * .25))}" r="${f(rr(.9, 1.5))}" fill="#fff6e8" opacity=".6"/>`;
    return `<g class="cd"><g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><path class="k${k}" d="${d}" ${RIM}/>${grains}</g></g>`;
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
<circle r="${r + 3}" fill="#5a2a10" opacity=".55"/><circle r="${r}" fill="#fff3e4"/>
<g class="med-spin"><path d="${wedges.join('')}" class="k0"/></g>
<g class="med-face" opacity="0"><circle r="${r - 4}" fill="#fff3e4"/><text class="med-txt" text-anchor="middle" y="${f(r * .4)}" font-size="${f(r * 1.2)}"></text></g>
</g>`;
}
function star(cx, cy, R, r, n) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n; const rad = i % 2 ? r : R; pts.push(`${f(cx + Math.cos(a) * rad)} ${f(cy + Math.sin(a) * rad)}`); }
    return 'M' + pts.join('L') + 'Z';
}

// ---------- windows ----------
// Each window gets a local frame (u across, v down) measured on the outline, so everything inside it
// (lights, stars, tree, bars) sits and tilts exactly like the glass. Corners: top-left / top-right at the
// spring line of the arch (upper) or the top edge (lower), and bottom-left.
const slope = (blx, bly, brx, bry) => (bry - bly) / (brx - blx);
const FRAMES = {
    89: { TL: [149, 267], TRx: 321, BL: [147.5, 508], t: slope(147.5, 508, 312.5, 508.5) },
    90: { TL: [419.6, 272], TRx: 587, BL: [413.5, 507.5], t: slope(413.5, 507.5, 579.5, 507.5) },
    92: { TL: [683.7, 270], TRx: 852.7, BL: [681.5, 510.5], t: slope(681.5, 510.5, 849.5, 509.5) },
    94: { TL: [951.5, 268], TRx: 1115.5, BL: [949.5, 510.5], t: slope(949.5, 510.5, 1115.5, 510.5) },
    96: { TL: [1212.5, 278], TRx: 1381, BL: [1212.5, 513.5], t: slope(1212.5, 513.5, 1376.5, 515.5) },
    88: { TL: [168.5, 620.5], TRx: 279.5, BL: [162.5, 798.5], t: 0 },
    91: { TL: [441.5, 623.2], TRx: 550.5, BL: [436.5, 799.4], t: 0 },
    93: { TL: [707.5, 622.2], TRx: 817.5, BL: [706.5, 800.4], t: 0 },
    95: { TL: [974.5, 623.2], TRx: 1083.5, BL: [974.5, 799.4], t: 0 },
    97: { TL: [1240.5, 625.2], TRx: 1347.5, BL: [1240.5, 799.4], t: 0 }
};
function frameOf(idx) {
    const fr = FRAMES[idx];
    const [tlx, tly] = fr.TL, w0 = fr.TRx - tlx;
    const trx = fr.TRx, tr_y = tly + w0 * fr.t;
    const w = Math.hypot(trx - tlx, tr_y - tly), h = Math.hypot(fr.BL[0] - tlx, fr.BL[1] - tly);
    const m = [(trx - tlx) / w, (tr_y - tly) / w, (fr.BL[0] - tlx) / h, (fr.BL[1] - tly) / h, tlx, tly];
    return { w, h, matrix: `matrix(${m.map((v) => +v.toFixed(5)).join(' ')})`, tl: [tlx, tly], m };
}
// local (u,v) -> global point
const toGlobal = (fr, u, v) => [fr.m[0] * u + fr.m[2] * v + fr.m[4], fr.m[1] * u + fr.m[3] * v + fr.m[5]];

const windows = WINDOW_IDX.map((i) => pieces[i]);
const upper = windows.filter((p) => p.bb.h > 250).sort((a, b) => a.bb.x - b.bb.x);
const lower = windows.filter((p) => p.bb.h <= 250).sort((a, b) => a.bb.x - b.bb.x);

const bulbShape = (x, y, k) => `<g transform="translate(${f(x)} ${f(y)})"><rect x="-3" y="-2" width="6" height="6" rx="1.5" fill="#5a2a10"/><path class="k${k}" d="M0 3C-6 7 -9 14 -5 19Q0 23 5 19C9 14 6 7 0 3Z"/></g>`;

function windowSvg(p, id, isUpper, n) {
    const { cx } = p.bb;
    const fr = frameOf(p.i);
    const { w, h } = fr;
    let deco = '', ry = 0;
    if (isUpper) {
        ry = 58; // height of the arch above the spring line
        // string of lights hanging in a gentle curve across the window
        const gy = h * .30, sag = 26;
        deco += `<path d="M-6 ${f(gy)}Q${f(w / 2)} ${f(gy + sag * 2)} ${f(w + 6)} ${f(gy)}" fill="none" stroke="#5a2a10" stroke-width="2.6"/>`;
        const nb = 7;
        for (let k = 0; k < nb; k++) {
            const t = (k + .5) / nb, px = lerp(-6, w + 6, t);
            deco += bulbShape(px, (1 - t) * (1 - t) * gy + 2 * t * (1 - t) * (gy + sag * 2) + t * t * gy, ORDER[k % 5]);
        }
        for (const sx of [.26, .74]) deco += `<path class="k3s" d="${star(w * sx, h * .72, 17, 8, 5)}"/>`;
    } else {
        const tw = w * .78, th = h * .8, tb = h - 5, mx = w / 2;
        // three flat tiers like the tree in the inspiration, trunk and star
        const tier = (y0, y1, hw) => `M${f(mx - hw)} ${f(y1)}Q${f(mx - hw * .55)} ${f((y0 + y1) / 2)} ${f(mx)} ${f(y0)}Q${f(mx + hw * .55)} ${f((y0 + y1) / 2)} ${f(mx + hw)} ${f(y1)}Q${f(mx)} ${f(y1 + 6)} ${f(mx - hw)} ${f(y1)}Z`;
        deco += `<rect x="${f(mx - 6)}" y="${f(tb - 12)}" width="12" height="14" fill="#7a4a1e"/>`;
        deco += `<path class="tree" d="${tier(tb - th * .52, tb - 10, tw / 2)}${tier(tb - th * .8, tb - th * .4, tw * .38)}${tier(tb - th * 1.0, tb - th * .66, tw * .24)}"/>`;
        for (const [fx, fy] of [[-.28, .16], [.22, .2], [-.08, .34], [.28, .44], [-.18, .55], [.04, .7], [.08, .12]]) deco += `<circle class="k${nextK()}" cx="${f(mx + tw * fx)}" cy="${f(tb - th * fy)}" r="5.4"/>`;
        deco += `<path class="k3s" d="${star(mx, tb - th - 3, 13, 6, 5)}"/>`;
    }
    const top = isUpper ? -ry - 6 : -6, bot = h + 4;
    const cross = isUpper ? 0 : h * .42;
    const mull = `M${f(w / 2)} ${f(top)}V${f(bot)}M-4 ${f(cross)}H${f(w + 4)}`;
    return `<g id="${id}" class="win ${isUpper ? 'upper' : 'lower'}" data-n="${n}" data-cx="${f(cx)}" data-bottom="${f(toGlobal(fr, w / 2, h)[1])}" data-w="${f(w)}" data-h="${f(h)}" data-x="${f(p.bb.x)}" data-y="${f(p.bb.y)}">
<clipPath id="clip-${id}"><path d="${p.d}"/></clipPath>
<path class="off" d="${p.d}" fill="#000"/>
<g clip-path="url(#clip-${id})">
<g class="lit"><path class="glass" d="${p.d}"/><path class="tint" d="${p.d}" fill="#37e05a" opacity="0"/><g class="deco" transform="${fr.matrix}">${deco}</g></g>
<g class="slot" transform="translate(${f(toGlobal(fr, w / 2, h)[0])} ${f(toGlobal(fr, w / 2, h)[1])})"></g>
<g class="mull" transform="${fr.matrix}">
<path d="${mull}" fill="none" stroke="#4a2008" stroke-width="9" stroke-linecap="round" opacity=".4" transform="translate(1.5 2.2)"/>
<path d="${mull}" fill="none" stroke="var(--frost)" stroke-width="6.5" stroke-linecap="round"/>
</g>
</g></g>`;
}

// ---------- wall ----------
const FILL = {
    wallPanel: 'url(#g-tex)', spandrel: 'url(#g-tex-light)', archRing: 'url(#g-tex-light)',
    keystone: 'url(#g-tex-pale)', impost: 'url(#g-tex-dark)', cornice: 'url(#g-tex-dark)', slab: 'url(#g-cane)', frieze: 'url(#g-tex-light)',
    plinth: 'url(#g-tex-deep)', hoodTop: 'url(#g-tex-dark)', hoodLeg: 'url(#g-cane-v)', pediment: 'url(#g-tex-pale)'
};
let wall = '';
for (const p of pieces) {
    if (!cls[p.i]) continue;
    const g = cls[p.i];
    wall += `<path id="p${p.i}" class="pc ${g}" d="${p.d}" fill="${FILL[g]}"/>`;
}

// ---------- decorations ----------
// frosting strips run over the full length of the element they sit on
const frostDefs = [
    [8, 1532, slabTop, 6, { dripRate: 0, longRate: 0 }],
    [40, 1486, (x) => friezeTop(x) - 3, 8, { dripRate: .2, longRate: .22, maxLong: 62 }],
    [8, 1503, (x) => corniceTop(x) - 2, 9, { dripRate: .16, longRate: .2, maxLong: 46 }],
    [10, 1500, plinthTop, 8, { dripRate: .05, longRate: 0 }]
];
const frostSvg = `<g id="frost">${frostDefs.map(([a, b, top, th, o]) => {
    const d = frost(a, b, top, th, o);
    return `<g class="frost"><path class="fs" d="${d}" transform="translate(1.6 3)"/><path class="fb" d="${d}"/></g>`;
}).join('')}</g>`;

let friezeCandy = '';
for (let x = 66; x < 1470; x += 34) friezeCandy += smartie(x, lerp(friezeTop(x), friezeBot(x), .56), 12.5);

// Arch candy: ray-cast from inside each window against the glass edge and the outer ring pieces, so the
// row of gumdrops sits on the real ring and each one stands perpendicular to it.
const ringPolys = GROUPS.archRing.map((i) => ({ bb: pieces[i].bb, pl: polylines(pieces[i].d) }));
let archCandy = '', keyCandy = '';
upper.forEach((p) => {
    const fr = frameOf(p.i);
    const [sx, sy] = toGlobal(fr, fr.w / 2, 0);
    const O = [sx, sy - 6];
    const mine = ringPolys.filter((r) => Math.abs(r.bb.cx - sx) < 125 && r.bb.y < sy).flatMap((r) => r.pl);
    const pts = [];
    for (let a = 6; a <= 174; a += 2) {
        const r = a * Math.PI / 180, dx = -Math.cos(r), dy = -Math.sin(r);
        const out = rayFar(mine, ...O, dx, dy);
        pts.push({ a, dx, dy, out });
    }
    // fill the gap under the keystone from its neighbours
    for (let i = 0; i < pts.length; i++) {
        if (pts[i].out === null) {
            let l = i - 1, rgt = i + 1;
            while (l >= 0 && pts[l].out === null) l--;
            while (rgt < pts.length && pts[rgt].out === null) rgt++;
            pts[i].out = (pts[l].out + pts[rgt].out) / 2;
        }
    }
    const mid = pts.map((q) => [O[0] + q.dx * (q.out - 9.5), O[1] + q.dy * (q.out - 9.5), q.a]);
    // walk along the curve with a fixed pitch
    const pitch = 25;
    let acc = pitch * .5;
    for (let i = 1; i < mid.length - 1; i++) {
        const seg = Math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1]);
        acc += seg;
        if (acc >= pitch) {
            acc -= pitch;
            if (Math.abs(mid[i][2] - 90) < 9) continue; // keystone sits here
            const tx = mid[i + 1][0] - mid[i - 1][0], ty = mid[i + 1][1] - mid[i - 1][1];
            let nx = ty, ny = -tx;
            if ((mid[i][0] - O[0]) * nx + (mid[i][1] - O[1]) * ny < 0) { nx = -nx; ny = -ny; }
            const rot = Math.atan2(nx, -ny) * 180 / Math.PI;
            archCandy += gumdrop(mid[i][0], mid[i][1], 9, rot);
        }
    }
});
GROUPS.keystone.forEach((i) => { const b = pieces[i].bb; keyCandy += gumdrop(b.cx, b.y + b.h * .6, 11, .8); });

// Pier columns: between the glass edges of neighbouring windows, following their lean
const edgeL = (i) => { const fr = frameOf(i); return (y) => { const t = (y - fr.tl[1]) / fr.m[3]; return fr.m[4] + fr.m[2] * t; }; };
const edgeR = (i) => { const fr = frameOf(i); return (y) => { const t = (y - fr.tl[1]) / fr.m[3]; return fr.m[4] + fr.m[0] * fr.w + fr.m[2] * t; }; };
const UP = [89, 90, 92, 94, 96];
const wallL = (y) => 48 - (y - 197) * .083, wallR = (y) => 1494 + (y - 169) * .016;
const pierCenter = (k, y) => k === 0 ? (wallL(y) + edgeL(UP[0])(y)) / 2 : k === 5 ? (edgeR(UP[4])(y) + wallR(y)) / 2 : (edgeR(UP[k - 1])(y) + edgeL(UP[k])(y)) / 2;
let piers = '';
for (let k = 0; k < 6; k++) {
    const y0 = 330, y1 = 500, lean = Math.atan2(pierCenter(k, y1) - pierCenter(k, y0), y1 - y0) * 180 / Math.PI;
    for (const yy of [352, 422, 492]) piers += gumdrop(pierCenter(k, yy), yy, 15, lean);
}

const midPearls = pearls(`M30 ${f(corniceMid(30))}L1488 ${f(corniceMid(1488))}`, 5, 13);
// pearls along the top edge of each lower window hood
let hoodPearls = '';
GROUPS.hoodTop.forEach((i) => {
    const b = pieces[i].bb;
    if (b.w < 100) return;
    const pts = polylines(pieces[i].d).flat().filter(([, y]) => y < b.y + b.h * .4);
    const n = pts.length, mx = pts.reduce((s, q) => s + q[0], 0) / n, my = pts.reduce((s, q) => s + q[1], 0) / n;
    let sxx = 0, sxy = 0;
    for (const [px, py] of pts) { sxx += (px - mx) ** 2; sxy += (px - mx) * (py - my); }
    const sl = sxx ? sxy / sxx : 0, yAt = (x) => my + sl * (x - mx) + b.h * .3;
    hoodPearls += pearls(`M${f(b.x + 12)} ${f(yAt(b.x + 12))}L${f(b.x + b.w - 12)} ${f(yAt(b.x + b.w - 12))}`, 4.5, 11);
});
// pearls on the gable slopes of the plinth pediments (inside the frame)
const GABLES = [
    [[104.2, 864.5], [151.9, 849.1], [214.4, 829], [262.2, 846.2], [312.7, 864.5]],
    [[386.2, 864.5], [472.6, 834.6], [493.1, 827.6], [507.7, 832.7], [555.1, 849.8], [595.7, 864.5]],
    [[662.7, 864.5], [694.8, 853.1], [763.9, 828.5], [850.8, 858.9], [879, 864.5]],
    [[934.2, 864.5], [975, 850.6], [1037.6, 829], [1113.7, 855.6], [1138.3, 864.5]],
    [[1203.7, 864.5], [1232.3, 855.3], [1309.3, 830], [1387.4, 856.6], [1409.8, 864.5]]
];
let pedDots = '';
for (const g of GABLES) pedDots += pearls('M' + g.map(([x, y]) => `${f(x)} ${f(Math.min(y + 8, 859))}`).join('L'), 5, 13, 'pearl pearl-c');

const medX = [86, 358, 629, 896, 1163, 1424];
const medallions = medX.map((x, i) => peppermint(x, 706, 48, i)).join('');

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

// ---------- gingerbread texture (assets/img/gingerbread-texture.svg) -> reusable tile ----------
// Filters are copied with a prefix; the vignette is dropped so the tile repeats without visible seams.
let texDefs = '', texBody = '';
{
    const t = fs.readFileSync(img('gingerbread-texture.svg'), 'utf8');
    const defs = (t.match(/<defs>([\s\S]*?)<\/defs>/) || [, ''])[1].replace(/<radialGradient[\s\S]*?<\/radialGradient>/, '').replace(/<clipPath[\s\S]*?<\/clipPath>/, '');
    const body = (t.match(/<g clip-path[^>]*>([\s\S]*?)<\/g>\s*<\/svg>/) || [, ''])[1].replace(/<!--[\s\S]*?-->/g, '').replace(/<rect width="1024" height="1024" fill="url\(#vignette\)"\/>/, '');
    const pre = (s) => s.replace(/id="(\w+)"/g, 'id="tx-$1"').replace(/url\(#(\w+)\)/g, 'url(#tx-$1)');
    texDefs = pre(defs);
    texBody = pre(body);
}
// tone variants of the same tile: plain wall, lighter trim fields, darker mouldings, deep plinth, pale icing-like parts
const TEX = (id, over, a) => `<pattern id="${id}" width="1024" height="1024" patternUnits="userSpaceOnUse" patternTransform="scale(${TEX_SCALE})"><rect width="1024" height="1024" fill="url(#tx-tile)"/>${over ? `<rect width="1024" height="1024" fill="${over}" opacity="${a}"/>` : ''}</pattern>`;
const TEX_SCALE = .3;

// ---------- assemble ----------
const style = `
#gb26{--k0:#ff4a1c;--k1:#f59ad8;--k2:#a99bff;--k3:#fde5d0;--k4:#27b387;--frost:#fff3e4;--ic:#fff3e4;--win:#ffd460}
#gb26 .k0{fill:var(--k0)}#gb26 .k1{fill:var(--k1)}#gb26 .k2{fill:var(--k2)}#gb26 .k3{fill:var(--k3)}#gb26 .k4{fill:var(--k4)}
#gb26 .k3s{fill:var(--k0);stroke:#4a2008;stroke-opacity:.3;stroke-width:1.6;stroke-linejoin:round}
#gb26 .pc{stroke:#5a2605;stroke-opacity:.75;stroke-width:1;stroke-linejoin:round}
#gb26 .fb{fill:var(--frost);stroke:#b98d66;stroke-width:1.2;stroke-linejoin:round}
#gb26 .fs{fill:#3a1604;opacity:.4}
#gb26 .ic{fill:none;stroke:var(--ic);stroke-width:4.2;stroke-linejoin:round;stroke-linecap:round}
#gb26 .icsh{fill:none;stroke:#3a1604;stroke-opacity:.6;stroke-width:6.4;stroke-linejoin:round;stroke-linecap:round}
#gb26 .pearl{stroke:var(--frost)}
#gb26 .pearl-c{stroke:var(--k1)}
#gb26 .cd{transform-box:fill-box;transform-origin:center}
#gb26 .glass{fill:var(--win)}
#gb26 .tree{fill:#0f6b4d;stroke:#073d2c;stroke-width:1.6;stroke-linejoin:round}
#gb26 .med-txt{font-family:'Archivo Black',sans-serif;fill:var(--k0)}
#gb26 .plate-txt{font-family:'Archivo Black',sans-serif;font-size:42px;letter-spacing:3px;text-anchor:middle;fill:var(--k0)}
`;

const svg = `<svg id="gb26" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
<style>${style}</style>
<defs>
${texDefs}
<pattern id="tx-tile" width="1024" height="1024" patternUnits="userSpaceOnUse"><image href="assets/img/gingerbread-tile.png" width="1024" height="1024"/></pattern>
${TEX('g-tex', '#ffd9a0', .12)}
${TEX('g-tex-light', '#ffd9a0', .22)}
${TEX('g-tex-pale', '#fff0d8', .55)}
${TEX('g-tex-dark', '#4a2008', .3)}
${TEX('g-tex-deep', '#2e1204', .5)}
<pattern id="g-cane" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="34" height="34" fill="#fff3e4"/><rect width="17" height="34" style="fill:var(--k0)"/></pattern>
<pattern id="g-cane-v" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="16" height="16" fill="#fff3e4"/><rect width="8" height="16" style="fill:var(--k0)"/></pattern>
<clipPath id="clip-greeters"><rect x="0" y="0" width="${W}" height="822"/></clipPath>
<clipPath id="clip-plate"><rect id="plate-wipe" x="${W / 2}" y="0" width="0" height="200"/></clipPath>
${gmSymbol}
</defs>
<g id="shapes">
<g id="wall">${wall}</g>
<g id="windows">${windowsSvg}</g>
<g id="icing-shadow" transform="translate(1.4 2.4)"><path class="icsh" d="${outlineD}"/></g>
<g id="icing">${icing}</g>
${frostSvg}
<g id="pearls">${midPearls}${hoodPearls}${pedDots}</g>
<g id="candy">
<g id="candy-frieze">${friezeCandy}</g>
<g id="candy-arches">${archCandy}</g>
<g id="candy-keys">${keyCandy}</g>
<g id="candy-piers">${piers}</g>
</g>
<g id="medallions">${medallions}</g>
<g id="plate" opacity="0"><g clip-path="url(#clip-plate)">
<path d="${plate}" fill="#fff3e4" stroke="#5a2605" stroke-width="5" stroke-linejoin="round"/>
<path d="${plate}" fill="none" stroke="var(--k0)" stroke-width="2.5" stroke-dasharray="2 9" stroke-linecap="round"/>
<g id="plate-deco"></g>
<text id="plate-text" class="plate-txt" x="${W / 2}" y="${f(midLine(W / 2) + 15)}" transform="rotate(${f(textAngle)} ${W / 2} ${f(midLine(W / 2))})"></text>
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
