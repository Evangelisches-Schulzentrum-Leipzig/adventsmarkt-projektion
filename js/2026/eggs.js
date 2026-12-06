// Easter eggs. Each one is `async (ctx) => {}`; ctx collects created elements and is cleaned up afterwards.
(function () {
    'use strict';
    const GB = window.GB;
    const el = GB.el, E = GB.ease, rand = GB.rand;
    const W = 1538, H = 867;
    const corniceTop = (x) => 535 + (x - 126) / (1493 - 126) * 6.4;
    const eggs = GB.eggs = {};

    const put = (ctx, parent, node) => { parent.appendChild(node); ctx.els.push(node); return node; };
    const paletteColor = () => GB.pick(GB.palette.k);

    // ---------- 1. a gingerbread man peeks out of a window and waves (one at a time, in 2-3 windows) ----------
    eggs.peekaboo = async (ctx) => {
        const wins = GB.shuffle(GB.windows).slice(0, GB.irand(2, 3));
        for (const w of wins) {
            const g = put(ctx, w.slot, el('g'));
            const man = GB.makeMan(g);
            const s = Math.min(w.w * .92 / 250, w.upper ? .8 : .5);
            const rest = 105 * s, hidden = 280 * s;
            const waveArm = Math.random() < .5 ? 'aR' : 'aL';
            const sign = waveArm === 'aR' ? -1 : 1;
            await ctx.tween(750, (e) => man.place(0, GB.lerp(hidden, rest, e), s), { ease: E.back });
            await ctx.tween(2600, (e, p) => {
                const wv = Math.sin(p * Math.PI * 2 * 5);
                man.pose({ [waveArm]: sign * (112 + 20 * wv), h: 7 * Math.sin(p * Math.PI * 2 * 2.5), by: -3 * Math.abs(wv) });
                man.place(0, rest, s);
            }, { ease: E.linear });
            man.pose();
            await ctx.sleep(300);
            await ctx.tween(520, (e) => man.place(0, GB.lerp(rest, hidden, e), s), { ease: E.in });
            g.remove();
            await ctx.sleep(500);
        }
    };

    // ---------- 2. gingerbread man runs along the cornice ----------
    eggs.runner = async (ctx) => {
        const toRight = Math.random() < .5, s = .31, dur = 7200;
        const g = ctx.g();
        const man = GB.makeMan(g);
        const x0 = toRight ? -70 : W + 70, x1 = toRight ? W + 70 : -70;
        let ph = 0, last = 0;
        await ctx.tween(dur, (e, p) => {
            const x = GB.lerp(x0, x1, p), now = p * dur;
            ph += (now - last) * .017; last = now;
            const sw = Math.sin(ph);
            man.pose({ lL: 42 * sw, lR: -42 * sw, aL: 50 * sw + 20, aR: -50 * sw - 20, by: -7 * Math.abs(sw), br: toRight ? 7 : -7 });
            man.place(x, corniceTop(Math.max(130, Math.min(1490, x))) + 6, s, !toRight);
        }, { ease: E.linear });
    };

    // ---------- 3. a bite is taken out of the edge of the house ----------
    // Scalloped notch (overlapping circles) on the real facade edge, light "broken dough" rim, falling crumbs.
    const leftEdgeX = (y) => (y < 545 ? 46 - (y - 197) * .077 : 18 - (y - 556) * .035);
    const rightEdgeX = (y) => (y < 545 ? 1494 + (y - 169) * .016 : 1497 + (y - 566) * .012);
    const biteSpots = () => {
        const ys = [rand(230, 470), rand(610, 770)], sy = GB.pick(ys);
        const tx = rand(260, 1280);
        return GB.pick([
            { x: rightEdgeX(sy) + 1, y: sy, nx: 1, ny: 0 },
            { x: leftEdgeX(sy) - 1, y: sy, nx: -1, ny: 0 },
            { x: tx, y: 7.5 + (tx - 3) * .01174, nx: -.012, ny: -1 }
        ]);
    };
    eggs.bite = async (ctx) => {
        const sp = biteSpots();
        const tx = -sp.ny, ty = sp.nx;                 // tangent along the edge
        const g = ctx.g(), rimG = el('g', {}, g), holeG = el('g', {}, g);
        const n = GB.irand(4, 5), r0 = rand(24, 32);
        const holes = [];
        for (let i = 0; i < n; i++) {
            const r = r0 * rand(.85, 1.1);
            const o = (i - (n - 1) / 2) * r0 * 1.15;
            const cx = sp.x + tx * o - sp.nx * r * .18, cy = sp.y + ty * o - sp.ny * r * .18;
            const rim = el('circle', { cx, cy, r: r + 4.5, fill: '#ffd9a0', opacity: 0 }, rimG);
            const hole = el('circle', { cx, cy, r, fill: '#000', opacity: 0 }, holeG);
            holes.push({ rim, hole, cx, cy });
        }
        const crumbs = [];
        const fall = (c, now) => {
            const t = now - c.born;
            c.el.setAttribute('cx', c.x + c.vx * t); c.el.setAttribute('cy', c.y + c.vy * t + .00026 * t * t);
            c.el.setAttribute('opacity', GB.clamp(1 - t / 1500));
        };
        for (const h of holes) {
            await ctx.sleep(170);
            h.rim.setAttribute('opacity', 1); h.hole.setAttribute('opacity', 1);
            for (let i = 0; i < 7; i++) crumbs.push({ el: el('circle', { r: rand(1.6, 4.2), fill: GB.pick(['#c46a24', '#7a3512', '#f0b060', '#fffaf0']) }, ctx.g()), x: h.cx, y: h.cy, vx: rand(-.05, .05) + sp.nx * rand(0, .05), vy: rand(-.1, .03), born: performance.now() });
        }
        await ctx.tween(4600, () => { const now = performance.now(); crumbs.forEach((c) => fall(c, now)); }, { ease: E.linear });
        await ctx.tween(900, (e) => g.setAttribute('opacity', 1 - e), { ease: E.linear });
    };

    // ---------- 4. Santa's sleigh with Rudolph ----------
    eggs.sleigh = async (ctx) => {
        const toRight = Math.random() < .5, s = .85, dur = 9500;
        const g = ctx.g(), tail = ctx.g();
        const sl = GB.makeSleigh(g);
        const x0 = toRight ? -400 * s : W + 400 * s, x1 = toRight ? W + 140 : -140;
        const baseY = rand(90, 150);
        const sparks = [];
        let nextSpark = 0;
        await ctx.tween(dur, (e, p) => {
            const t = p * dur;
            const x = GB.lerp(x0, x1, p), y = baseY + 26 * Math.sin(t * .0016);
            const dir = toRight ? 1 : -1;
            GB.tf(g, x, y, -4 * dir * Math.cos(t * .0016), dir * s, s);
            sl.deer.forEach((d) => {
                d.legs.forEach((l) => l.lg.setAttribute('transform', `rotate(${34 * Math.sin(t * .014 + l.ph * Math.PI)} ${l.lx} ${l.ly})`));
                if (d.glow) d.glow.setAttribute('opacity', .3 + .25 * Math.sin(t * .012));
            });
            if (t > nextSpark) {
                nextSpark = t + 55;
                const sp = el('path', { d: GB.star4, fill: GB.pick(['#fff', '#ffe14a', '#ffb347', paletteColor()]) }, tail);
                sparks.push({ el: sp, x: x - dir * 80 * s + rand(-10, 10), y: y + rand(-10, 50) * s, born: t, sc: rand(.6, 1.6) });
            }
            for (let i = sparks.length - 1; i >= 0; i--) {
                const k = sparks[i], a = (t - k.born) / 1100;
                if (a >= 1) { k.el.remove(); sparks.splice(i, 1); continue; }
                GB.tf(k.el, k.x, k.y + a * 40, a * 120, k.sc * (1 - a * .5));
                k.el.setAttribute('opacity', 1 - a);
            }
        }, { ease: E.linear });
    };

    // ---------- 5. window lights: morse "35", wave, blackout, rainbow ----------
    eggs.windowShow = async (ctx) => {
        const wins = GB.windows, up = wins.filter((w) => w.upper), lo = wins.filter((w) => !w.upper);
        const all = (v) => wins.forEach((w) => { w.level = v; });
        const variant = GB.pick(['morse', 'wave', 'blackout', 'rainbow']);
        if (variant === 'morse') {
            const code = '...-- .....'; // 3 5
            for (const group of [up, lo, wins]) {
                all(0); await ctx.sleep(500);
                for (const c of code) {
                    if (c === ' ') { await ctx.sleep(650); continue; }
                    group.forEach((w) => { w.level = 1; });
                    await ctx.sleep(c === '.' ? 220 : 650);
                    group.forEach((w) => { w.level = 0; });
                    await ctx.sleep(220);
                }
                await ctx.sleep(500);
            }
            all(1);
        } else if (variant === 'wave') {
            for (let pass = 0; pass < 3; pass++) {
                const seq = pass % 2 ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4];
                for (const k of seq) {
                    wins.forEach((w) => { w.level = .12; });
                    up[k].level = 1; lo[k].level = 1;
                    await ctx.sleep(190);
                }
            }
            all(1);
        } else if (variant === 'blackout') {
            all(0);
            await ctx.sleep(1500);
            for (const w of GB.shuffle(wins)) {
                for (let i = 0; i < 3; i++) { w.level = 1; await ctx.sleep(rand(40, 90)); w.level = 0; await ctx.sleep(rand(40, 120)); }
                w.level = 1;
                await ctx.sleep(rand(150, 380));
            }
        } else {
            const t0 = performance.now();
            wins.forEach((w) => { w.tintA = .85; });
            await ctx.tween(4500, (e, p) => {
                const t = performance.now() - t0;
                wins.forEach((w, i) => { w.tintColor = `hsl(${(i * 36 + t * .22) % 360} 100% 55%)`; });
            }, { ease: E.linear });
            wins.forEach((w) => { w.tintA = 0; });
            await ctx.sleep(400);
        }
        all(1);
    };

    // ---------- 6. candy rain ----------
    eggs.rain = async (ctx) => {
        const items = [], N = 58, dur = 8200;
        const root = ctx.g();
        for (let i = 0; i < N; i++) {
            const g = el('g', {}, root);
            const type = GB.pick(['cane', 'gum', 'gum', 'sprinkle', 'star', 'sprinkle']);
            const col = paletteColor();
            if (type === 'cane') GB.candyCane(g, col);
            else if (type === 'gum') { el('circle', { r: 9, fill: col, stroke: '#fff', 'stroke-opacity': .6, 'stroke-width': 2 }, g); el('ellipse', { cx: -3, cy: -3, rx: 3.5, ry: 2, fill: '#fff', opacity: .6 }, g); }
            else if (type === 'star') GB.cookieStar(g, 12, col);
            else GB.sprinkle(g, col);
            items.push({ g, x: rand(10, W - 10), delay: rand(0, 4200), vy: rand(.16, .34), rot: rand(0, 360), vr: rand(-.25, .25), sw: rand(8, 30), sf: rand(.001, .003), sc: rand(.9, 1.7) });
        }
        await ctx.tween(dur, (e, p) => {
            const t = p * dur;
            for (const it of items) {
                const lt = t - it.delay;
                if (lt < 0) { it.g.setAttribute('opacity', 0); continue; }
                const y = -50 + it.vy * lt;
                it.g.setAttribute('opacity', y > 790 ? GB.clamp(1 - (y - 790) / 30) : 1);
                GB.tf(it.g, it.x + Math.sin(lt * it.sf) * it.sw, y, it.rot + it.vr * lt, it.sc);
            }
        }, { ease: E.linear });
    };

    // ---------- 7. Santa stuck in a window ----------
    eggs.santaLegs = async (ctx) => {
        const w = GB.pick(GB.windows.filter((x) => !x.upper));
        const g = put(ctx, w.slot, el('g'));
        const lg = GB.makeLegs(g);
        const s = Math.min(w.w / 110, 1);
        await ctx.tween(650, (e) => GB.tf(g, 0, GB.lerp(170 * s, 6, e), 0, s), { ease: E.elastic });
        await ctx.tween(4200, (e, p) => {
            const k = Math.sin(p * Math.PI * 2 * 6) * 16;
            GB.rotPart(lg.legs[0], k);
            GB.rotPart(lg.legs[1], -k);
        }, { ease: E.linear });
        await ctx.tween(500, (e) => GB.tf(g, 0, GB.lerp(6, 190 * s, e), 0, s), { ease: E.in });
        g.remove();
    };

    // ---------- 8. snowman builds himself on the plinth ----------
    eggs.snowman = async (ctx) => {
        const w = GB.pick(GB.windows.filter((x) => !x.upper));
        const g = ctx.g();
        const sm = GB.makeSnowman(g);
        const s = 1.25, x = w.cx, y = 824;
        await ctx.tween(900, (e) => GB.tf(g, x, y, 0, s * Math.max(e, 0), s * Math.max(e, 0)), { ease: E.bounce });
        await ctx.tween(4200, (e, p) => {
            const a = Math.sin(p * Math.PI * 2 * 4);
            GB.rotPart(sm.arms[1], -40 - 22 * a);
            const tip = p > .55 && p < .8 ? -18 * Math.sin((p - .55) / .25 * Math.PI) : 0;
            sm.hat.setAttribute('transform', `rotate(${tip} 0 -141) translate(0 ${tip ? -6 : 0})`);
        }, { ease: E.linear });
        await ctx.tween(700, (e) => GB.tf(g, x, y, 0, s * (1 + .2 * e), s * (1 - e)), { ease: E.in });
    };

    // ---------- 10. a mouse nibbles at the plinth ----------
    eggs.mouse = async (ctx) => {
        const g = ctx.g(), crumbG = ctx.g();
        const m = GB.makeMouse(g);
        const stopX = rand(300, 1250), s = 1.5, y = 822;
        const run = (a, b, dur, flip) => ctx.tween(dur, (e, p) => {
            const x = GB.lerp(a, b, e);
            m.legs.forEach((l, i) => GB.rotPart(l, 30 * Math.sin(p * dur * .03 + i * Math.PI)));
            GB.tf(g, x, y - Math.abs(Math.sin(p * dur * .03)) * 2, 0, flip ? -s : s, s);
        }, { ease: E.linear });
        await run(-60, stopX, 2400, false);
        const hole = ctx.g();
        const crumbs = [];
        await ctx.tween(2600, (e, p) => {
            m.head.setAttribute('transform', `rotate(${14 * Math.sin(p * Math.PI * 2 * 9)} 12 -10)`);
            const r = 8 * e;
            hole.innerHTML = `<circle cx="${stopX + 34}" cy="${y + 12}" r="${r + 3}" fill="#ffe0a8"/><circle cx="${stopX + 34}" cy="${y + 12}" r="${r}" fill="#000"/>`;
            if (Math.random() < .25) crumbs.push({ el: el('circle', { r: rand(1.5, 3), fill: '#c46a24' }, crumbG), x: stopX + 30, y: y + 4, born: performance.now(), vx: rand(.02, .08) });
            const now = performance.now();
            crumbs.forEach((c) => { const t = now - c.born; c.el.setAttribute('cx', c.x + c.vx * t); c.el.setAttribute('cy', c.y + .0003 * t * t); c.el.setAttribute('opacity', GB.clamp(1 - t / 700)); });
        }, { ease: E.linear });
        await run(stopX, W + 80, 1500, false);
    };

    // ---------- Konami code: disco mode ----------
    eggs.disco = async (ctx) => {
        const dancers = [150, 450, 770, 1090, 1390].map((x, i) => {
            const g = ctx.g();
            return { man: GB.makeMan(g), g, x, i };
        });
        const rainCtx = GB.ctx();
        const rainP = eggs.rain(rainCtx);
        GB.spin = 8;
        const dur = 13000;
        let hue = 0, lastSwap = 0;
        await ctx.tween(dur, (e, p) => {
            const t = p * dur;
            if (t - lastSwap > 130) {
                lastSwap = t; hue = (hue + 47) % 360;
                const col = [0, 1, 2, 3, 4].map((i) => `hsl(${(hue + i * 72) % 360} 100% 58%)`);
                GB.setPalette({ name: 'disco', k: col, frost: `hsl(${hue} 100% 92%)` });
            }
            GB.windows.forEach((w, i) => { w.tintColor = `hsl(${(hue + i * 36) % 360} 100% 55%)`; w.tintA = .75; });
            const rise = GB.clamp(t / 700), sink = GB.clamp((dur - t) / 700);
            dancers.forEach((d) => {
                const a = Math.sin(t * .012 + d.i), b = Math.sin(t * .006);
                d.man.pose({ aL: 70 + 40 * a, aR: -70 - 40 * a, lL: 18 * Math.abs(a), lR: -18 * Math.abs(a), by: -16 * Math.abs(Math.sin(t * .012 + d.i)), h: 8 * b });
                d.man.place(d.x, 822 + 280 * .38 * (1 - Math.min(rise, sink)), .38);
            });
        }, { ease: E.linear });
        GB.windows.forEach((w) => { w.tintA = 0; });
        GB.spin = 1;
        GB.setPalette(GB.pick(GB.palettes));
        await rainP;
        rainCtx.done();
    };

    GB.eggWeights = { peekaboo: 3, runner: 3, bite: 3, sleigh: 2, windowShow: 2, rain: 2, santaLegs: 2, snowman: 2, mouse: 2 };
    GB.eggKeys = { 1: 'peekaboo', 2: 'runner', 3: 'bite', 4: 'sleigh', 5: 'windowShow', 6: 'rain', 7: 'santaLegs', 8: 'snowman', 9: 'mouse', k: 'disco' };

    // A re-bake (GB.transition) ends any running egg so no character is left standing in a darkened window
    GB.every(() => { if (GB.transition && GB.running.size) GB.abortAll(); });

    GB.eggCount = 0;
    GB.runEgg = async (name) => {
        const fn = eggs[name];
        if (!fn) return;
        GB.eggBusy = true; GB.eggCount++;
        const ctx = GB.ctx();
        GB.lastEgg = name;
        try { await fn(ctx); } catch (err) { console.error('egg failed', name, err); }
        ctx.done();
        GB.eggBusy = --GB.eggCount > 0;
    };

    // ---------- hidden gingerbread man ("find me"): a different spot every cycle ----------
    GB.hiddenSpots = [
        [88, 270], [373, 268], [638, 274], [902, 277], [1163, 280], [1437, 281],
        [219, 573], [495, 575], [767, 575], [1036, 575], [1304, 578],
        [214, 829], [493, 828], [764, 828], [1037, 829], [1309, 830],
        [560, 537], [1010, 539]
    ];
    GB.hiddenMan = async () => {
        let prev = -1;
        const g = el('g', { opacity: 0 }, GB.layers.actors);
        const man = GB.makeMan(g);
        // sleeps in short steps and returns early when a re-bake (GB.transition) starts
        const wait = async (ms) => { const end = performance.now() + ms; while (performance.now() < end && !GB.transition) await GB.sleep(100); };
        while (true) {
            while (GB.transition) await GB.sleep(300);
            let i; do { i = Math.floor(Math.random() * GB.hiddenSpots.length); } while (i === prev); prev = i;
            const [x, y] = GB.hiddenSpots[i], s = .19, flip = Math.random() < .5;
            man.place(x, y, s, flip);
            const wave = (dur) => GB.tween(dur, (e, p) => man.pose({ aR: -115 + 25 * Math.sin(p * Math.PI * 2 * 4), h: 6 * Math.sin(p * Math.PI * 2 * 2) }), { ease: E.linear });
            await GB.tween(600, (e) => { g.setAttribute('opacity', e); man.place(x, y + (1 - e) * 20, s, flip); }, { ease: E.out });
            const end = performance.now() + GB.cfg.hiddenManEvery * 1000;
            while (performance.now() < end && !GB.transition) {
                await wait(rand(3500, 8000));
                if (GB.transition) break;
                await wave(1400);
                man.pose();
            }
            man.pose();
            await GB.tween(500, (e) => g.setAttribute('opacity', 1 - e), { ease: E.linear });
        }
    };
})();
