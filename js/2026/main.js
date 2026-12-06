// Bootstrap, projection mapping, intro/outro, scenes, idle life and operator keys for the 2026 projection.
(function () {
    'use strict';
    const GB = window.GB;
    const el = GB.el, E = GB.ease, rand = GB.rand;
    const W = 1538, H = 867;
    const params = new URLSearchParams(window.location.search);

    // ---------- projection corners (same mechanism as 2025) ----------
    let corners = [0, 0, window.screen.width, 0, 0, window.screen.height, window.screen.width, window.screen.height];
    if (params.get('corners')) { const c = params.get('corners').split(',').map(Number); if (c.length === 8 && c.every(Number.isFinite)) corners = c; }
    let BC;
    if (params.get('corners-bc')) BC = new BroadcastChannel(params.get('corners-bc'));

    function applyCorners() {
        transform2d(document.querySelector('div#svg-con'), ...corners);
        document.querySelectorAll('div#input-con input').forEach((s, i) => { s.value = corners[i]; });
    }
    function setupCalibration() {
        const sliders = document.querySelectorAll('div#input-con input');
        sliders.forEach((slider, index) => {
            slider.min = -200;
            slider.max = Math.max(window.screen.width, window.screen.height) + 200;
            slider.addEventListener('input', (e) => {
                corners[index] = parseInt(e.target.value);
                applyCorners();
                if (BC) BC.postMessage({ type: 'corner-updated', cornerIndex: index, cornerValue: e.target.value });
            });
        });
        applyCorners();
        if (BC) {
            BC.onmessage = (e) => {
                const d = e.data;
                if (!d || d.type === undefined) return;
                if (d.type === 'corner-update' && d.cornerIndex !== undefined && d.cornerValue !== undefined) { corners[d.cornerIndex] = parseInt(d.cornerValue); applyCorners(); }
                if (d.type === 'get-corners') BC.postMessage({ type: 'corners', corners, min: -200, max: Math.max(window.screen.width, window.screen.height) + 200 });
            };
        }
    }

    // ---------- load ----------
    // Over http the SVG files are fetched (hand edits show up on reload); from file:// the embedded copies (js/2026/svgs.js) are used.
    async function loadSvg(file, embedded) {
        let text = null;
        if (location.protocol.startsWith('http')) {
            try { const r = await fetch(file, { cache: 'no-cache' }); if (r.ok) text = await r.text(); } catch (e) { /* fall back */ }
        }
        return new DOMParser().parseFromString(text || embedded, 'image/svg+xml').documentElement;
    }

    let pieces = [], candy = [], icing = [], frost = [], meds = [], flakes = [], candyCenters = [], icingPts = [];

    function collect() {
        const q = (s) => [...GB.root.querySelectorAll(s)];
        pieces = q('#wall .pc');
        candy = q('.cd');
        icing = q('#icing .ic');
        frost = q('#frost .frost');
        meds = q('.med').map((g) => ({ g, spin: g.querySelector('.med-spin'), face: g.querySelector('.med-face'), txt: g.querySelector('.med-txt'), cx: +g.dataset.cx, cy: +g.dataset.cy, a: Math.random() * 360, s: 0 }));
        GB.windows = q('.win').map((g) => ({
            g, lit: g.querySelector('.lit'), mull: g.querySelector('.mull'), tintEl: g.querySelector('.tint'), slot: g.querySelector('.slot'),
            upper: g.classList.contains('upper'), cx: +g.dataset.cx, bottom: +g.dataset.bottom, w: +g.dataset.w, h: +g.dataset.h, x: +g.dataset.x, y: +g.dataset.y,
            level: 0, cur: 0, tintColor: '#37e05a', tintShown: '', tintA: 0, tintCur: 0, ph: Math.random() * 100, sp: rand(.7, 1.3)
        }));
        q('.bulb').forEach((b) => { b.style.animationDelay = `${-rand(0, 2)}s`; b.style.animationDuration = `${rand(1.3, 2.4)}s`; });
    }

    // ---------- hidden / shown states ----------
    const dist = (p) => { const b = p.getBBox(); return Math.hypot(b.x + b.width / 2 - W / 2, b.y + b.height / 2 - H / 2); };
    function hideAll() {
        pieces.forEach((p) => p.setAttribute('opacity', 0));
        GB.root.querySelector('#wall-speck').setAttribute('opacity', 0);
        GB.root.querySelector('#icing-shadow').setAttribute('opacity', 0);
        icing.forEach((p) => { p.setAttribute('pathLength', 1); p.style.strokeDasharray = '1 2'; p.style.strokeDashoffset = 1; });
        frost.forEach((f) => { f.style.transformBox = 'fill-box'; f.style.transformOrigin = '50% 0'; f.style.transform = 'scaleY(0)'; });
        GB.root.querySelector('#pearls').setAttribute('opacity', 0);
        candy.forEach((c) => { c.style.transform = 'scale(0)'; });
        meds.forEach((m) => { m.s = 0; GB.tf(m.g, m.cx, m.cy, 0, .001); });
        GB.windows.forEach((w) => { w.level = 0; w.cur = 0; w.mull.setAttribute('opacity', 0); });
    }

    async function intro() {
        GB.transition = true;
        hideAll();
        const wallOrder = pieces.map((p, i) => [i, dist(p)]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
        const rank = []; wallOrder.forEach((idx, r) => { rank[idx] = r; });
        const icOrder = icing.map((p, i) => [i, p.getBBox().x]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
        const icRank = []; icOrder.forEach((idx, r) => { icRank[idx] = r; });
        const candyOrder = candy.map((c, i) => [i, c.getBBox().x + c.getBBox().y * .3]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
        const cRank = []; candyOrder.forEach((idx, r) => { cRank[idx] = r; });

        const speck = GB.root.querySelector('#wall-speck'), shadow = GB.root.querySelector('#icing-shadow'), pearls = GB.root.querySelector('#pearls');
        await Promise.all([
            GB.stagger(pieces, { each: 9, dur: 700, order: rank }, (p, e) => p.setAttribute('opacity', e)),
            GB.tween(1800, (e) => speck.setAttribute('opacity', e), { delay: 500 }),
            GB.tween(1000, (e) => shadow.setAttribute('opacity', e), { delay: 1500 }),
            GB.stagger(icing, { each: 16, dur: 800, order: icRank, delay: 1400 }, (p, e) => { p.style.strokeDashoffset = 1 - e; }),
            GB.stagger(frost, { each: 380, dur: 1100, delay: 2800, ease: E.out }, (f, e) => { f.style.transform = `scaleY(${e})`; }),
            (async () => { await GB.sleep(3600); GB.windows.forEach((w, i) => setTimeout(() => { w.level = 1; }, i * 220 + Math.random() * 150)); })(),
            GB.tween(1500, (e) => GB.windows.forEach((w) => w.mull.setAttribute('opacity', e)), { delay: 3400 }),
            GB.tween(1200, (e) => pearls.setAttribute('opacity', e), { delay: 4300 }),
            GB.stagger(candy, { each: 2.4, dur: 520, order: cRank, delay: 4500, ease: E.back }, (c, e) => { c.style.transform = e >= 1 ? '' : `scale(${Math.max(e, 0)})`; }),
            GB.stagger(meds, { each: 160, dur: 800, delay: 5600, ease: E.back }, (m, e) => { m.s = e; GB.tf(m.g, m.cx, m.cy, 0, Math.max(e, .001)); })
        ]);
        icing.forEach((p) => { p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; p.removeAttribute('pathLength'); });
        frost.forEach((f) => { f.style.transform = ''; });
        GB.transition = false;
    }

    async function outro() {
        GB.transition = true;
        const yOrder = pieces.map((p, i) => [i, p.getBBox().y]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
        const rank = []; yOrder.forEach((idx, r) => { rank[idx] = r; });
        const speck = GB.root.querySelector('#wall-speck'), shadow = GB.root.querySelector('#icing-shadow'), pearls = GB.root.querySelector('#pearls');
        GB.windows.forEach((w) => { w.level = 0; });
        icing.forEach((p) => { p.setAttribute('pathLength', 1); p.style.strokeDasharray = '1 2'; });
        await Promise.all([
            GB.stagger(candy, { each: 1.2, dur: 500, ease: E.in }, (c, e) => { c.style.transform = `scale(${1 - e})`; }),
            GB.stagger(meds, { each: 80, dur: 500 }, (m, e) => GB.tf(m.g, m.cx, m.cy, 0, Math.max(1 - e, .001))),
            GB.tween(700, (e) => pearls.setAttribute('opacity', 1 - e)),
            GB.stagger(icing, { each: 6, dur: 600, delay: 400 }, (p, e) => { p.style.strokeDashoffset = e; }),
            GB.tween(800, (e) => shadow.setAttribute('opacity', 1 - e), { delay: 600 }),
            GB.stagger(frost, { each: 100, dur: 600, delay: 400 }, (f, e) => { f.style.transformBox = 'fill-box'; f.style.transformOrigin = '50% 0'; f.style.transform = `scaleY(${1 - e})`; }),
            GB.stagger(pieces, { each: 7, dur: 500, order: rank, delay: 900 }, (p, e) => p.setAttribute('opacity', 1 - e)),
            GB.tween(1200, (e) => speck.setAttribute('opacity', 1 - e), { delay: 900 })
        ]);
        await GB.sleep(600);
    }

    // ---------- scenes ----------
    let skipCtx = { aborted: false };
    async function sceneSleep(ms) {
        const c = skipCtx;
        await GB.sleep(ms, c);
        if (c.aborted && skipCtx === c) skipCtx = { aborted: false };
    }

    let palIdx = -1;
    async function nextPalette() {
        palIdx = (palIdx + 1 + GB.irand(0, GB.palettes.length - 2)) % GB.palettes.length;
        GB.setPalette(GB.palettes[palIdx]);
        const order = candy.map((c, i) => [i, c.getBBox().x]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
        const rank = []; order.forEach((idx, r) => { rank[idx] = r; });
        await GB.stagger(candy, { each: 1.1, dur: 600, order: rank }, (c, e) => { c.style.transform = e >= 1 ? '' : `scale(${1 + .4 * Math.sin(Math.PI * e)})`; });
    }

    const plate = {};
    function initPlate() {
        plate.g = GB.root.querySelector('#plate'); plate.wipe = GB.root.querySelector('#plate-wipe');
        plate.text = GB.root.querySelector('#plate-text'); plate.shine = GB.root.querySelector('#plate-shine');
        plate.frieze = GB.root.querySelector('#candy-frieze');
        const deco = GB.root.querySelector('#plate-deco');
        const midY = (x) => 90 + (x - 62) / 1414 * 22;
        for (const [x, d] of [[86, 1], [1452, -1]]) {
            for (let i = 0; i < 3; i++) el('path', { d: `M0 0Q${12 * d} -12 ${30 * d} -2Q${14 * d} 8 0 0Z`, fill: '#1fa84a', stroke: '#0e6a2c', 'stroke-width': 1.5, transform: `translate(${x} ${midY(x)}) rotate(${(i - 1) * 55})` }, deco);
            for (const [bx, by] of [[0, 0], [8 * d, 5], [-2 * d, 9]]) el('circle', { cx: x + bx, cy: midY(x) + by, r: 5, fill: '#e8262b', stroke: '#fff', 'stroke-width': 1.2 }, deco);
        }
    }
    const setWipe = (e) => { const w = 1414 * e; plate.wipe.setAttribute('x', W / 2 - w / 2); plate.wipe.setAttribute('width', w); plate.frieze.setAttribute('opacity', 1 - e); };
    async function plateIn(str) {
        plate.text.textContent = str;
        plate.g.setAttribute('opacity', 1);
        await GB.tween(1300, setWipe, { ease: E.sine });
        plateShine();
    }
    function plateShine() { GB.tween(1500, (e) => plate.shine.setAttribute('x', GB.lerp(-120, 1700, e))); }
    async function plateOut() {
        await GB.tween(1000, (e) => setWipe(1 - e), { ease: E.sine });
        plate.g.setAttribute('opacity', 0);
    }
    async function textScene(str, secs) {
        GB.sceneName = str;
        await plateIn(str);
        const end = performance.now() + secs * 1000;
        while (performance.now() < end) {
            await sceneSleep(Math.min(5200, Math.max(50, end - performance.now())));
            if (skipCtx.aborted) break;
            if (performance.now() < end - 800) plateShine();
        }
        await plateOut();
    }

    async function anniversaryScene() {
        const gr = GB.layers.greeters, t = GB.cfg.texts.jubilaeum;
        const swap = [meds[1], meds[4]], faces = [[meds[2], '3'], [meds[3], '5']];
        const men = swap.map((m) => {
            const h = 196, w = h * 764.94 / 993.26;
            const g = el('g', {}, gr);
            el('use', { href: '#gm-asset', x: -w / 2, y: -h, width: w, height: h }, g);
            return { g, m };
        });
        const sceneP = textScene(t, GB.cfg.anniversaryScene);
        await GB.sleep(900);
        faces.forEach(([m, ch]) => { m.txt.textContent = ch; });
        await Promise.all([
            ...faces.map(([m], i) => GB.tween(700, (e) => { m.face.setAttribute('opacity', e > .5 ? 1 : 0); GB.tf(m.g, m.cx, m.cy, 0, Math.abs(Math.cos(e * Math.PI)) * .6 + .4 * e, 1); }, { delay: i * 220, ease: E.sine })),
            ...men.map(({ m }, i) => GB.tween(500, (e) => GB.tf(m.g, m.cx, m.cy, 0, Math.max(1 - e, .001)), { delay: i * 150 })),
            ...men.map(({ g, m }, i) => GB.tween(900, (e) => GB.tf(g, m.cx, 822 + 220 * (1 - e)), { delay: 500 + i * 200, ease: E.back }))
        ]);
        const hold = GB.tween(Math.max(1000, GB.cfg.anniversaryScene * 1000 - 7000), (e, p, t0) => {
            const t = p * 1000;
            men.forEach(({ g, m }, i) => {
                const k = Math.sin(performance.now() * .004 + i * 2);
                GB.tf(g, m.cx, 822 - Math.max(0, Math.sin(performance.now() * .006 + i)) * 10, k * 5);
            });
        }, { ease: E.linear });
        await hold;
        await Promise.all([
            ...men.map(({ g, m }) => GB.tween(600, (e) => GB.tf(g, m.cx, 822 + 230 * e), { ease: E.in })),
            ...faces.map(([m], i) => GB.tween(600, (e) => { GB.tf(m.g, m.cx, m.cy, 0, Math.abs(Math.cos((1 - e) * Math.PI)) * .6 + .4 * (1 - e) + .4 * e, 1); if (e > .5) m.face.setAttribute('opacity', 0); }, { delay: i * 200 }))
        ]);
        await Promise.all(swap.map((m, i) => GB.tween(700, (e) => GB.tf(m.g, m.cx, m.cy, 0, Math.max(e, .001)), { delay: i * 150, ease: E.back })));
        faces.forEach(([m]) => GB.tf(m.g, m.cx, m.cy, 0, 1));
        men.forEach(({ g }) => g.remove());
        await sceneP;
    }

    async function sceneLoop() {
        let loops = 0;
        while (true) {
            GB.sceneName = 'Süß'; await nextPalette();
            await sceneSleep(rand(...GB.cfg.sweetScene) * 1000);
            await textScene(GB.cfg.texts.weihnachten, GB.cfg.textScene);
            GB.sceneName = 'Süß'; await nextPalette();
            await sceneSleep(rand(...GB.cfg.sweetScene) * 1000);
            await anniversaryScene();
            if (++loops % GB.cfg.rebakeEveryLoops === 0) await rebake();
        }
    }
    async function rebake() { await outro(); GB.setPalette(GB.pick(GB.palettes)); await intro(); }

    // ---------- idle life: window candles, snow, spinning peppermints, glints ----------
    function initSnow() {
        const g = GB.layers.snow;
        for (let i = 0; i < GB.cfg.snowflakes; i++) {
            flakes.push({ el: el('circle', { r: rand(1.4, 3.6), fill: '#fff', opacity: rand(.55, .95) }, g), x: rand(0, W), y: rand(0, H), vy: rand(.02, .06), sw: rand(6, 22), sf: rand(.0006, .0016), ph: rand(0, 6.28) });
        }
    }
    function cacheGlintPoints() {
        candyCenters = candy.map((c) => { const b = c.getBBox(); return [b.x + b.width / 2, b.y + b.height / 2]; });
        icingPts = icing.map((p) => { try { return [p, p.getTotalLength()]; } catch (e) { return null; } }).filter((x) => x && x[1] > 30);
    }
    const glints = [];
    function initGlints() { for (let i = 0; i < 10; i++) glints.push({ el: el('path', { d: GB.star4, fill: '#fff', opacity: 0 }, GB.layers.snow), t: 1, x: 0, y: 0, sc: 1 }); }
    let nextGlint = 0;
    GB.spin = 1;

    function startIdle() {
        GB.every((now, dt) => {
            for (const w of GB.windows) {
                w.cur += (w.level - w.cur) * Math.min(1, dt * .025);
                const flick = .9 + .1 * Math.sin(now * .004 * w.sp + w.ph) * Math.sin(now * .0093 * w.sp + w.ph * 2) - (Math.random() < .004 ? .12 : 0);
                w.lit.setAttribute('opacity', (w.cur * flick).toFixed(3));
                w.tintCur += (w.tintA - w.tintCur) * Math.min(1, dt * .012);
                if (w.tintShown !== w.tintColor) { w.tintEl.setAttribute('fill', w.tintColor); w.tintShown = w.tintColor; }
                w.tintEl.setAttribute('opacity', w.tintCur.toFixed(3));
            }
            for (const m of meds) { m.a += dt * .018 * GB.spin * (m.g === meds[0].g || m.g === meds[5].g ? 1 : -1); m.spin.setAttribute('transform', `rotate(${m.a.toFixed(1)})`); }
            for (const f of flakes) {
                f.y += f.vy * dt; if (f.y > H + 6) { f.y = -6; f.x = rand(0, W); }
                f.el.setAttribute('cx', (f.x + Math.sin(now * f.sf + f.ph) * f.sw).toFixed(1)); f.el.setAttribute('cy', f.y.toFixed(1));
            }
            if (now > nextGlint && candyCenters.length && !GB.transition) {
                nextGlint = now + rand(90, 240);
                const gl = glints.find((x) => x.t >= 1);
                if (gl) {
                    if (Math.random() < .6) { const c = GB.pick(candyCenters); gl.x = c[0]; gl.y = c[1]; }
                    else { const [p, len] = GB.pick(icingPts); const pt = p.getPointAtLength(Math.random() * len); gl.x = pt.x; gl.y = pt.y; }
                    gl.t = 0; gl.sc = rand(.7, 1.5);
                }
            }
            for (const gl of glints) {
                if (gl.t >= 1) continue;
                gl.t += dt / 700;
                const k = Math.sin(Math.PI * Math.min(gl.t, 1));
                GB.tf(gl.el, gl.x, gl.y, gl.t * 70, gl.sc * k * 1.6); gl.el.setAttribute('opacity', gl.t >= 1 ? 0 : 1);
            }
        });
    }

    // ---------- egg scheduler ----------
    GB.autoEggs = true;
    async function eggLoop() {
        await GB.sleep(14000);
        while (true) {
            await GB.sleep(rand(...GB.cfg.eggGap) * 1000);
            if (!GB.autoEggs || GB.transition || GB.eggBusy) continue;
            const pool = Object.entries(GB.eggWeights).filter(([n]) => n !== GB.lastEgg);
            let r = Math.random() * pool.reduce((a, [, w]) => a + w, 0);
            const name = (pool.find(([, w]) => (r -= w) < 0) || pool[0])[0];
            await GB.runEgg(name);
        }
    }

    // ---------- operator keys ----------
    const HELP = [
        'Lebkuchenhaus 2026 – Tasten',
        '1 Gucken & Winken   2 Läufer      3 Abbeißen',
        '4 Schlitten         5 Fenster     6 Bonbonregen',
        '7 Santa-Beine       8 Schneemann  9 Maus',
        'W Frohe Weihnachten  J Jubiläum    P Farbwechsel',
        'Leertaste Szene überspringen   R neu backen',
        'E Auto-Eggs an/aus  X Abbrechen    D Debug   H Hilfe',
        'Konami-Code: ↑↑↓↓←→←→ B A'
    ].join('\n');
    const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    let konamiPos = 0;
    function toggleDebug() {
        const hud = document.getElementById('hud');
        hud.hidden = !hud.hidden;
        let o = document.getElementById('dbg-outline');
        if (!hud.hidden && !o) { o = document.createElement('img'); o.id = 'dbg-outline'; o.src = 'assets/img/outline26.svg'; document.getElementById('svg-con').appendChild(o); }
        else if (hud.hidden && o) o.remove();
    }
    function setupKeys() {
        document.getElementById('help').textContent = HELP;
        window.addEventListener('keydown', (ev) => {
            const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
            konamiPos = k === KONAMI[konamiPos] ? konamiPos + 1 : (k === KONAMI[0] ? 1 : 0);
            if (konamiPos === KONAMI.length) { konamiPos = 0; if (!GB.eggBusy) GB.runEgg('disco'); return; }
            if (GB.eggKeys[k] && !ev.ctrlKey && !ev.metaKey) { if (!GB.eggBusy) GB.runEgg(GB.eggKeys[k]); return; }
            switch (k) {
                case ' ': ev.preventDefault(); skipCtx.aborted = true; break;
                case 'p': nextPalette(); break;
                case 'x': GB.abortAll(); break;
                case 'd': toggleDebug(); break;
                case 'h': { const h = document.getElementById('help'); h.hidden = !h.hidden; break; }
                case 'e': GB.autoEggs = !GB.autoEggs; break;
                case 'r': if (!GB.transition) rebake(); break;
                case 'w': if (!GB.transition) textScene(GB.cfg.texts.weihnachten, 8); break;
                case 'j': if (!GB.transition) anniversaryScene(); break;
            }
        });
        setInterval(() => {
            const hud = document.getElementById('hud');
            if (!hud.hidden) hud.textContent = `FPS ${GB.fps.toFixed(0)} | Szene: ${GB.sceneName || '-'} | Palette: ${GB.palette && GB.palette.name} | Auto-Eggs: ${GB.autoEggs ? 'an' : 'aus'} | letztes Egg: ${GB.lastEgg || '-'}`;
        }, 500);
    }

    // ---------- go ----------
    (async () => {
        const holder = document.getElementById('svg-con');
        const svg = await loadSvg('assets/img/gingerbread26.svg', window.GB_SVG);
        GB.elementsDoc = await loadSvg('assets/img/elements26.svg', window.GB_ELEMENTS);
        holder.appendChild(svg);
        GB.root = svg;
        GB.layers = { actors: svg.querySelector('#actors'), snow: svg.querySelector('#snow'), greeters: svg.querySelector('#greeters') };

        const res = parseInt(params.get('res'));
        if (res) { holder.style.width = `${res}px`; holder.style.height = `${res * 2308 / 4096}px`; }
        const mask = document.getElementById('outer-mask');
        if (!res && !mask.complete) await new Promise((r) => { mask.onload = r; mask.onerror = r; });

        collect();
        GB.setPalette(GB.pick(GB.palettes));
        initPlate(); initSnow(); initGlints();
        hideAll();
        setupCalibration();
        setupKeys();
        if (params.has('debug')) toggleDebug();
        startIdle();

        await intro();
        cacheGlintPoints();
        GB.hiddenMan();
        eggLoop();
        sceneLoop();
    })();
})();
