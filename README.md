# Adventsmarkt Projektion

## 2025
### Ideen Animation
- Erscheinen Center oder Außen (Center), Links oder Rechts (X), Oben oder Unten (Y)
- Schriftzug Mask
- Fotos/Symbole in Fenster
- Andere Farbkombination/Wechsel
- Flickern (Baum)
- Gruppen einzeln erscheinen/anzeigen
- (Weihnachtsmann erhängen)
- (Symbole letzten Jahre)

## 2026 – Lebkuchenhaus
Open `2026.html` (works from a local server and from `file://`). Projection mapping works like 2025
(`?corners-bc=...` calibration via `skew.html`, or `?corners=x1,y1,x2,y2,x3,y3,x4,y4`). The `assets/img/outer-mask.svg`
overlay from 2025 is reused. Optional parameters: `?res=2048` (lower render size for weak GPUs), `?debug` (FPS + outline overlay).

- **Artwork** (all editable):
  - `assets/img/gingerbread26.svg` – the house, generated from `assets/img/outline26.svg` with `node tools/build-gingerbread26.mjs`
    (piece groups, colours and candy placement are at the top of that generator; `tools/geom.mjs` has the geometry helpers).
    The walls use the tile from `assets/img/gingerbread-texture.svg`; the palette follows `assets/img/inspiration/christmas.webp`.
    Windows are flat single-colour glass (`--win` in the SVG `<style>`); decorations inside a window share the window's own
    coordinate frame, so they follow its lean. Candy colours: `GB.palettes` (`js/2026/core.js`). The generator overwrites the SVG –
    after editing it by hand, don't re-run the generator.
  - `assets/img/elements26.svg` – sheet with every animated character/prop (gingerbread man, sleigh + four reindeer, snowman, mouse,
    Santa's legs, candy cane). Edit it in any SVG editor; keep the `id="el-…"` and `data-part` / `data-pivot` names, shapes and colours are free.
  - After hand edits run `node tools/embed-svgs.mjs` (updates `js/2026/svgs.js`, needed for `file://`; over http the SVGs are fetched directly).
- **Scenes** (loop): sweets → "Frohe Weihnachten" → sweets → "35 Jahre Jubiläum" (peppermints turn into "3" "5",
  gingerbread men greet from the plinth). Texts and timings: `GB.cfg` in `js/2026/core.js`.
- **Easter eggs** (random every 11–22 s, or by key): a gingerbread man peeking & waving in 2–3 windows (one at a time),
  running gingerbread man on the cornice, a bite out of the house edge, Santa's sleigh with Rudolph, window light shows
  (Morse "35", wave, blackout, rainbow), candy rain, Santa stuck in a window, snowman, mouse nibbling the plinth,
  Konami code disco. A hidden gingerbread man sits somewhere else every ~70 s.
- **Keys**: `1`–`6`,`8`,`9`,`0` trigger eggs (see `H`), `W` text, `J` anniversary, `P` colours, `Space` next scene, `R` re-bake,
  `E` auto eggs on/off, `X` abort, `D` debug, `H` help. `node tools/smoke-eggs.mjs` runs all eggs headless against a fake DOM.

## Contributions 
Any contributions of any kind are highly encouraged.  

## License
[Open Software License 3.0](https://choosealicense.com/licenses/osl-3.0/)

## Acknowledgements
