// Headless smoke test for the 2026 easter eggs: runs every egg against a minimal fake DOM and reports runtime
// errors (no visuals, no dependencies). Run: node tools/smoke-eggs.mjs
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

class FakeEl {
    constructor(tag) { this.tag = tag; this.attrs = {}; this.children = []; this.style = { setProperty() {} }; this.dataset = {}; this.parentNode = null; this.textContent = ''; this.innerHTML = ''; }
    setAttribute(k, v) { this.attrs[k] = v; }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : (k === 'data-pivot' ? '0 0' : null); }
    removeAttribute(k) { delete this.attrs[k]; }
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
    insertBefore(c) { return this.appendChild(c); }
    remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter((x) => x !== this); this.parentNode = null; }
    getBBox() { return { x: 0, y: 0, width: 60, height: 24 }; }
    querySelector() { return new FakeEl('part'); }
    querySelectorAll() { return Array.from({ length: 4 }, () => new FakeEl('part')); }
}

const errors = [];
const sandbox = {
    console: { log() {}, warn() {}, error: (...a) => errors.push(a.map(String).join(' ')) },
    performance, setTimeout, clearTimeout, setInterval, Math, Promise, Set, Map, Array, Object, JSON, Number, String, Date,
    document: { createElementNS: (ns, tag) => new FakeEl(tag) }
};
sandbox.window = sandbox;
sandbox.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 16);
vm.createContext(sandbox);
for (const f of ['core', 'actors', 'eggs']) vm.runInContext(fs.readFileSync(path.join(root, 'js', '2026', `${f}.js`), 'utf8'), sandbox, { filename: `${f}.js` });

const GB = sandbox.GB;
GB.tpl = (id, parent) => parent.appendChild(new FakeEl('tpl')); // artwork templates are not needed for the logic test
GB.root = new FakeEl('svg');
GB.layers = { actors: new FakeEl('g'), snow: new FakeEl('g'), greeters: new FakeEl('g') };
GB.palette = GB.palettes[0];
GB.windows = Array.from({ length: 10 }, (_, i) => ({
    slot: new FakeEl('g'), upper: i < 5, cx: 220 + (i % 5) * 270, bottom: i < 5 ? 509 : 799, w: i < 5 ? 175 : 111, h: i < 5 ? 298 : 176,
    x: 143 + (i % 5) * 270, y: i < 5 ? 211 : 622, level: 1, cur: 1, tintColor: '#fff', tintA: 0, tintCur: 0
}));

const results = await Promise.all(Object.keys(GB.eggs).map(async (n) => {
    const before = errors.length, start = Date.now();
    await GB.runEgg(n);
    return `${n.padEnd(12)} ${((Date.now() - start) / 1000).toFixed(1)}s ${errors.length === before ? 'ok' : 'ERRORS'}`;
}));
GB.hiddenMan();
await new Promise((r) => setTimeout(r, 2500));
console.log(results.join('\n'));
console.log('leftover actors (1 = hidden man only):', GB.layers.actors.children.length);
console.log(errors.length ? `errors:\n${errors.join('\n')}` : 'no errors');
process.exit(errors.length ? 1 : 0);
