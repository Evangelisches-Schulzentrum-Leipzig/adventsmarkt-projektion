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

- **Artwork**: `assets/img/gingerbread26.svg` is generated from `assets/img/outline26.svg` and `assets/img/gingerbread-man.svg`
  with `node tools/build-gingerbread26.mjs` (also writes `js/2026/gingerbread26.svg.js`). Re-run after changing the generator.
  Piece groups (wall, arches, keystones, hoods, plinth, ...) are listed at the top of the generator.
- **Scenes** (loop): sweets → "Frohe Weihnachten" → sweets → "35 Jahre Jubiläum" (peppermints turn into "3" "5",
  gingerbread men greet from the plinth). Texts and timings: `GB.cfg` in `js/2026/core.js`.
- **Easter eggs** (random every 11–22 s, or by key): peeking & waving men, running gingerbread man on the cornice,
  a bite out of the house, Santa's sleigh with Rudolph, window light shows (Morse "35", wave, blackout, rainbow),
  candy rain, the witch from Hänsel & Gretel, Santa stuck in a window, snowman, mouse nibbling the plinth,
  sprinkle fireworks with a big "35", Konami code disco. A hidden gingerbread man sits somewhere else every ~70 s.
- **Keys**: `1`–`9`,`0`,`F` trigger eggs, `W` text, `J` anniversary, `P` colours, `Space` next scene, `R` re-bake,
  `E` auto eggs on/off, `X` abort, `D` debug, `H` help. `node tools/smoke-eggs.mjs` runs all eggs headless against a fake DOM.

## Contributions 
Any contributions of any kind are highly encouraged.  

## License
[Open Software License 3.0](https://choosealicense.com/licenses/osl-3.0/)

## Acknowledgements
