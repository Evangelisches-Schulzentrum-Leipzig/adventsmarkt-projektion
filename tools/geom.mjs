// Small geometry helpers for tools/build-gingerbread26.mjs (absolute M/L/H/V/C/Z paths only).

/** Path data -> array of sub-polylines [[x, y], ...]. Cubic segments are sampled. */
export function polylines(d, steps = 10) {
    const subs = [];
    let cur = null, x = 0, y = 0, sx = 0, sy = 0;
    const push = (px, py) => { cur.push([px, py]); x = px; y = py; };
    for (const m of d.matchAll(/([MLHVCZ])([^MLHVCZ]*)/g)) {
        const c = m[1];
        const n = (m[2].match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || []).map(Number);
        if (c === 'M') { cur = []; subs.push(cur); push(n[0], n[1]); sx = x; sy = y; for (let i = 2; i < n.length; i += 2) push(n[i], n[i + 1]); }
        else if (c === 'L') for (let i = 0; i < n.length; i += 2) push(n[i], n[i + 1]);
        else if (c === 'H') for (const v of n) push(v, y);
        else if (c === 'V') for (const v of n) push(x, v);
        else if (c === 'C') {
            for (let i = 0; i < n.length; i += 6) {
                const [x0, y0] = [x, y], [x1, y1, x2, y2, x3, y3] = n.slice(i, i + 6);
                for (let s = 1; s <= steps; s++) {
                    const t = s / steps, u = 1 - t;
                    push(u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3);
                }
            }
        } else if (c === 'Z') { push(sx, sy); }
    }
    return subs;
}

/** Farthest hit distance of ray (ox,oy)+t*(dx,dy) with the given polylines (t > 0), or null. */
export function rayFar(polys, ox, oy, dx, dy) {
    let best = null;
    for (const pl of polys) {
        for (let i = 0; i + 1 < pl.length; i++) {
            const [ax, ay] = pl[i], [bx, by] = pl[i + 1];
            const ex = bx - ax, ey = by - ay;
            const den = dx * ey - dy * ex;
            if (Math.abs(den) < 1e-9) continue;
            const t = ((ax - ox) * ey - (ay - oy) * ex) / den;
            const s = ((ax - ox) * dy - (ay - oy) * dx) / den;
            if (t > 0 && s >= 0 && s <= 1 && (best === null || t > best)) best = t;
        }
    }
    return best;
}

/** Least squares line x = a + b*y (or y = a + b*x when swap) through points; returns f(v). */
export function fitLine(pts, swap = false) {
    const n = pts.length;
    let su = 0, sv = 0, suu = 0, suv = 0;
    for (const [px, py] of pts) { const u = swap ? px : py, v = swap ? py : px; su += u; sv += v; suu += u * u; suv += u * v; }
    const den = n * suu - su * su;
    const b = den ? (n * suv - su * sv) / den : 0;
    const a = (sv - b * su) / n;
    return (u) => a + b * u;
}
