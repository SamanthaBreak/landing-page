# landing-page

The landing page for samanthabreak.com: one static HTML file, no build step. Served by GitHub Pages from `main` (`CNAME`).

- `es/index.html`: the page in Spanish, the source, laid out like a social profile (a sky hero with the menu inside it, light by day and dark by night, watercolour waves, pinned apps, an updates feed without likes, values). User-facing copy in Rioplatense Spanish, voseo, gender-neutral. All motion stops under `prefers-reduced-motion` (CSS for the page, `pauseAnimations()` for the SVG waves).
- `index.html`: the English page that samanthabreak.com opens with, generated from `es/index.html` and `i18n/en.json` by `node scripts/build-en.mjs` (never edited by hand). `en/index.html` redirects the old /en/ address to it.
- `img/rincon/<hour>.png`: Farola's window nook (sea, curls, lilac sweater, scarf, orange cat) at its five hours (`amanecer`, `dia`, `atardecer`, `anochecer`, `noche`), stacked from the app's pixel-art layers in the order of `farola/main/app/src/lib/rincon.ts` (`layersOf`) and scaled 4× with nearest neighbour. The page shows the hour outside (Farola's `hourAt`) and is light from dawn to sunset, dark at dusk and night; night is the default without JavaScript. Preview an hour with `?hora=dia`.
- `img/rincon/navidad-{a,b}.png`: the Christmas overlay for the nook (lights, a little tree, the cat's hat), drawn on the same 130×134 grid and scaled 4×; `b` swaps which lights are on. Shown from 1 December to 6 January; preview with `?navidad=1`.
- `img/samantha-break-wordmark.svg`: the Samantha Break logo, the name in Great Vibes (SIL Open Font License; option A of the calligraphy sketches) turned into outlines, so it needs no web font. The menu draws the same outlines inline, so they take the text colour: dark by day, cream by night.
- `img/samantha-break.svg`: the small icon, for now the white poncho with a rose, lilac and lamp-yellow hem (Samantha is the family's big warm blanket; Break, the pause). Favicon and the avatar of the pinned post. `favicon.png` (64 px) and `apple-touch-icon.png` (180 px, full bleed) are it rendered to PNG.
- `img/capturas/`: real screenshots of each app for «Las apps, por dentro», taken from each app's web build with sample data (phone 390 px wide, Segmenta at 1280×800), cropped with a status-bar band on top and saved as WebP; `img/capturas/en/` holds the English captures of the apps that speak English (Farola, QiuAR Scan).
- `img/` (the rest): each app's icon, copied from its repo (Farola `app/public/icon.svg`, Segmenta `app/src-tauri/icons/icon.svg`, Follow Me `app/assets/icon-foreground.svg` on its `#2e6b4f` background, QiuAR Scan `apps/web/public/icon.svg`).

Preview: serve the folder (for example `python3 -m http.server`) and open `/` for English or `/es/` for Spanish.

Working on it: [`CLAUDE.md`](CLAUDE.md), [`docs/`](docs/README.md). Run `git config core.hooksPath .githooks` once after cloning.
