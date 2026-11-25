# Tam Tran — Between the lines

A standalone personal publication built around a print-inspired editorial system, warm ivory, charcoal, and terracotta. English, light theme, responsive layouts. No framework, installation, build step, Git repository, or deployment needed.

## Local development

Requires Node.js 18+.

```powershell
cd C:\Git\personal-site
npm run dev
```

Open http://127.0.0.1:4321. Stop with Ctrl+C. If another Cortex application uses that port:

```powershell
$env:PORT = '4343'
npm run dev
```

`npm run check` checks JavaScript syntax. The development server only listens on loopback. Static files are allowlisted; source configuration is not exposed. Restart the server after changes to `server.mjs`.

## Design and sources

See [DESIGN.md](DESIGN.md) for the Codrops research, reference links, selection rationale, and original design decisions. The site does not reuse source code, copy, images, logos, or signature navigation from those portfolios.

- Oversized name masthead, a narrow annotation column, a reading column, and a city postcard.
- An editorial subject index with native keyboard-accessible disclosures. These are subjects for future writing, not invented articles.
- A distinct About spread with a cut-out portrait on a dark studio-style backdrop.
- A photo margin note revealed on hover or keyboard focus and toggled on tap/click. Escape, outside interaction, or leaving keyboard focus dismisses it.
- A monospace "terminal layer" for meta text, a typed tagline, typed section labels, scroll reveals, a reading-progress bar, keyboard shortcuts (press `?`), a terminal-caret cursor, and one-shot hover effects (photo signal lock, portrait scan, masthead backspace-and-retype, topic decode). See the terminal-layer section in [DESIGN.md](DESIGN.md).
- Brief entrance and hover transitions. Reduced-motion preferences disable typing, reveals, carets, smooth scrolling, and image transforms.
- Essential content and subject disclosures work without JavaScript. The enhanced photo-note button and shortcut hint only appear after JavaScript loads.

## Editing

- `index.html`: all content and accessible semantic structure.
- `styles.css`: design tokens, local font declarations, layout, breakpoints, and motion preferences.
- `site.js`: module entry point; wires the modules below.
- `js/typing.js`: accessible typewriter; respects reduced motion and hidden tabs.
- `js/reveal.js`: scroll reveals, current-section nav, sticky-header state.
- `js/shortcuts.js`: keyboard shortcuts and the `?` panel.
- `js/status.js`: footer status line computed from loaded resources.
- `js/caption.js`: photo margin-note interaction.
- `js/cursor.js`: custom cursor; fine pointers only.
- `js/glitch.js`: hover effects for the photo, portrait, masthead, and topic rows.
- `assets/`: self-hosted fonts, licenses, favicon, and photography.
- `server.mjs`: local preview only; no production backend. Serves `assets/` and `js/`.

Space Grotesk (masthead only), Newsreader, Be Vietnam Pro, and JetBrains Mono are self-hosted with Latin and Vietnamese subsets. Their SIL Open Font Licenses are included in `assets/`. Page rendering makes no Google Fonts or external image requests. The Instrument Serif and Manrope files in `assets/` are no longer referenced.

## Photography

The city image is [04-12-24 Nguyen Hue Street, Ho Chi Minh City](https://commons.wikimedia.org/wiki/File:04-12-24_Nguyen_Hue_Street,_Ho_Chi_Minh_City.jpg), by Xuanphuocle, released under CC0. A 1280-pixel thumbnail is stored locally as `assets/saigon-evening.jpg`; displayed crops are made with CSS. The page explicitly identifies the photographer and does not imply Tam took the photo.

The original preview's `editorial-desk.jpg` is retained but no longer used. Source: [Unsplash](https://images.unsplash.com/photo-1499750310107-5fef28a66643).

## Before publication

1. Approve or revise the draft introduction, About, and closing copy.
2. Approve the portrait caption and alt text. The portrait is served from `assets/portrait-400.webp` and `assets/portrait-800.webp`, cropped and encoded from the 1.1 MB source `assets/portrait .png`, which the page does not reference and need not be deployed.
3. Supply real essays, dates, and destinations before replacing the subject disclosures with article links.
4. Supply verified email and social URLs; no dummy contact links are present.
5. Choose domain and hosting, then add canonical/social-sharing metadata and remove the draft notice.

Deploy `index.html`, `styles.css`, `site.js`, `js/`, and `assets/` to any static host. Exclude the development server, package configuration, and documentation from the public upload. No code has been committed, pushed, or deployed as part of this redesign.
