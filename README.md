# landing-page

The landing page for samanthabreak.com: one static HTML file, no build step. Served by GitHub Pages from `main` (`CNAME`).

- `index.html`: the page, laid out like a social profile (night-sky hero with the menu inside it, watercolour waves, pinned apps, an updates feed without likes, values). User-facing copy in Rioplatense Spanish, voseo, gender-neutral. All motion stops under `prefers-reduced-motion` (CSS for the page, `pauseAnimations()` for the SVG waves).
- `farola-rincon.png`: Farola's window nook at night, composed from the app's pixel-art layers (`farola/main/app/public/rincon/noche`) and scaled 4× with nearest neighbour.
- `img/samantha-break.svg`: the Samantha Break icon, a white poncho with a rose, lilac and lamp-yellow hem (Samantha is the family's big warm blanket; Break, the pause). Used as avatar, brand mark and favicon.
- `favicon.png` (64 px) and `apple-touch-icon.png` (180 px, full bleed): that icon rendered to PNG.
- `img/` (the rest): each app's icon, copied from its repo (Farola `app/public/icon.svg`, Segmenta `app/src-tauri/icons/icon.svg`, Follow Me `app/assets/icon-foreground.svg` on its `#2e6b4f` background, QiuAR Scan `apps/web/public/icon.svg`).

Preview: open `index.html` in a browser.
