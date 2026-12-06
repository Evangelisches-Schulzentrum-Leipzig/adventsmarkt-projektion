import fs from 'node:fs';
import { polylines, rayFar } from './geom.mjs';
const src = fs.readFileSync(new URL('../assets/img/outline26.svg', import.meta.url), 'utf8');
const paths = [...src.matchAll(/<path\b([^>]*)\/>/g)].map((m) => (m[1].match(/ d="([^"]+)"/) || [])[1]);
const ring = [22, 23, 24, 25, 27, 28, 29, 30, 35, 36, 37, 38, 52, 54, 55, 61, 63, 64, 87];
const bbox = (pl) => { const a = pl.flat(); const xs = a.map((p) => p[0]), ys = a.map((p) => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
const F = { 89: [149, 321, 267], 90: [419.6, 587, 272], 92: [683.7, 852.7, 270], 94: [951.5, 1115.5, 268], 96: [1212.5, 1381, 278] };
for (const wi of [89, 90, 92, 94, 96]) {
    const g = polylines(paths[wi]);
    const [xl, xr, ys] = F[wi], O = [(xl + xr) / 2, ys - 6];
    const mine = ring.map((i) => polylines(paths[i])).filter((pl) => { const q = bbox(pl); return Math.abs((q.x0 + q.x1) / 2 - O[0]) < 125 && q.y0 < ys; });
    console.log(wi, 'ring pieces', mine.length, 'O', O);
    const out = [];
    for (let a = 10; a <= 170; a += 10) {
        const r = a * Math.PI / 180, dx = -Math.cos(r), dy = -Math.sin(r);
        out.push(`${a}:${rayFar(g, ...O, dx, dy)?.toFixed(0)}/${rayFar(mine.flat(), ...O, dx, dy)?.toFixed(0)}`);
    }
    console.log('  ', out.join(' '));
}
