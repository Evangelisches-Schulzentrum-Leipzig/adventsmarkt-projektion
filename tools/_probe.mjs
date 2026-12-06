import fs from 'node:fs';
import { polylines, rayFar, fitLine } from './geom.mjs';
const src = fs.readFileSync(new URL('../assets/img/outline26.svg', import.meta.url), 'utf8');
const paths = [...src.matchAll(/<path\b([^>]*)\/>/g)].map((m) => (m[1].match(/ d="([^"]+)"/) || [])[1]);
const ring = [22, 23, 24, 25, 27, 28, 29, 30, 35, 36, 37, 38, 52, 54, 55, 61, 63, 64, 87];
const bbox = (pl) => { const a = pl.flat(); const xs = a.map((p) => p[0]), ys = a.map((p) => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
for (const wi of [89, 90, 92, 94, 96]) {
    const g = polylines(paths[wi]);
    const b = bbox(g), pts = g.flat();
    const cx = (b.x0 + b.x1) / 2;
    const bottom = b.y1;
    const left = pts.filter(([x, y]) => x < cx - 50 && y > 290 && y < bottom - 12);
    const right = pts.filter(([x, y]) => x > cx + 50 && y > 290 && y < bottom - 12);
    const bot = pts.filter(([x, y]) => y > bottom - 12);
    const xl = fitLine(left), xr = fitLine(right), yb = fitLine(bot, true);
    const cpts = pts.filter(([x, y]) => y < 262);
    const top = Math.min(...cpts.map((p) => p[1]));
    const ys = (xl(300) !== undefined) ? 267 : 0; // spring
    const TL = [xl(ys), ys], TR = [xr(ys), ys];
    const BLy = yb(xl(bottom)), BRy = yb(xr(bottom));
    console.log(wi, 'bbox', b, 'TL', TL.map((v) => v.toFixed(1)), 'TR', TR.map((v) => v.toFixed(1)), 'BL', [xl(BLy).toFixed(1), BLy.toFixed(1)], 'BR', [xr(BRy).toFixed(1), BRy.toFixed(1)], 'top', top);
    const O = [(TL[0] + TR[0]) / 2, ys - 4];
    const mine = ring.map((i) => polylines(paths[i])).filter((pl) => { const q = bbox(pl); return Math.abs((q.x0 + q.x1) / 2 - O[0]) < 125 && q.y0 < ys; });
    const out = [];
    for (let a = 12; a <= 168; a += 12) {
        const r = a * Math.PI / 180, dx = -Math.cos(r), dy = -Math.sin(r);
        out.push(`${a}:${rayFar(g, ...O, dx, dy)?.toFixed(0)}/${rayFar(mine.flat().length ? mine : [], ...O, dx, dy)?.toFixed(0)}`);
    }
    console.log('  ', out.join(' '));
}
