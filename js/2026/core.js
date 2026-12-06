// Core helpers for the 2026 gingerbread projection: tiny tween engine, SVG helpers, shared state.
(function () {
    'use strict';
    const GB = window.GB = window.GB || {};
    const NS = 'http://www.w3.org/2000/svg';

    // ---------- editable configuration ----------
    GB.cfg = {
        texts: {
            weihnachten: 'FROHE WEIHNACHTEN',
            jubilaeum: '35 JAHRE JUBILÄUM'
        },
        // seconds
        sweetScene: [34, 44],
        textScene: 16,
        anniversaryScene: 20,
        eggGap: [11, 22],      // pause between two easter eggs
        hiddenManEvery: 70,    // the hidden gingerbread man changes his spot
        rebakeEveryLoops: 3,
        snowflakes: 70
    };

    // ---------- maths ----------
    GB.rand = (a, b) => a + Math.random() * (b - a);
    GB.irand = (a, b) => Math.floor(GB.rand(a, b + 1));
    GB.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    GB.clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    GB.lerp = (a, b, t) => a + (b - a) * t;
    GB.shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

    GB.ease = {
        linear: (t) => t,
        inOut: (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
        sine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
        out: (t) => 1 - Math.pow(1 - t, 3),
        in: (t) => t * t * t,
        back: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
        elastic: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI) / 3) + 1),
        bounce: (t) => {
            const n1 = 7.5625, d1 = 2.75;
            if (t < 1 / d1) return n1 * t * t;
            if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + .75;
            if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + .9375;
            return n1 * (t -= 2.625 / d1) * t + .984375;
        }
    };

    // ---------- ticker ----------
    const tasks = new Set();
    let last = performance.now();
    GB.fps = 60;
    function frame(now) {
        const dt = Math.min(now - last, 100);
        last = now;
        GB.fps += (1000 / Math.max(dt, 1) - GB.fps) * .05;
        for (const t of [...tasks]) {
            try { if (t(now, dt) === false) tasks.delete(t); }
            catch (e) { console.error(e); tasks.delete(t); }
        }
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    /** Run fn(now, dt) every frame until it returns false. Returns a stop function. */
    GB.every = (fn) => { tasks.add(fn); return () => tasks.delete(fn); };

    /** Tween over `dur` ms calling fn(easedProgress, rawProgress). ctx.aborted jumps to the end. */
    GB.tween = (dur, fn, o = {}) => new Promise((resolve) => {
        const { delay = 0, ease = GB.ease.inOut, ctx } = o;
        let start = null;
        tasks.add((now) => {
            if (start === null) start = now + delay;
            const el = now - start;
            if (el < 0 && !(ctx && ctx.aborted)) return true;
            const p = (ctx && ctx.aborted) || dur <= 0 ? 1 : GB.clamp(el / dur);
            fn(ease(p), p);
            if (p >= 1) { resolve(); return false; }
            return true;
        });
    });
    GB.sleep = (ms, ctx) => GB.tween(ms, () => {}, { ctx, ease: GB.ease.linear });

    /** Animate many elements with a delay each: fn(el, easedLocalProgress, index). */
    GB.stagger = (els, o, fn) => {
        const { each = 10, dur = 600, ease = GB.ease.inOut, order, delay = 0, ctx } = o;
        const items = els.map((el, i) => ({ el, i, d: (order ? order[i] : i) * each }));
        const total = Math.max(0, ...items.map((x) => x.d)) + dur;
        return GB.tween(total, (_, p) => {
            const t = p * total;
            for (const it of items) fn(it.el, ease(GB.clamp((t - it.d) / dur)), it.i);
        }, { delay, ease: GB.ease.linear, ctx });
    };

    // ---------- svg helpers ----------
    GB.el = (tag, attrs, parent) => {
        const e = document.createElementNS(NS, tag);
        for (const k in attrs || {}) { if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
        if (parent) parent.appendChild(e);
        return e;
    };
    GB.tf = (el, x = 0, y = 0, rot = 0, sx = 1, sy = sx) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);
    GB.star4 = 'M0 -10Q1.3 -1.3 10 0Q1.3 1.3 0 10Q-1.3 1.3 -10 0Q-1.3 -1.3 0 -10Z';

    // ---------- easter egg context: collects elements, supports abort ----------
    GB.ctx = (layer) => {
        const c = {
            aborted: false, els: [],
            add(el) { (layer || GB.layers.actors).appendChild(el); this.els.push(el); return el; },
            g(attrs) { return this.add(GB.el('g', attrs)); },
            cleanup() { this.els.forEach((e) => e.remove()); this.els.length = 0; },
            tween(d, fn, o = {}) { return GB.tween(d, fn, Object.assign({ ctx: c }, o)); },
            sleep(ms) { return GB.sleep(ms, c); }
        };
        GB.running.add(c);
        c.done = () => { c.cleanup(); GB.running.delete(c); };
        return c;
    };
    GB.running = new Set();
    GB.abortAll = () => GB.running.forEach((c) => { c.aborted = true; });

    // ---------- candy colours ----------
    // Palettes follow assets/img/inspiration/christmas.webp: red-orange, pink, lavender, cream, plus a green.
    // k = candy colours --k0..--k4 (k0 also paints peppermints and stripes), frost = icing/outline colour.
    GB.palettes = [
        { name: 'Inspiration', k: ['#ff4a1c', '#f59ad8', '#a99bff', '#fde5d0', '#27b387'], frost: '#fff3e4' },
        { name: 'Weihnacht', k: ['#e8262b', '#27b387', '#fde5d0', '#ffd23a', '#ff6a3d'], frost: '#fffdf5' },
        { name: 'Zuckerwatte', k: ['#ff7ad0', '#7ad7ff', '#fff27a', '#b99bff', '#7affb5'], frost: '#fff5fb' },
        { name: 'Lavendel', k: ['#a99bff', '#f59ad8', '#fde5d0', '#ff4a1c', '#7ad7ff'], frost: '#f6f0ff' },
        { name: 'Bunt', k: ['#ff3b3b', '#ffae1a', '#3ddc5c', '#2fb8ff', '#d65cff'], frost: '#fff3e4' }
    ];
    // main.js still calls this (the sparkle feature it fed was removed)
    window.cacheGlintPoints = () => {};
    GB.setPalette = (p) => {
        p.k.forEach((c, i) => GB.root.style.setProperty(`--k${i}`, c));
        GB.root.style.setProperty('--frost', p.frost);
        GB.root.style.setProperty('--ic', p.frost);
        GB.palette = p;
    };
})();
