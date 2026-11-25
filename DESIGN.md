# Design study — Between the lines

Research date: 6 November 2026. Brief: a personal English publication for Tam Tran, a frontend lead in Ho Chi Minh City, connecting software, leadership, AI, books, films, and everyday life. Preserve the approved ivory/charcoal/terracotta palette and restrained motion.

## Why the first version needed more work

A two-column introduction, a stock desk photograph, and repeated section rows met the structure but did not establish a recognizable identity. Space alone did not create an editorial system. This revision uses a consistent idea: the relationship between the main text and its margins, reflecting both work and what surrounds it.

## Reference study

The Codrops portfolio index and these author-written case studies were reviewed. Live-site text was also inspected for Brandon, Jackie, and Corentin. Direct Codrops page opening intermittently returned 403; indexed article content was available. Visual claims here are based on the authors' documented decisions, not an assertion that every live interaction was tested.

| Reference | Useful principle | Adaptation for Tam | Deliberately excluded |
| --- | --- | --- | --- |
| [Brandon Yasin / Codrops](https://tympanus.net/codrops/2026/11/04/brandon-yasin-portfolio/) · [Live site](https://brandonyasin.com/) | Editorial restraint; motion informed by the physical qualities of print | A publication masthead, colophon, and small annotation reveal | Magazine-cover page navigation, carousel, preloader, time-driven color changes, clock |
| [Jackie Zhang / Codrops](https://tympanus.net/codrops/2026/03/20/jackie-zhangs-portfolio-from-chasing-references-to-finding-direction/) · [Live site](https://jackiezhang.co.za/) | A coherent personal concept is more useful than translating someone else's visual style | A single text/margin idea connecting layout, photography, and writing | His doodles, torn-paper aesthetic, scroll-driven card flips, and scrapbook composition |
| [Corentin Bernadou / Codrops](https://tympanus.net/codrops/2026/03/05/inside-corentin-bernadous-portfolio-swiss-inspired-layouts-webgl-geometry-and-thoughtful-motion/) · [Live site](https://corentinbernadou.com/) | Editorial grid discipline, typographic hierarchy, purposeful detail | Asymmetric columns, aligned section rules, numbered subject index | WebGL geometry, interactive rulers, custom cursor, orange/black art direction |
| [Mike van der Sanden / Codrops](https://tympanus.net/codrops/2025/09/17/the-making-of-a-personal-project-platform-a-portfolio-that-grew-out-of-process-and-play/) | A personal platform can evolve alongside its author's interests | A future writing index that honestly starts with subjects rather than fabricated output | Project masonry, creative-code tools, archive density, and his logomark |

Additional screening: [Bisous](https://tympanus.net/codrops/2026/06/29/inside-bisous-designing-an-editorial-experience-for-cinematic-cgi/) informed the value of varied editorial rhythm, but its cinematic production focus does not fit a writing-first personal site. [Troa 25](https://tympanus.net/codrops/2025/03/28/case-study-troa-25-folio/) reinforced attention to lightweight implementation; its agency identity and showcase structure were not adopted.

## Original direction

**Between the lines** is a proposed publication identity, not an assertion about an existing brand or essay. It connects the confirmed subject matter with an actual design system:

1. The name is the cover. An oversized Instrument Serif masthead gives the page an identity before any stock imagery.
2. Margins have a job. Side notes orient the reader while the main column carries the content.
3. Place supplies context. A credited Ho Chi Minh City photograph replaces the generic desk hero. It is presented as a reference image, never as Tam's own photo.
4. The writing index is typographic. Four subject rows open native disclosures, introducing the editorial range without fake essay titles, dates, or links.
5. About changes the rhythm. A staggered greeting and reserved portrait space sit beside a narrower introduction.
6. The closing is a designed spread. Three offset lines conclude the work/life idea without adding an unrelated call to action.

## Motion and access

One signature interaction: the city postcard reveals a paper-like margin note on hover, keyboard focus, or explicit toggle. It uses a short opacity/offset transition, not a 3D scene. Native details elements expose the subject descriptions with Enter/Space. The page has a skip link, visible focus, meaningful alt text, reduced-motion support, and a readable no-JavaScript path.

There is no smooth-scroll library, intercepted wheel/touch handling, heavy parallax, dynamic theme, or compulsory preloader. A custom cursor was added later; see the terminal layer below. All font and image assets are local. Smaller screens rearrange the spreads rather than scaling the entire desktop layout down.

## The terminal layer (added 6 November 2026)

The print publication gains a machine layer: reading content stays serif on paper, while everything meta (labels, numbers, status, footer, shortcuts) is set in JetBrains Mono and behaves like a terminal. Full plan and decisions: [PLAN-MOTION.md](PLAN-MOTION.md).

- **Typing.** Only the masthead tagline types on its own, on every load, and only while the tab is visible. Section labels type when first scrolled into view; a subject's status line types when the reader opens it. Headings and body copy never type. The full text stays in the HTML and in a visually hidden span, so screen readers hear the sentence once, not letter by letter.
- **Scroll.** Below-the-fold blocks fade in once via `IntersectionObserver`; the nav marks the section in view; the sticky header loses its top padding by scrolling it away, with no layout shift. The reading-progress bar and the photo drift use CSS scroll-driven animation inside `@supports`, so unsupported browsers simply omit them. No `scroll` or `resize` listener exists.
- **Keyboard.** `1` `2` `j` `k` `t` `g` `?`, ignored inside form fields and with modifiers. `?` opens a native `<dialog>`. `g` toggles an 8px baseline grid.
- **Cursor.** A terminal caret that changes with its target: a blinking block by default, a thin bar over text, a rounded frame with a mono verb over controls (`jump`, `open`, `close`, `ext ↗`), and a crosshair with live x / y coordinates over photos. Mouse and fine pointers only; touch, pen and forced-colors users keep the native cursor, and an open dialog hands the native cursor back.
- **Hover effects.** Each matches its subject, plays once per hover, never loops, and uses no colour outside the Night palette. The night photo's signal "locks": two slices jump sideways for a quarter second, then the photo settles slightly more saturated under faint scanlines while the margin note tunes in. The portrait, a person rather than a scene, rests as a pre-scan silhouette: accent scan lines masked by the photo's own alpha channel, so no second image exists. On hover a scan line sweeps down and the face is revealed exactly beneath it, the viewfinder marks lock on, and a mono readout types; leaving plays the same sweep in reverse at the same speed, from wherever it had reached. Touch, no-JS and reduced-motion views keep the face reachable (touch and no-JS never hide it). On the masthead, while hovered, the name loops: backspace 2–7 characters at random, retype behind a solid accent caret, rest about a second on the full name. Leaving mid-way stops on the partial name with the caret blinking like a waiting prompt, and the next hover picks up from there. The h1 keeps its size throughout and screen readers always get the full name. Topic categories decode from noise. Assistive tech always reads the real text.
- **Rejected: red/cyan glitch.** An RGB channel split was tried on the photo and the name and removed. Its pink and cyan sat outside the palette and read as the "hacker portfolio" cliché this plan set out to avoid.
- **Exceptions to "no looping animation".** The caret blinks only while typing and fades out within about two seconds of finishing; the brand-mark caret blinks three times and stops.
- **Fallbacks.** Without JavaScript, `html.no-js` keeps every element visible and the shortcut hint hidden. With reduced motion, text appears at once, nothing fades in, carets are removed, the photo stays still and no glitch, scan or decode plays (the custom cursor stays, since it only follows the pointer); the progress bar remains because it tracks position, not time.

## Content boundaries

The supplied opening copy is retained as a draft. Proposed supporting copy stays within the supplied identity and interests. There are no invented achievements, clients, testimonials, essay publications, email addresses, or social profiles. The portrait is Tam's own photograph. Missing contact content remains explicit.
