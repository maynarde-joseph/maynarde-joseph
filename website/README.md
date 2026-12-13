# maynardejoseph.vercel.app

Personal portfolio of **Maynarde Joseph**, software engineering student in Sydney.

Built with vanilla HTML, CSS and JavaScript (ES modules). There is no framework, no build step and no runtime dependency beyond Google Fonts.

## Highlights

| Area | What it does |
| --- | --- |
| **Custom cursor** | A precise dot plus a trailing ring that changes with context. It grows on links, becomes a labelled accent disc on projects ("Open", "Code", "Play") and turns into a lens over the portrait. It is disabled on touch devices. |
| **Interactive hero** | A canvas dot field springs away from the pointer, ripples on click and breathes with an ambient wave. Each letter of the name gets heavier as the pointer approaches (variable font weight). |
| **Text effects** | Rolling letter links, masked word reveals, scrambled section labels, and an About paragraph that lights up word by word as you scroll. |
| **Projects** | 3D tilt cards with a moving glare, a spotlight border and an animated filter (All / Web / Systems / Games) with FLIP transitions. |
| **Toolkit** | Each area of the stack lists the tools and the real work behind them: TikTok, competitions and personal projects. |
| **Command palette** | <kbd>⌘K</kbd> / <kbd>Ctrl K</kbd> (or <kbd>/</kbd>) to jump to sections, open projects, copy the link, switch between the light and dark theme or the accent colour (both remembered), toggle the cursor or effects, or pause motion. |
| **Details** | A first-visit preloader, magnetic buttons, a scroll-velocity marquee, a live Sydney clock, a scroll-progress ring, a pointer-lit footer wordmark, click sparks and a Konami-code easter egg. |
| **Quality** | Respects `prefers-reduced-motion`, keyboard accessible (skip link, visible focus, focus-trapped dialog), passes axe-core with no violations, semantic landmarks, JSON-LD, Open Graph image, sitemap, 404 page. |

## Structure

```
.
├── index.html          # All page content lives here
├── 404.html
├── css/styles.css      # Design tokens at the top (:root)
├── js/
│   ├── main.js         # Entry point: wires every module
│   ├── utils.js        # Shared ticker (one rAF loop), pointer, helpers
│   ├── preloader.js
│   ├── cursor.js
│   ├── hero.js         # Dot field, title weights, rotator, clocks
│   ├── text.js         # Roll / split / scramble / scrub effects
│   ├── scroll.js       # Reveals, nav, progress, marquee, counters
│   ├── interactions.js # Magnetic, tilt, spotlights, portrait lens
│   ├── work.js         # Project filters
│   ├── palette.js      # Command palette, accents, Konami code
│   ├── theme.js        # Light/dark themes with a circular reveal
│   └── fx.js           # Particle canvas (sparks, confetti)
├── assets/             # WebP screenshots, portrait, icons, OG image
├── vercel.json         # Caching + security headers
├── robots.txt
└── sitemap.xml
```

## Run locally

ES modules need to be served over HTTP. Opening the file directly will not work.

```bash
python3 -m http.server 4173
```

Then open http://localhost:4173.

## Deploy on Vercel

The site is plain static files at the repository root, so there is no build step.

1. Import this repository in Vercel, or open the existing project's **Settings → Build and Deployment**.
2. Set **Framework Preset** to *Other*.
3. Leave **Root Directory** empty (the repository root), and leave the build command, output directory and install command empty.
4. Deploy. `vercel.json` adds clean URLs, caching and security headers.
5. Make sure the project serves `maynardejoseph.vercel.app`. The canonical URL, sitemap and Open Graph image point at that domain.

## Editing content

- **Text and projects:** edit `index.html`. Each project is one `<article class="project">`. Its `data-category` value (`web`, `systems`, `games`, separated by spaces) drives the filters. Update the counts in the filter buttons if they change.
- **Screenshots:** add a WebP file to `assets/`, ideally about 1400px wide.
- **Colours and type:** edit the tokens at the top of `css/styles.css`. The default light theme, *Heavenly*, uses the "Heavenly Hues" palette (`#FBFFF4`, `#FCF2EC`, `#92C9D5`, `#9DDAE3`, `#B6E2E4`, `#DAEEEF`). The `[data-theme="dark"]` block below it defines *Midnight*. Accent presets live in `js/palette.js` (`ACCENTS`). Each has a bright tone for fills and a deeper tone for text on light backgrounds. The inline script in `<head>` mirrors them to avoid a flash on load.
- **Palette commands:** edit `buildCommands()` in `js/palette.js`.
