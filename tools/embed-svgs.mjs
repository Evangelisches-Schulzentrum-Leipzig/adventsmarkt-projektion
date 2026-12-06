// Wraps the editable SVGs as scripts so 2026.html also works from file:// (no fetch needed).
// Run after hand-editing assets/img/gingerbread26.svg or assets/img/elements26.svg:  node tools/embed-svgs.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (n) => fs.readFileSync(path.join(root, 'assets', 'img', n), 'utf8');

fs.writeFileSync(
    path.join(root, 'js', '2026', 'svgs.js'),
    `window.GB_SVG = ${JSON.stringify(read('gingerbread26.svg'))};\nwindow.GB_ELEMENTS = ${JSON.stringify(read('elements26.svg'))};\n`
);
console.log('js/2026/svgs.js written');
