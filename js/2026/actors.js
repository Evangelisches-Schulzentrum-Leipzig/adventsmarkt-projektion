// Characters and props used by the easter eggs. All shapes are filter-free so they stay cheap to animate.
(function () {
    'use strict';
    const GB = window.GB;
    const el = GB.el;
    const ICE = '#fffaf0', EDGE = '#803300';

    /** Clone template `id` from the elements sheet into `parent` (its sheet position is dropped). */
    GB.tpl = (id, parent) => {
        if (!GB.defsCopied) {
            // patterns/gradients of the elements sheet must live in the house document to be referenced
            const defs = GB.root.querySelector('defs');
            GB.elementsDoc.querySelectorAll('#el-defs > *').forEach((n) => defs.appendChild(document.importNode(n, true)));
            GB.defsCopied = true;
        }
        const src = GB.elementsDoc.querySelector(`#${id}`);
        if (!src) throw new Error(`elements26.svg has no #${id}`);
        const node = document.importNode(src, true);
        node.removeAttribute('transform');
        node.removeAttribute('id');
        node.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
        parent.appendChild(node);
        return node;
    };
    const part = (root, name) => root.querySelector(`[data-part="${name}"]`);
    const parts = (root, name) => [...root.querySelectorAll(`[data-part="${name}"]`)];
    const pivot = (p) => (p.getAttribute('data-pivot') || '0 0');
    const rot = (p, a) => p.setAttribute('transform', `rotate(${a} ${pivot(p)})`);
    GB.rotPart = rot;

    // ---------- gingerbread man ----------
    // Origin = bottom centre of the feet, about 270 units tall.
    GB.makeMan = (parent) => {
        const root = el('g', {}, parent);
        const art = GB.tpl('el-man', root);
        const P = { body: part(art, 'body'), armL: part(art, 'armL'), armR: part(art, 'armR'), legL: part(art, 'legL'), legR: part(art, 'legR'), head: part(art, 'head'), mouth: part(art, 'mouth') };
        const man = {
            root, mouth: P.mouth,
            pose(p = {}) {
                const { lL = 0, lR = 0, aL = 0, aR = 0, h = 0, bx = 0, by = 0, br = 0 } = p;
                rot(P.legL, lL); rot(P.legR, lR); rot(P.armL, aL); rot(P.armR, aR); rot(P.head, h);
                P.body.setAttribute('transform', `translate(${bx} ${by}) rotate(${br} 0 -100)`);
            },
            place(x, y, s = 1, flip = false) { GB.tf(root, x, y, 0, flip ? -s : s, s); return man; }
        };
        man.pose();
        return man;
    };

    // ---------- speech bubble ----------
    GB.bubble = (parent, lines, o = {}) => {
        const { x = 0, y = 0, size = 24, tail = 'down' } = o;
        const g = el('g', {}, parent);
        const txt = el('text', { 'font-family': 'Palanquin Dark, Palanquin, sans-serif', 'font-size': size, 'text-anchor': 'middle', fill: '#5a2a10' }, g);
        lines.forEach((l, i) => el('tspan', { x: 0, dy: i ? size * 1.15 : 0, text: l }, txt));
        const bb = txt.getBBox();
        const padX = 18, padY = 12;
        const rw = bb.width + padX * 2, rh = bb.height + padY * 2;
        const rx = -rw / 2, ry = bb.y - padY;
        const bg = el('g', {}, g);
        el('rect', { x: rx, y: ry, width: rw, height: rh, rx: 18, fill: ICE, stroke: EDGE, 'stroke-width': 3.5 }, bg);
        const ty = tail === 'down' ? ry + rh : ry;
        const dir = tail === 'down' ? 1 : -1;
        el('path', { d: `M-16 ${ty - dir * 2}L-26 ${ty + dir * 20}L6 ${ty - dir * 2}`, fill: ICE, stroke: EDGE, 'stroke-width': 3.5, 'stroke-linejoin': 'round' }, bg);
        el('path', { d: `M-14 ${ty - dir * 1}H4`, stroke: ICE, 'stroke-width': 5 }, bg);
        g.insertBefore(bg, txt);
        GB.tf(g, x, y);
        g.bw = rw;
        return g;
    };

    // ---------- Santa's sleigh + Rudolph ----------
    GB.makeSleigh = (parent) => {
        const root = el('g', {}, parent);
        const art = GB.tpl('el-sleigh', root);
        const deer = parts(art, 'deer').map((d) => ({
            g: d,
            legs: parts(d, 'leg').map((lg) => { const [lx, ly] = pivot(lg).split(' '); return { lg, lx, ly, ph: +lg.getAttribute('data-ph') || 0 }; }),
            glow: part(d, 'glow')
        }));
        return { root, deer, width: 400 };
    };

    // ---------- Santa's legs sticking out of a window ----------
    GB.makeLegs = (parent) => {
        const root = el('g', {}, parent);
        const art = GB.tpl('el-legs', root);
        return { root, legs: [part(art, 'legL'), part(art, 'legR')] };
    };

    // ---------- snowman ----------
    GB.makeSnowman = (parent) => {
        const root = el('g', {}, parent);
        const art = GB.tpl('el-snowman', root);
        return { root, arms: [part(art, 'armL'), part(art, 'armR')], head: part(art, 'head'), hat: part(art, 'hat') };
    };

    // ---------- mouse ----------
    GB.makeMouse = (parent) => {
        const root = el('g', {}, parent);
        const art = GB.tpl('el-mouse', root);
        return { root, head: part(art, 'head'), legs: parts(art, 'leg') };
    };

    // ---------- little props ----------
    GB.candyCane = (parent, color = '#e8262b') => {
        const g = GB.tpl('el-cane', parent);
        g.setAttribute('style', `color:${color}`);
        return g;
    };
    GB.sprinkle = (parent, color) => el('rect', { x: -2.5, y: -7, width: 5, height: 14, rx: 2.5, fill: color }, parent);
    GB.cookieStar = (parent, r, fill) => el('path', { d: starPath(r, r * .45, 5), fill, stroke: '#fffaf0', 'stroke-width': 2, 'stroke-linejoin': 'round' }, parent);
    function starPath(R, r, n) {
        const pts = [];
        for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n; const rad = i % 2 ? r : R; pts.push(`${(Math.cos(a) * rad).toFixed(1)} ${(Math.sin(a) * rad).toFixed(1)}`); }
        return 'M' + pts.join('L') + 'Z';
    }
    GB.starPath = starPath;
})();
