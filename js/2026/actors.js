// Characters and props used by the easter eggs. All shapes are filter-free so they stay cheap to animate.
(function () {
    'use strict';
    const GB = window.GB;
    const el = GB.el;
    const DOUGH = '#e0661a', EDGE = '#803300', ICE = '#fffaf0';

    const stroke = (parent, d, color, w, extra = {}) => el('path', Object.assign({ d, stroke: color, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, extra), parent);

    // ---------- gingerbread man (head, torso, two arms, two legs) ----------
    // Local origin = bottom centre of the feet, about 262 units tall.
    GB.makeMan = (parent) => {
        const root = el('g', {}, parent);
        const body = el('g', {}, root);

        const mkArm = (dir) => {
            const g = el('g', {}, body);
            stroke(g, `M0 0L${dir * 70} 22`, EDGE, 40);
            stroke(g, `M0 0L${dir * 70} 22`, DOUGH, 32);
            stroke(g, `M${dir * 58} 8L${dir * 66} 30`, ICE, 5);
            return g;
        };
        const mkLeg = (dir) => {
            const g = el('g', {}, body);
            stroke(g, `M0 0L${dir * 8} 84`, EDGE, 42);
            stroke(g, `M0 0L${dir * 8} 84`, DOUGH, 34);
            for (const y of [58, 70, 82]) stroke(g, `M${dir * 8 - 9} ${y - 8}L${dir * 8 + 9} ${y - 5}`, ICE, 5);
            return g;
        };
        const armL = mkArm(-1), armR = mkArm(1), legL = mkLeg(-1), legR = mkLeg(1);

        el('rect', { x: -53, y: -195, width: 106, height: 112, rx: 32, fill: EDGE }, body);
        el('rect', { x: -48, y: -190, width: 96, height: 102, rx: 28, fill: DOUGH }, body);
        for (const y of [-160, -130]) {
            el('circle', { cx: 0, cy: y, r: 10, fill: '#3b4dff', stroke: EDGE, 'stroke-width': 2.5 }, body);
            el('circle', { cx: -3, cy: y - 3, r: 3, fill: '#fff', opacity: .7 }, body);
        }
        stroke(body, 'M-34 -104q8.5 -9 17 0t17 0t17 0t17 0', ICE, 5.5);

        const head = el('g', {}, body);
        el('circle', { cx: 0, cy: -34, r: 45, fill: EDGE }, head);
        el('circle', { cx: 0, cy: -34, r: 41, fill: DOUGH }, head);
        for (const x of [-15, 15]) {
            el('circle', { cx: x, cy: -38, r: 7, fill: EDGE }, head);
            el('circle', { cx: x, cy: -38, r: 4.5, fill: '#fff' }, head);
        }
        stroke(head, 'M-26 -52Q-16 -62 -6 -53', ICE, 3.5);
        stroke(head, 'M6 -53Q16 -62 26 -52', ICE, 3.5);
        const mouth = el('path', { d: 'M-23 -22Q0 -8 23 -22Q15 -2 0 -2Q-15 -2 -23 -22Z', fill: '#d40000', stroke: EDGE, 'stroke-width': 3, 'stroke-linejoin': 'round' }, head);

        const man = {
            root, body, armL, armR, legL, legR, head, mouth,
            pose(p = {}) {
                const { lL = 0, lR = 0, aL = 0, aR = 0, h = 0, bx = 0, by = 0, br = 0 } = p;
                legL.setAttribute('transform', `translate(-16 -100) rotate(${lL})`);
                legR.setAttribute('transform', `translate(16 -100) rotate(${lR})`);
                armL.setAttribute('transform', `translate(-42 -166) rotate(${aL})`);
                armR.setAttribute('transform', `translate(42 -166) rotate(${aR})`);
                head.setAttribute('transform', `translate(0 -190) rotate(${h})`);
                body.setAttribute('transform', `translate(${bx} ${by}) translate(0 -100) rotate(${br}) translate(0 100)`);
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
        // reindeer (two), facing right
        const deer = [];
        const mkDeer = (x, rudolph) => {
            const g = el('g', { transform: `translate(${x} 0)` }, root);
            const legs = [];
            for (const [lx, ph] of [[-20, 0], [-10, 1], [16, 1], [26, 0]]) {
                const lg = el('g', { transform: `translate(${lx} 8)` }, g);
                stroke(lg, 'M0 0L2 30', '#6e3c18', 7);
                legs.push({ lg, lx, ph });
            }
            el('ellipse', { cx: 0, cy: 0, rx: 34, ry: 16, fill: '#b27a43' }, g);
            el('path', { d: 'M22 -6Q34 -22 40 -34', stroke: '#b27a43', 'stroke-width': 15, 'stroke-linecap': 'round', fill: 'none' }, g);
            el('ellipse', { cx: 46, cy: -34, rx: 15, ry: 10, fill: '#b27a43', transform: 'rotate(18 46 -34)' }, g);
            el('circle', { cx: 44, cy: -39, r: 2.6, fill: '#2a1206' }, g);
            el('ellipse', { cx: 36, cy: -44, rx: 5, ry: 8, fill: '#8a5a2e', transform: 'rotate(-30 36 -44)' }, g);
            stroke(g, 'M40 -46L34 -66M36 -58L26 -62M38 -54L48 -66M44 -58L52 -62', '#f0d28a', 3.2);
            el('circle', { cx: 60, cy: -32, r: rudolph ? 6.5 : 4, fill: rudolph ? '#ff2a2a' : '#2a1206' }, g);
            let glow = null;
            if (rudolph) glow = el('circle', { cx: 60, cy: -32, r: 13, fill: '#ff2a2a', opacity: .35 }, g);
            stroke(g, 'M-34 -4Q-46 -6 -44 6', '#b27a43', 6);
            deer.push({ g, legs, glow });
            return g;
        };
        mkDeer(300, true);
        mkDeer(200, false);
        stroke(root, 'M70 -6L170 -2M230 -2L266 -2', '#ffcf3a', 3);
        // sleigh
        stroke(root, 'M-70 44Q-84 56 -66 56H66Q86 56 84 38Q82 28 72 32', '#ffcf3a', 6);
        stroke(root, 'M-40 36V54M44 36V54', '#ffcf3a', 4);
        el('path', { d: 'M-68 -8H72Q78 24 52 38H-44Q-64 32 -68 -8Z', fill: '#e8262b', stroke: '#7a1010', 'stroke-width': 3, 'stroke-linejoin': 'round' }, root);
        stroke(root, 'M-68 -8H72', '#ffcf3a', 5);
        stroke(root, 'M-68 -8Q-86 -28 -66 -40', '#e8262b', 8);
        // sack with gifts
        el('path', { d: 'M-62 -6Q-80 -44 -44 -50Q-14 -48 -22 -6Z', fill: '#a0642d', stroke: '#5a2a10', 'stroke-width': 3 }, root);
        el('rect', { x: -52, y: -58, width: 18, height: 16, fill: '#3aa0ff', stroke: '#fff', 'stroke-width': 2 }, root);
        el('rect', { x: -30, y: -54, width: 14, height: 14, fill: '#3ddc5c', stroke: '#fff', 'stroke-width': 2 }, root);
        // Santa
        el('path', { d: 'M-6 -4Q-12 -40 10 -44Q34 -40 28 -4Z', fill: '#e8262b', stroke: '#7a1010', 'stroke-width': 3 }, root);
        stroke(root, 'M-6 -16H28', '#222', 4);
        el('circle', { cx: 11, cy: -58, r: 14, fill: '#ffc9a0', stroke: '#a0522d', 'stroke-width': 2 }, root);
        el('path', { d: 'M-2 -54Q11 -22 26 -54Q11 -42 -2 -54Z', fill: '#fff', stroke: '#ddd', 'stroke-width': 1.5 }, root);
        el('path', { d: 'M-3 -64Q-6 -96 24 -88Q38 -86 26 -64Z', fill: '#e8262b', stroke: '#7a1010', 'stroke-width': 3 }, root);
        el('rect', { x: -4, y: -68, width: 32, height: 9, rx: 4, fill: '#fff', stroke: '#ddd' }, root);
        el('circle', { cx: 30, cy: -88, r: 6, fill: '#fff', stroke: '#ddd' }, root);
        el('circle', { cx: 17, cy: -60, r: 2, fill: '#222' }, root);
        stroke(root, 'M22 -30L100 -10', '#e8262b', 8);
        return { root, deer, width: 400 };
    };

    // ---------- witch (Hänsel & Gretel) ----------
    GB.makeWitch = (parent) => {
        const g = el('g', {}, parent);
        el('path', { d: 'M-46 0Q-44 -34 0 -38Q44 -34 46 0Z', fill: '#17001f' }, g);
        const head = el('g', {}, g);
        for (const s of [-1, 1]) stroke(head, `M${s * 30} -66Q${s * 52} -40 ${s * 38} -8`, '#ff8a1f', 7);
        el('circle', { cx: 0, cy: -62, r: 33, fill: '#8fd14f', stroke: '#4a8a1c', 'stroke-width': 3 }, head);
        el('path', { d: 'M-2 -62Q22 -58 14 -38Q8 -50 -4 -48Z', fill: '#7cc03d', stroke: '#4a8a1c', 'stroke-width': 3, 'stroke-linejoin': 'round' }, head);
        for (const x of [-14, 12]) { el('circle', { cx: x, cy: -72, r: 7, fill: '#fff' }, head); el('circle', { cx: x + 1, cy: -71, r: 3.2, fill: '#c0001a' }, head); }
        stroke(head, 'M-24 -86L-6 -80M26 -86L8 -80', '#17001f', 4);
        el('path', { d: 'M-18 -44Q0 -26 20 -44Q0 -36 -18 -44Z', fill: '#17001f' }, head);
        el('circle', { cx: 20, cy: -52, r: 3, fill: '#4a8a1c' }, head);
        el('path', { d: 'M-52 -88Q0 -108 52 -88Q48 -80 0 -84Q-48 -80 -52 -88Z', fill: '#17001f' }, head);
        el('path', { d: 'M-30 -90Q-10 -150 12 -176Q18 -150 28 -90Z', fill: '#17001f' }, head);
        el('rect', { x: -30, y: -102, width: 58, height: 9, fill: '#a63cff' }, head);
        el('path', { d: 'M12 -176Q36 -186 40 -168', stroke: '#17001f', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round' }, head);
        return { root: g, head };
    };

    // ---------- Santa's legs sticking out of a window ----------
    GB.makeLegs = (parent) => {
        const g = el('g', {}, parent);
        const legs = [-1, 1].map((d) => {
            const lg = el('g', { transform: `translate(${d * 20} 0)` }, g);
            el('rect', { x: -14, y: -96, width: 28, height: 100, fill: '#e8262b', stroke: '#7a1010', 'stroke-width': 2.5 }, lg);
            el('rect', { x: -18, y: -106, width: 36, height: 14, rx: 6, fill: '#fff', stroke: '#ddd', 'stroke-width': 1.5 }, lg);
            el('rect', { x: -14, y: -136, width: 28, height: 30, rx: 4, fill: '#1a1a1a' }, lg);
            el('rect', { x: d > 0 ? 6 : -30, y: -136, width: 24, height: 16, rx: 8, fill: '#1a1a1a' }, lg);
            return lg;
        });
        return { root: g, legs };
    };

    // ---------- snowman ----------
    GB.makeSnowman = (parent) => {
        const g = el('g', {}, parent);
        const arms = [-1, 1].map((d) => {
            const a = el('g', { transform: `translate(${d * 22} -84)` }, g);
            stroke(a, `M0 0L${d * 40} -14M${d * 30} -10L${d * 38} -26`, '#7a4a1e', 4);
            return a;
        });
        for (const [cy, r] of [[-34, 34], [-82, 26], [-118, 19]]) el('circle', { cx: 0, cy, r, fill: '#fff', stroke: '#9fb6d3', 'stroke-width': 2.5 }, g);
        for (const y of [-92, -78, -64]) el('circle', { cx: 0, cy: y, r: 3, fill: '#222' }, g);
        const head = el('g', {}, g);
        for (const x of [-7, 7]) el('circle', { cx: x, cy: -122, r: 2.8, fill: '#222' }, head);
        el('path', { d: 'M0 -118L22 -113L0 -109Z', fill: '#ff8a1f' }, head);
        el('path', { d: 'M-20 -103Q0 -96 20 -103L18 -96Q0 -90 -18 -96Z', fill: '#e8262b' }, g);
        el('path', { d: 'M10 -100L20 -80L12 -78L6 -96Z', fill: '#e8262b' }, g);
        const hat = el('g', {}, head);
        el('rect', { x: -26, y: -141, width: 52, height: 8, rx: 3, fill: '#1a1a1a' }, hat);
        el('rect', { x: -15, y: -170, width: 30, height: 32, fill: '#1a1a1a' }, hat);
        el('rect', { x: -15, y: -148, width: 30, height: 8, fill: '#e8262b' }, hat);
        return { root: g, arms, head, hat };
    };

    // ---------- mouse ----------
    GB.makeMouse = (parent) => {
        const g = el('g', {}, parent);
        stroke(g, 'M-14 -9Q-30 -2 -38 -16Q-44 -22 -34 -26', '#ff9ab5', 2.6);
        const legs = [-6, 8].map((x) => { const l = el('g', { transform: `translate(${x} -4)` }, g); stroke(l, 'M0 0L0 5', '#6c7078', 3.5); return l; });
        el('ellipse', { cx: 0, cy: -10, rx: 17, ry: 9.5, fill: '#aab0b9' }, g);
        const head = el('g', {}, g);
        el('ellipse', { cx: 19, cy: -10, rx: 9, ry: 6.5, fill: '#aab0b9' }, head);
        el('circle', { cx: 15, cy: -17, r: 5.5, fill: '#ff9ab5', stroke: '#8a909a', 'stroke-width': 1.2 }, head);
        el('circle', { cx: 28, cy: -10, r: 2, fill: '#ff4f7a' }, head);
        el('circle', { cx: 22, cy: -13, r: 1.5, fill: '#222' }, head);
        return { root: g, head, legs };
    };

    // ---------- little props ----------
    GB.candyCane = (parent, color = '#e8262b') => {
        const g = el('g', {}, parent);
        const d = 'M0 34V4Q0 -10 12 -10Q24 -10 24 2';
        stroke(g, d, '#fffaf0', 8);
        stroke(g, d, color, 8, { 'stroke-dasharray': '5 6' });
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
