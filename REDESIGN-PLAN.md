# REDESIGN-PLAN.md · "Signature" front-end redesign

**Author:** planning agent, 2026-12-14. **Executors:** implementation agents (one or several).
**Read first, in this order:** AGENTS.md → ARCHITECTURE.md → this file. Where this plan and AGENTS.md disagree, AGENTS.md wins. Stop and ask the owner.

---

## 0. The brief in one paragraph

Rebuild the public site's look and feel so it stands with apple.com, samsung.com and the best product sites. Build on what exists; do not start over. The new look is called **Signature**. The owner can configure it from the admin: palette, hero style, section order, visibility, variants, tones, the rays motif, navigation style and density. The current look stays as **Classic**, selectable, so the owner can roll back with one switch until they sign off. Calm, precise and simple, and fast on a mid-range Android phone on Kenyan mobile data. Every child-safety and consent rule holds.

### What "premium" means here (the quality bar every task is judged against)
Apple- and Samsung-class sites share eight traits. Each one maps to a concrete rule in this plan:

| Trait | Rule in this plan |
|---|---|
| Typography is the hero | One tight fluid type scale (§3.2), huge display sizes, negative tracking, `text-wrap: balance`, no orphans |
| Ruthless whitespace | 4 px spacing scale, section padding 80–160 px, one idea per screen |
| Restraint in colour | Neutral canvas, ONE brand colour, gold reserved for "Give", flat surfaces (§3.1) |
| Full-bleed rhythm | Sections alternate tones (light / tint / dark / brand) like stacked tiles (§3.4) |
| Motion explains, never decorates | Scroll-linked reveals, pinned storytelling, counters. All scaled by the 4 motion levels, all fine in Still (§3.6) |
| Nothing looks unfinished | No dashed empty boxes, no "will appear here" placeholders and no "0" counters in public. Designed empty states (§4.0) |
| Fewer, better controls | The header goes from 8 icon buttons to 2 (Comfort and Give). Everything else is one tap deeper (§4.1) |
| Instant | LCP < 2.0 s on a mid-range phone over 4G, CLS < 0.05, INP < 200 ms (§6) |

---

## 1. Starting point (what was measured on 2026-12-14)

Screenshots were taken at 1440 and 390 px in local mode (no database, no photos). Here is what is wrong today, in order of how much it costs the look:

1. **Hero with no photo shows a dashed empty frame with the org name in it** (desktop right half; on phone it pushes the frame below the fold). This is the single biggest "unfinished" signal. Photos of children will often be missing because of consent, so the no-photo state IS the main state, and it must be designed.
2. **The header has 8 controls** (share, accessibility, language, a 3-way theme pill, admin, Give, burger) next to 5 links. On a 390 px phone it shows 5 round buttons and no wordmark.
3. **Content that depends on reveal is invisible without scrolling.** Impact counters are written as `0` in the markup (`app.js` ~L647), so no-JS, print, search engines and full-page captures see "0 Meals a month". Section titles in the impact band were also invisible in a full-page capture.
4. **The public site shows empty states:** "Stories: Consented stories will appear here…", "Our programmes" rendered as an input-like box, a "Not today?" reminder card floating in empty space.
5. **Six stacked stylesheets** (`styles.css`, `site.css`, `admin2/3.css`, `redesign.css`, `v14.css`), 48 `!important` rules, and display type that changes with each module. There is no single type or spacing scale.
6. **The page is about 13,900 px long** at 1440 px. Story chapters alone take 3,780 px, and many sections share the same visual weight, so nothing leads.
7. The cream (#F5EFE4) canvas and the heavy Bricolage 800 read "friendly template", not "flagship". Fine as an option, wrong as the only voice.

What is already good and must be kept: the module architecture, the motion levels, the shape (morph) system, the consent pipeline, synthesised sound, view transitions, the toast family (v14), the leave-quickly logic, the 4 landing paths, scroll-pinned chapters, the mega menu with programme visual, and the back-to-top square with its progress edge.

---

## 2. Architecture of the redesign

### 2.1 Two design systems, one switch
- New look state: `S.look.design` (object, language independent), read through `MT.design()`, written through `MT.setDesign(path, value)`.
  - `MT.setDesign` lives in `modules/sig/core.js` and calls `MT.setLook('design', next)`. It ALSO records History and the Activity log (`MT.logAct('Design: <label>')`), because rule 4 requires every change to be visible and logged. `setLook` alone does not log today. Do not write `S.look` directly.
- `MT.applyLook()` already writes `<html data-*>`. Extend it, through a hook in `sig/core.js` and NOT by growing `app.js`: `MT.on('look:applied', …)`. Add a single `emit('look:applied')` line at the end of `applyLook()` in `app.js`. That is the only `app.js` change in this file. It writes `data-design="signature|classic"`, `data-density`, `data-palette`, `data-nav`, `data-rays`.
- **Default:** `signature` for a fresh install AND for existing data once the owner signs off. Until then the migration rule is: if `S.look.design` is missing, use `signature` (the owner asked for this redesign). Classic stays one switch away (Admin > Identity > Design).
- "Reset the appearance" (existing) must also reset `S.look.design` to the Signature defaults. Find the reset in `admin-modules/` (`grep -rn "Reset the appearance"`).

### 2.2 Section registry (the part that makes reorder and variants possible)
Today `renderSite()` in `app.js` (L594–682) concatenates sections in a fixed order with `fill('after:x')` slots. Change it to an **ordered list of named parts**. This is infrastructure (the store and registry already live in `app.js`), not feature code:

```
parts = [ ['hero', html], ['slot:after:hero:landing', html], ['mission', html], … ]
```
1. Every core section becomes a part with its existing id: `hero, mission, programmes, impact, give, gallery, voices, videos, stories, how, visit, share`.
2. `MT.slot(name, fn, order, id)`: add an optional 4th `id`. Give every existing slot registration a stable id (list below). A slot with no id follows its anchor and cannot be moved on its own.
3. New registry calls on `MT` (in `app.js`, next to `slot`):
   - `MT.sectionMeta(id, { label:{en,sw}, lock:bool, group:'media'|null })` gives the human name for the Page layout admin; `lock` means it cannot be hidden.
   - `MT.renderer(id, fn)`: when `design === 'signature'` and a renderer exists for `id`, the part's HTML becomes `fn(ctx, classicHtml)`. Classic markup is never edited, so Classic stays pixel-identical.
4. Order resolution (pure function, unit-test it in the harness): saved order `S.look.design.sections.order` first; any id not in the saved list is placed after its default predecessor (so new modules appear sensibly); hidden ids (`sections.hide[id]`) are skipped unless locked; empty parts are skipped.
5. The `top` slot (Site notice) stays outside ordering, always first.
6. `modules/v14.js` builds the Photos/Videos hub by moving DOM after render. Keep that, but it must anchor the hub where `gallery` (or the first media part) lands in the resolved order, not at a fixed position. Treat `gallery, voices, videos, films, shorts` as `group:'media'`: they move as one unit in Page layout.

Stable ids for existing slots (keep the DOM ids exactly as they are today):
`landing` (landing.js, the 4 paths) · `ticker` (story.js) · `welcome` (retain.js after:hero) · `story` (story.js after:mission, includes `#pillars`) · `faq` · `polish` (polish.js after:give; inspect what it renders) · `remind` (retain.js) · `help` (help.js; LOCKED) · `volunteer` (help.js) · `blog` · `films`/`shorts` (media2.js after:videos, group media).

**Locked (never hideable, rule 13):** `help` (help lines). Leave quickly, the Privacy text and the consent rules are not sections and cannot be touched from Page layout at all. `give` is hidden only by the existing feature switch (Safety & controls); Page layout shows its state and links there. One source of truth.

### 2.3 The DOM contract: what JavaScript relies on (do NOT rename or remove)
A Signature renderer may change structure but must **keep these ids, classes and attributes**. Before changing any markup, run `grep -rn "<selector>" app.js modules admin-modules` to confirm nothing else depends on it.

- Header: `#hdr #navbar #brand #nav #navgive #mega #mgTrig [data-mi] #mgVis #burger #langbtn #langmenu #darkbtn #themepill #edge .progress #totop #topslot`
- Hero: `#top` (section id) · `#h1` with `.w > span` word spans and class `x` · `.frame` and focus vars `--fx --fy --fz` · hero slider markup from `heroFrame()`
- Mission: `#mtext .mw` · Story: `#story #sn #sk #st #sd #simg .sb #pillars`
- Programmes: `article[data-p]` with `data-track="prog"` → `openDlg` · `#dlg #dlgbody` · `MT.on('dialog:programme')`
- Counters: `.count[data-count][data-suffix][data-plain]`
- Give: whatever `modules/give.js` (`MT.giveHtml`) wires: read it fully first. Also `[data-track=donate|call]`
- Media: `.gal figure[data-src]` → `#lb #lbimg` · `.voice[data-id] .play` · `.video .vposter .vsoc [data-vsrc]` · `#films #shorts #videos #gallery #mhub`
- Comments: `#cform #cn #cm #cme #sig #sigclr #sige #cc #cce`
- Every `data-track`, `data-d`, `reveal`, `lift` attribute or class. ARTEN's `where()` reads section ids (`modules/arten-aware.js`).

### 2.4 Files (all new code goes in modules, per rule 12)
```
modules/sig/core.js     MT.design/setDesign, look:applied hook, tones, density, palette presets, rays motif generator,
                        carousel utility (MT.carousel), progressive counters, scroll-driven fallback (one IO), section bar
modules/sig/nav.js      header island/bar, Comfort popover consolidation, mega flyout, mobile sheet menu
modules/sig/hero.js     renderers: hero, landing, mission
modules/sig/work.js     renderers: story, programmes (+ programme sheet), impact
modules/sig/media.js    renderers/styling hooks: stories/voices, media hub, blog
modules/sig/act.js      renderers: give, remind, how, volunteer, help, faq, visit, share
modules/sig/foot.js     footer, notice, totop, leave-quickly skin hooks
css/sig-base.css        tokens, palettes, type, layout, tones, components (buttons, links, cards, chips, segmented, accordion, sheet, carousel)
css/sig-nav.css  css/sig-hero.css  css/sig-work.css  css/sig-media.css  css/sig-act.css  css/sig-foot.css  css/sig-motion.css
admin-modules/design.js Identity > Design page
admin-modules/layout.js Website > Page layout page
tools/shoot.js          dev-only visual harness (like tools/serve.js; never loaded by the site)
```
- One file per area so several workers can run in parallel without merge conflicts (see §8).
- Load order in `index.html`: the sig CSS files AFTER `css/v14.css`, base first and motion last. The sig JS after `modules/exitfx.js` and before `admin.js`: `core` first, then the rest. Admin modules before `shell.js` (ARCHITECTURE §1).
- Add every file to `SHELL` in `sw.js` and bump `CACHE_NAME` (`miale-shell-v16`, then +1 per shipped phase).

### 2.5 CSS scoping rules (avoid a specificity war)
- Every Signature rule starts with `html[data-design=signature]`. Classic is never affected.
- No CSS nesting, no `@scope`, no `@layer`: the existing unlayered sheets would beat layered rules, and older Android WebViews matter. `:has()` only for progressive extras, never for layout that must work.
- Use the existing token names (`--bg --surface --surface-2 --ink --muted --line --line-strong --blue --accent --brown --shadow --focus`) so palettes, `S.col` custom colours, dark mode, high contrast and the 15 morphs keep working. New tokens are additive (§3).
- Where an existing `!important` blocks a Signature rule, do not answer with another `!important`. Narrow the original rule to `html:not([data-design=signature])`. List every such change in CHANGES.md.
- No gradients on brand surfaces (rule 3). Scrims over photos are a flat `rgba` layer or a solid caption panel, never `linear-gradient`.

---

## 3. Design system: Signature tokens and components

All values are exact. Executors must not "eyeball" alternatives.

### 3.1 Palettes (flat; selectable in Design; `S.col` custom colours still override)
| Token | **Porcelain** (Signature default, light) | **Midnight** (Signature dark) | **Mangrove** (current, kept) |
|---|---|---|---|
| `--bg` | `#FFFFFF` | `#000000` | `#F5EFE4` |
| `--surface` | `#FFFFFF` | `#161617` | `#FFFDF8` |
| `--surface-2` (tint tone) | `#F5F5F7` | `#1D1D1F` | `#EFE7D6` |
| `--ink` | `#1D1D1F` | `#F5F5F7` | `#1C2433` |
| `--muted` | `#6E6E73` | `#A1A1A6` | `#5B6375` |
| `--line` | `#D2D2D7` | `#424245` | `#E2D8C5` |
| `--blue` (brand) | `#0B6B6F` | `#4FB8BD` | `#0B6B6F` |
| `--accent` (Give only) | `#E0A526` | `#F0B93A` | `#E0A526` |
| `--brown` (safety/alerts) | `#A8402C` | `#E27A62` | `#A8402C` |
| `--sig-dark` (dark tone bg) | `#0B0B0C` | `#0B0B0C` | `#14201F` |

- Light/dark/system follows the existing theme switch: Porcelain is light and Midnight is dark for the "Porcelain" preset; Mangrove keeps its current dark values.
- **Contrast law:** gold is never text on a light surface (it fails); gold is a fill with `--accent-ink` text. Muted text ≥ 4.5:1 on its tone. Teal on white = 6.4:1 ✓. Executors verify every tone and text pair with the contrast script in §7.
- `theme-color` meta follows the tone of the section in view (core.js), so the phone's status bar blends in. Light: `--bg`, dark tone: `--sig-dark`.

### 3.2 Type
- New FONTS entry **`signature`**: display and text both **Inter** (local `fonts/inter-latin-wght-normal.woff2`), with editorial accents from **Instrument Serif** (local; only the upright 400 face ships, so never set `font-style: italic` on it, which would make the browser fake an italic). Add it to `FONTS` in `app.js` (a data line, not feature code) and make it the Signature default font. The owner can still pick any of the 7.
- Preload only the fonts actually used by the chosen pairing. Today `index.html` always preloads Bricolage and Figtree. Make `core.js` swap the `<link rel=preload>` hints at runtime, and ship `index.html` with Inter preloaded. Add `size-adjust`, `ascent-override` and `descent-override` metric fallbacks in `fonts/fonts.css` for Inter vs `system-ui`, so the font swap causes no layout shift.
- Scale (`rem`, all multiplied by the existing `--size`; tracking in `em`):

| Role | Size | Line | Tracking | Weight |
|---|---|---|---|---|
| Display XL (hero h1) | `clamp(2.75rem, 1.2rem + 6.2vw, 6.5rem)` | 1.02 | -0.045 | 700 |
| Display L (section title) | `clamp(2.25rem, 1.4rem + 3.6vw, 4.5rem)` | 1.05 | -0.035 | 700 |
| Display M (sub-headline, big stats label) | `clamp(1.75rem, 1.3rem + 1.8vw, 2.75rem)` | 1.1 | -0.025 | 650 |
| Eyebrow (sentence case, `--blue`; Apple-style, NOT uppercase) | `clamp(1.0625rem, 1rem + .3vw, 1.25rem)` | 1.3 | -0.01 | 600 |
| Title (card) | `1.375rem` | 1.2 | -0.015 | 650 |
| Lead | `clamp(1.125rem, 1rem + .5vw, 1.375rem)` | 1.5 | -0.005 | 450 |
| Body | `1.0625rem` | 1.6 | 0 | 400 |
| Small / caption | `.875rem` | 1.45 | 0 | 500 |
| Stat numeral | `clamp(3rem, 2rem + 5vw, 6rem)` | 1 | -0.04 | 700, `tabular-nums` |

- Headings: `text-wrap: balance`. Paragraphs: `text-wrap: pretty`. Measure: body ≤ 66ch, display ≤ 18ch, lead ≤ 40ch.
- Kiswahili runs ~25 % longer: every heading must be checked in `sw` at 320 px with no overflow and no hyphen breaks inside words.
- The one serif accent: a heading may wrap ONE phrase in `<em class="sig-em">` (Instrument Serif upright 400, `--blue`, `letter-spacing: -0.01em`; it reads as an editorial accent against Inter 700). Only where the owner's copy is set (no new copy). Design toggle "Editorial accents", default on.

### 3.3 Space, grid, radius, elevation
- Spacing scale (px): `4 8 12 16 24 32 48 64 96 128 160` as `--s1…--s11`. **Density** multiplies the section padding only: Airy 1.2 · Balanced 1 (default) · Compact 0.8 → `--dens`.
- Section padding block: `calc(clamp(80px, 11vw, 160px) * var(--dens))`.
- Containers: `--w-text: 980px` (reading and headlines, Apple's measure) · `--w-wide: 1280px` (grids) · full-bleed tiles. Gutters `clamp(20px, 5vw, 64px)`.
- Tiles: full-bleed sections sit inside a `12px` inset with `--sig-r-tile: 28px` corners on ≥ 1024 px (Apple home-page tile grid); edge to edge with no radius below 1024 px.
- Radius: from the morph tokens (`--m-r`, `--m-btn-r`) so the shape styles still apply. Add a 16th morph **`studio`** (default for Signature): `--m-bg: var(--surface-2)` on light tones and `var(--surface)` on tint tones; `--m-bd: 0`; `--m-r: 28px`; `--m-sh: none`; `--m-btn-r: 999px`; `--m-ibtn-r: 50%`. Register it in `MORPHS` (app.js data), with its description in the admin. Update the "15 shapes" wording in AGENTS.md and ARCHITECTURE.md to 16.
- Elevation: Signature uses no shadows on tiles. Overlays (popover, sheet, mega) use exactly one shadow: `0 30px 60px -20px rgb(0 0 0 / .25)`.

### 3.4 Tones (section backgrounds, the "stacked tiles" rhythm)
`data-tone="light|tint|dark|brand"` on each section wrapper. Each tone resets the tokens locally (`--bg --ink --muted --line --surface`), so components inside need no changes.
- light: `--bg` · tint: `--surface-2` · dark: `--sig-dark`, ink `#F5F5F7`, muted `#A1A1A6`, buttons inverted · brand: flat `--blue`, ink `--blue-ink`, gold stays gold.
- Default tone map (owner can change per section in Page layout): hero light (dark when a photo is shown) · landing light · mission light · story tint · programmes light · impact **dark** · media dark · stories/voices light · give tint · how light · help **tint, locked to a tone with ≥ 7:1 contrast** · volunteer brand · faq light · blog light · visit tint · share light · footer tint.
- Never put two neighbouring sections in the same non-light tone. `core.js` auto-shifts a clash to `light` and the admin shows why.

### 3.5 Components (one implementation each, in `sig-base.css` and `core.js`)
1. **Buttons:** Primary (filled pill, `--blue`; the Give variant is `--accent` with `--accent-ink`) · Secondary (1.5 px outline) · **Text link with chevron** ("Learn more ›"; the chevron moves 3 px on hover × `--mo`). Height 48 (44 min) · padding 0 24 · font 1.0625rem/600. Press: `scale(.97)` × `--mo`. Focus: 3 px `--focus` ring, 3 px offset, always visible on keyboard focus.
2. **Section header:** eyebrow (optional) → Display L title → lead → optional link row. Centre-aligned by default, left in "split" variants. Spacing: eyebrow→title 12, title→lead 20, lead→content 56.
3. **Tile card:** `studio` morph surface, 28 px radius, padding `clamp(24px,3vw,40px)`. Media on top with an `aspect-ratio` box (no CLS). Hover: image `scale(1.03)` over .9 s `--out`; the card itself does not lift in Signature.
4. **Carousel (`MT.carousel(el, opts)`):** native `scroll-snap-type: x mandatory`, prev/next buttons (44 px circles; disabled at the ends), keyboard ←/→ when focused, `aria-roledescription="carousel"`, each slide `role="group" aria-label="2 of 6"`, dots optional, edge padding aligned to the container. No autoplay, ever, except the existing hero slider, which already obeys Still. Sound: `select` on snap change (ux.js event, no new files).
5. **Segmented control:** for give amounts and the comfort settings. A radio group under the hood, with a sliding thumb (transition × `--mo`; instant in Still).
6. **Accordion (FAQ):** native `<details>`, full-width rows separated by 1 px `--line`, a "+" that rotates 45° into "×". Height animation with `interpolate-size: allow-keywords` + `::details-content` where supported; instant elsewhere.
7. **Sheet:** the programme dialog, mobile menu and comfort popover on phones. Bottom sheet below 768 px (drag handle, swipe down to close, `inert` behind), centred modal above. Opens with a View Transition (`MT.vt`) that morphs from the tapped card's media (`view-transition-name` set on tap, cleared after).
8. **Stat:** numeral (stat scale) + label (body, muted) + optional source (small). The final value is in the markup; the count-up is enhancement only (§4.6).
9. **Rays motif (brand signature, see §4.2):** `MT.rays(el, {n, color, mode})` builds an inline SVG of thin, flat strokes radiating from a point (Miale ya Tumaini = "rays of hope"). Stroke width 1.25, `currentColor`, opacity ≤ .14 behind text. Rich: strokes draw in with `stroke-dashoffset` over 1.6 s, staggered 30 ms. Max: adds a 120 s slow rotation. Subtle: fade only. Still: static.

### 3.6 Motion (all multiplied by the existing `--mo --mb --mdur`; Still = none; reduced-motion device = Still)
- Easing: the existing `--out` for everything. `--spring` only for the press and release of buttons.
- **Reveal:** content is visible by default. JS adds `html.sig-io` only once the IntersectionObserver is running. Only then does `.reveal:not(.shown)` hide (opacity 0, `translateY(24px × --mo)`, no blur in Signature: blur is expensive on low-end phones). This fixes the invisible-content bug from §1.3. Where `animation-timeline: view()` is supported (`@supports`), use the CSS scroll-driven version and skip the JS observer for that element.
- **Scroll-linked effects** (Rich and Max only): the hero media scales 1 → 1.06 and the scrim deepens as you scroll out. The mission words fill from `--muted` to `--ink` as they pass the centre (the existing `.mw` spans). The story chapter image cross-fades. All are CSS scroll timelines first, with a single rAF-throttled passive scroll handler in `core.js` as the fallback. No more than one scroll listener for the whole Signature layer.
- **Durations:** micro 160 ms · UI 280 ms · section entrance 700 ms · stagger 60 ms (cap 6 items).
- **Never:** parallax on text, cursor followers, scroll-jacking, autoplaying video with sound, or entrance animations on the help lines or Leave quickly.

---

## 4. Section-by-section specification (public site)

For every section, the executor delivers: renderer (where markup changes) or CSS-only restyle; light, tint and dark tones; Still version; 320, 390, 768, 1024, 1440 and 1920 px; en and sw; with and without photos. "Variant" values are stored in `S.look.design.sections.variant[id]`.

### 4.0 Designed empty states (applies everywhere)
- No public placeholder text, dashed frames or "0" values. A section with no content is skipped by the registry (`stories` with no consented stories, `blog` with no live post, media with nothing allowed).
- Admin preview shows a subtle "Hidden on the site until …" ribbon instead (admin only; check `MT.IS_PREVIEW`).
- Hero, programme cards and pillar chapters have a **no-photo design** (below) that looks intentional, never like a missing image.

### 4.1 Navigation (`modules/sig/nav.js`, `css/sig-nav.css`)
Keep the decisions already taken (AGENTS.md): floating navbar, mega menu for "Our work" with the programme under the pointer in the 4th column, the top edge line as the reveal cue, the back-to-top square with its progress edge.
- **Design option `nav.style`:** `island` (default; floating, refined) or `bar` (full width, Apple global-nav style).
- Height 56 desktop / 52 phone. Brand: logo 28 px + wordmark (wordmark visible at ALL widths ≥ 340 px; it is hidden today on phone). Links 0.9375rem/500, ≥ 44 px targets.
- Glass on: `color-mix(in srgb, var(--bg) 72%, transparent)` + `backdrop-filter: saturate(180%) blur(20px)`. Glass off: solid `--bg` + 1 px `--line` bottom.
- **Right side reduced to two controls:** `Give` (small gold pill) + **Comfort** (the existing accessibility button `#a11ybtn`, made the single settings entry point). The Comfort popover (comfort.js) gains, in Signature: Language (segmented EN | SW, calls `MT.setLang`), Theme (segmented Light | Dark | Auto, reuses `MT.themeSeg` logic and `MT.applyTheme`), then the existing motion, text size and contrast, then Share (calls the existing share action from v14). The original `#langbtn #darkbtn #themepill` and the header share button stay in the DOM (JS depends on them) but are visually hidden in Signature with `.sr-only`-safe hiding (`display:none` is fine for buttons whose function moved).
- **Admin button:** option `nav.admin` (default **off** in Signature: the footer "Admin" link `#footadmin` remains). The admin route `#/admin` is unchanged. This is not a login wall; rule 11 is untouched.
- **Mega flyout:** opens full width below the bar. The page behind dims with a flat `rgb(0 0 0 / .32)` layer (glass on: plus a 12 px blur). 4 columns, kept: programmes list · explore · take part · programme visual (consent-aware through `MT.imgUrl`, icon fallback on a `--surface-2` tile). Entrance: 280 ms; links stagger 20 ms. Esc closes and returns focus to `#mgTrig`. Touch: open on tap (kept).
- **Mobile menu:** a full-screen sheet. Links at Display M size, staggered in. Below the links: Give button, Comfort controls inline, then the help-lines strip (the same verified-gated data as help.js). Focus trapped, `inert` on `#main`, Esc and swipe-down close.
- **Section bar** (option `nav.sectionBar`, default on, ≥ 768 px only): after scrolling past the hero, a slim 44 px sticky sub-bar under the (tucked) navbar shows the org name · section links with the current one underlined · `Give` on the right (Apple product-page local nav). Built from the resolved section order and hidden sections; reuses the `#mhub` jump logic pattern. Still: no slide, it simply appears.
- **Leave quickly:** restyle to Signature tokens ONLY. Size, position, behaviour, timers and the one-tap exit stay exactly as in `modules/exitfx.js`. High-contrast solid `--ink` on `--bg` pill, never translucent, never under any overlay (`z-index` above sheets). Tap target ≥ 48 px.
- **Back to top:** the square with its thin progress edge is kept. Signature skin: 44 px, `--m-ibtn-r` ignored (it stays square with a 12 px radius), progress edge in `--blue`.

### 4.2 Hero (`sig/hero.js`, `css/sig-hero.css`)
Variants (Design > Hero): `cinematic` (default when an allowed hero photo or slider exists) · `type` (default when none) · `split` (photo right, the current layout, refined).
- **cinematic:** full-bleed photo filling `min(100svh, 980px)` (height option: Full 100svh / Tall 85svh / Compact 70svh), with the focus point and zoom from the existing `--fx --fy --fz`. Content bottom-left on desktop and bottom on phone: eyebrow (the brand tag `B.tag`) → h1 (Display XL, `#h1` word spans kept) → lead → buttons [Give today] [See our programmes ›]. Legibility: a flat scrim `rgb(0 0 0 / var(--scrim, .38))`; the owner adjusts it with a 0–60 % slider. White text. Contrast is checked live in the admin, which warns below 4.5:1 against the scrim colour.
- **type** (the no-photo state, the most common): light tone, centred. The **rays motif** radiates from just above the h1 (`--blue` at .12 opacity, 48 rays). Then h1 Display XL centred, max 14ch. Then lead, the two buttons, and below them the 3 figures as a quiet stat row (option `hero.figs`, default on here; off in cinematic, where figures move to Impact). Nothing dashed, nothing empty.
- **split:** the current layout with Signature type, and the frame uses the `--m-r` radius. With no photo it falls back to `type` automatically.
- Slider (existing `heroFrame` and `MT.heroGo`): keep the timing and the Still rule (first slide only). Signature adds a small pause/play control (WCAG 2.2.2) and progress pips.
- LCP: the hero image has `fetchpriority="high"`, `decoding="async"`, and explicit `width` and `height`.

### 4.3 Landing paths ("What would you like to do?", landing.js)
4 tiles in a row on ≥ 1024 px, 2 × 2 on ≥ 600 px, a stack on phone. Each tile: the existing local SVG icon at 40 px → title (Title) → one line (muted) → chevron ›. Whole-tile link. "Get help" uses `--brown` icon colour and links to `#help`. It is always present and never hideable, because it is a safety path.

### 4.4 Ticker (story.js)
Design option `ticker`, **default off in Signature** (decorative). When on: thin, `--muted`, 1rem, and paused for Still and on hover.

### 4.5 Mission (`#mission`)
Display L, centred, max 22ch. The words fill from `--muted` to `--ink` as they cross the viewport centre (Rich/Max: scroll-linked; Subtle: a single fade; Still: plain ink). The "Next" hint is removed in Signature.

### 4.6 Story chapters / pillars (`#story`, `#pillars`)
The owner has confirmed that programme areas (pillars and programmes) **will have photos**. Design photo-first; the no-photo tile is only the fallback for a photo hidden by consent, expired consent, the panic switch, or trash.
- Rich/Max: the pinned chapter keeps its mechanism but changes its proportions. Total height `n × 80vh` (was ~n × 100vh+, 3,780 px). Layout: a big chapter numeral (stat scale, `--blue`) and text on the left; the **pillar photo is the dominant element on the right**, a 4:5 tile at ≥ 55 % of the row width, focus point applied. Chapters cross-fade photos (Rich) or crossfade + scale 1.04 → 1 (Max). The next chapter's photo is preloaded when the current one is in view. Fallback (no allowed photo): a `--surface-2` tile with the pillar icon at 96 px in `--blue` and the rays motif. A 2 px progress rail.
- Phone: the photo goes on top, full width at 4:5, then the text.
- Subtle/Still: the `#pillars` grid (2 × 2 tiles), already switched by `story.js`. Restyle it as photo-topped tile cards.

### 4.7 Programmes (`#programmes`)
Photo-first. Variants: `gallery` (default; Apple "Get to know" horizontal carousel) · `bento` (current grid, refined; the first card spans 2 columns as a feature tile) · `list` (text rows with a 64 px square thumbnail and chevrons).
- Gallery: cards 340 × 480 (phone: 82vw × 4:5). **The photo fills the whole card** (cover, focus point from the programme photo, image `scale(1.03)` on hover). Title + one line + "Learn more ›" sit on a solid caption panel at the bottom (`--surface` at 100 %, never a gradient scrim; or a flat `rgb(0 0 0 / .45)` band with white text, owner option "Card caption: Panel | Over photo"). `MT.carousel`. Keep `article[data-p]` and its tracking.
- Fallback per card (photo not allowed): a flat colour block cycling `--blue`, `--surface-2` and `--sig-dark`, with a 64 px icon, same size and caption, so a mixed row still looks deliberate.
- Photos come ONLY through `MT.imgUrl(p.img, '')` (consent-aware). Programme photos are set in the existing admin flow (`admin-modules/control.js`, `progImg`) and pillar photos via `p.img` in story.js. Do not add another upload path.
- **Programme sheet** (`#dlg`): the §3.5 sheet. A full-bleed 16:9 photo on top (same image, same focus point; view-transition morph from the card photo), then title Display M, body, then the `dialog:programme` hook content (other modules add buttons there; keep the hook), then Give and Close. Use a swipe-down close on phone.
- **Mega menu visual:** the 4th column shows the hovered programme's photo at 4:5 with its title under it. It already uses `MT.imgUrl`; restyle it to the tile radius.
- **One upload, three crops:** card 4:5, sheet 16:9, mega 4:5, all driven by the one focus point. In the admin programme-photo row (control.js), add a small 3-crop preview so staff see all three before saving (P8). Recommended upload: ≥ 1600 px on the long side; the existing `MT.shrink` keeps file size down. Add a short section to UPLOAD-GUIDE.md: "Programme photos: landscape or portrait both work; put the subject near the centre; no front-facing faces of protected children (rule 2)".
- Performance: card photos `loading="lazy"` except the first two visible; explicit `width`/`height`; `sizes` that match the card width.

### 4.8 Impact (`#impact`)
Dark tone, full-bleed tile. Section header in white. A 3-up stat grid (1 column on phone) with no card chrome: big numerals, labels, and sources in small muted text.
- **Fix:** render the final value in the markup (`17,000+`). The count-up starts from 0 only when the stat enters view with motion ≠ Still; screen readers get the final value via `aria-label` from the start. This change goes in the Signature renderer; also fix the Classic markup in `app.js` L647 (a bug fix, allowed).

### 4.9 Stories (testimonials + approved comments) and Voices (audio)
- Stories: big quote typography (Display M, serif accent when editorial accents are on), one quote per slide in a carousel, with name and role in small text. A section with no stories is skipped (§4.0).
- Voices: a list of minimal players. 48 px round play button, title, speaker, language chip, a thin progress bar with a scrubber (keyboard ←/→ ±5 s), and duration in tabular numbers. Speaker photo through the existing `spkHtml` (consent-gated). Keep `.voice[data-id] .play`.

### 4.10 Media hub: photos, films, short clips, video links (v14.js, media2.js)
Dark tone for the whole hub, so it reads as one cinematic band.
- Jump bar `#mhub`: a segmented control style, sticky inside the band.
- Photos: a uniform 3-column grid (2 on phone) with `aspect-ratio: 4/5`, `object-fit: cover`, and focus points where set. The lightbox `#lb` gets swipe, ←/→, a counter, and close. The list comes ONLY from `visibleGal()` / `MT.imgAllowed` (rule; never another path).
- Films: a 16:9 poster tile with a 72 px play button (gold fill), and the title under it. The player still loads only on play.
- Shorts: keep the vertical feed. Signature skin: 28 px radius frame and tokenised action buttons.
- Social video cards (TikTok/IG/FB): keep tap-to-load and the "Open on …" link (rule from batch 2).

### 4.11 Give (`#give`, give.js), the conversion moment
A tint tone and a 2-column "checkout" composition on ≥ 1024 px:
- Left: Display L headline (`GV` copy), lead, and the donate photo when allowed. With no photo, a brand-tone tile with the rays motif in gold at .2 opacity.
- Right, as a stepped panel (keep give.js's steps and IDs; restyle): **1 Amount** (segmented chips + an "Other" field with `inputmode="numeric"`) → **2 Send by M-Pesa** (paybill or till and the account shown large, each with a Copy button using `MT.copy`, plus the phone numbers) → **3 "I have sent it"** (the existing recording). The step indicator is a 3-segment bar. Nothing is processed on the site (decision kept), so say so in one muted line, using the existing copy only.
- Mobile **give bar** (`.givebar`, existing if present; otherwise added in act.js): a 56 px sticky bottom bar with a gold button after the hero, hidden while `#give` is in view, and it respects the `giving` feature switch. It must not cover Leave quickly or ARTEN: offset them.
- "Not today?" remind (retain.js): a single quiet line under the give panel ("Remind me: Tomorrow · In a week · In a month" as text links), not a floating card.

### 4.12 How we work (`#how`)
3 steps as large numerals (`01 02 03`, stat scale, `--line-strong` colour), each with a title and a line. On desktop, connected by a 1 px line. No card chrome.

### 4.13 Help lines (`#help`, help.js): LOCKED, safety
Tint tone at ≥ 7:1 contrast. Each line is a full-width row: name, what it is for, and a big tappable number (`tel:`), with the "verified" gate unchanged. A `--brown` 4 px left edge. No entrance animation (it must be instantly readable). It appears in the footer strip as well (§4.17).

### 4.14 Volunteer (`#volunteer`)
Brand tone, full-bleed tile: a headline, one line, and a white button. Copy from help.js `H.vol*` only.

### 4.15 FAQ (`#faq`)
The §3.5 accordion with a centred section header. Max width `--w-text`.

### 4.16 Blog / News (`#blog`)
Lead post as a big 2-column tile (image left), then the rest in a 3-up carousel. Reading time in small text. Per-post links `#post-<id>` are unchanged.

### 4.17 Visit (`#visit`), Share and comments (`#share`), Footer
- Visit: 2 columns. Left: contact rows (phone, email, socials as 44 px circles; the director's number stays LAST, per the batch decision). Right: places with their pictures (`placeImg`) in 16:10 tiles, each with a "Open in Maps ›" link. The headquarters line stays.
- Share/comments: a light tone with the section header on the left and the form on the right. Inputs 52 px with 14 px radius, a floating label pattern (the label stays visible, never placeholder-only), the signature canvas framed as a tile, and the consent checkbox as a 24 px custom box. Keep every form id.
- **Footer (Apple-style):** (1) a **help-lines strip** at the top, a compact row of verified numbers (safety); (2) directory columns: Explore · Take part · Reach us · About (from existing nav and contact data); (3) a bottom bar with © text, Privacy (the existing dialog), language, a small "Admin" link `#footadmin`, and the "Powered by" credit (keep the details popover). Small text `.8125rem`, `--muted`, 1 px dividers.

### 4.18 Notice, toasts, offline and maintenance pages
- Site notice (`top` slot): a full-width 44 px strip with tone by severity, one line, and an optional link and dismiss.
- Toasts and banners: keep the v14 family (rule). Map them to Signature tokens only.
- `offline.html` and the maintenance page (`#maint`): Signature type, rays motif, help lines first. `offline.html` has no JS dependencies, so inline its minimal critical CSS (CSP allows `'unsafe-inline'` styles).

### 4.19 Print
`@media print`: tones collapse to white, nav, footer chrome, Leave quickly and ARTEN are hidden, counters show final values, and links print their URL. One test print-to-PDF via Playwright.

---

## 5. Admin: making it all configurable

### 5.1 New page: Identity > **Design** (`admin-modules/design.js`, split view with live preview)
Groups, each control previewing instantly through the existing iframe (`index.html?preview=1`):
1. **Look:** Design system (Signature | Classic, with a one-line explanation and "Classic is the previous look") · Palette (Porcelain | Midnight-first dark | Mangrove; swatches) · Editorial accents on/off · Density (Airy | Balanced | Compact).
2. **Hero:** Style (Cinematic | Type | Split, auto when there is no photo, explained) · Height · Scrim strength slider (with a live contrast readout: "Text contrast 6.2:1 ✓") · Show figures in the hero.
3. **Rays motif:** on/off · Density (24 | 48 | 72) · Colour (Brand | Gold | Ink).
4. **Navigation:** Style (Island | Bar) · Section bar on/off · Admin button in header on/off (with the note "The footer Admin link always stays").
5. **Ticker** on/off.
- Shapes & glass, Typography and Motion stay on their own pages (each page has one job, per the decision). Design links to them in one line.
- "Reset to Signature defaults" button (asks first, shows a backup restore point via the existing `MT.adm.snapshot`).

### 5.2 New page: Website > **Page layout** (`admin-modules/layout.js`)
- A list of every section in resolved order. Each row: drag handle + ↑/↓ buttons (keyboard accessible; drag is optional sugar) · name (`sectionMeta.label`) · visibility switch (locked rows show a lock and "Keeps families safe. Always shown.") · Variant select (where the section has variants) · Tone select (light/tint/dark/brand; clashes explained) · a status badge: "Hidden on the site: no live posts yet" for empty sections.
- Media rows (`group:'media'`) move together as one row "Photos & videos".
- Give row: shows the feature-switch state with "Change in Safety & controls ›".
- Selecting a row scrolls the preview iframe to that section (`iframe.contentWindow.document.getElementById(id).scrollIntoView()`; same origin) and outlines it in the preview for 1.2 s.
- A preview device toggle (Phone 390 | Tablet 768 | Desktop 1280) sets the iframe width with a scaled fit. Add it to the shared preview pane so every split page gets it (check `admin.js` ~L1091 for the preview iframe owner).
- Saves through `MT.setDesign` → "Saved hh:mm", History, Activity ("Page layout: moved FAQ above Give").

### 5.3 Wiring and docs inside the admin
- Register both pages in the sidebar drill-down (`admin-modules/shell.js`, `g-identity` and the Website group). Keep ≤ ~7 items per level: if Website would exceed it, nest Page layout and Blog under a "Pages" sub-level.
- Add both pages to the Ctrl K palette actions, Guided setup (one optional step: "Choose your look"), the complete guide (`admin-modules/guide2.js`), the help bubbles and admin Kiswahili labels (`admin-modules/home.js` dictionary).
- ARTEN admin prompts read the guide, so the guide text covers both pages.

### 5.4 Admin visual alignment (light touch, no structural change)
The drill-down sidebar, breadcrumbs, Pinned/Recent and page structure are decisions; keep them. Apply only: Signature type scale for page titles, Inter as the admin font when Signature is on, the button and segmented components, 1 px `--line` dividers instead of boxed panels where the panel only groups text, consistent 16/24/32 spacing. Do it in `css/admin3.css`, scoped `html[data-design=signature] .admin`. A full admin redesign is OUT OF SCOPE for this plan; it gets a separate plan if the owner wants it.

---

## 6. Performance, accessibility and SEO budgets (acceptance gates)

| Metric (Lighthouse mobile, Moto G Power profile, local mode) | Gate |
|---|---|
| Performance | ≥ 90 |
| Accessibility | 100 |
| Best practices | 100 |
| SEO | 100 |
| LCP | < 2.0 s |
| CLS | < 0.05 |
| TBT | < 150 ms |
| New JS (all `modules/sig/*.js`, unminified) | ≤ 45 KB total |
| New CSS (all `css/sig-*.css`) | ≤ 60 KB total |

- `content-visibility: auto; contain-intrinsic-size: auto 800px` on sections below the first two.
- Images: `loading="lazy"` below the fold, explicit dimensions or `aspect-ratio` on every media box, `decoding="async"`.
- Only one scroll listener (passive, rAF) and one IntersectionObserver for reveals in the whole Signature layer.
- `backdrop-filter` only on the navbar and overlays, never on cards in Signature (expensive on low-end GPUs).
- WCAG 2.2 AA: contrast as in §3.1; targets ≥ 44 px (24 px minimum per 2.5.8, but we use 44); focus is never obscured by the sticky bars (2.4.11: add `scroll-padding-top` equal to the nav height + section bar height); a pause control for any moving content > 5 s; `prefers-reduced-motion` → Still; `prefers-contrast: more` → the existing high-contrast mode; the language attribute switches with EN/SW.
- Self-contained (rule 8): no CDN, no web font link, no analytics. The rays are inline SVG built in JS. No new hosts in `_headers`.

---

## 7. Verification harness (build it in Phase 0; every phase must pass it)

`tools/shoot.js` (dev-only, Node + the preinstalled Playwright; it is never loaded by the site):
- Starts `tools/serve.js` (CSP applied) and routes `config.js` to local mode (`window.MT_CONFIG={devOpenAdmin:true}`), as in ARCHITECTURE §8.
- **Seed mode:** `--seed` gives a photo to EVERY programme and pillar (programme areas will have real photos), and injects 4 more test images through `MT.mPut` with consent ticked (and one WITHOUT consent, which must NOT appear anywhere public, an automatic assertion), plus a test hero, 2 programmes' photos and a live blog post. It cleans up after itself. This is how "with photos" states are tested without real children's photos.
- The matrix it captures (scale 1 for checks, 2 only for images shown to the owner) to `/tmp/…/shots/<phase>/`:
  - widths 320, 390, 768, 1024, 1440, 1920 × theme light/dark × motion still/rich × design signature/classic × lang en/sw × photos none/seeded. The full matrix runs nightly-style at the end of a phase; a smoke subset (390 and 1440, light, rich, signature, en, both photo states) runs after every task.
  - Plus spot checks: morph `glass`, `brutal`, `studio`; glass off; palette Mangrove; high contrast on.
- **Automatic assertions (fail the run):** zero `pageerror`; zero console CSP violations; no horizontal scroll at any width (`scrollWidth <= innerWidth`); no element with text overflowing its box at 320 px sw (check `scrollWidth > clientWidth` on headings and buttons); no `.count` showing `0` in the full-page capture; the un-consented seed image URL is absent from `document.documentElement.outerHTML`; `#help` present, visible and not hidden by layout settings; Leave quickly present, ≥ 44 × 44, and not covered (`elementFromPoint` at its centre returns it) at every width; every `img` has `alt` (empty allowed for decorative); every interactive element has an accessible name; Classic at 1440 light rich en matches the Phase-0 baseline pixel diff ≤ 0.5 % (proves Classic is untouched).
- **Contrast script:** for each tone × palette × theme, computes the ratios of ink/muted/link/button text vs background, and fails below 4.5 (≥ 3 for ≥ 24 px text).
- **a11y:** `npm i axe-core` into the scratchpad (NOT into the repo), inject it with `page.addScriptTag({path})`, and run it on the seeded page at 390 and 1440 in light and dark. Gate: 0 serious or critical violations.
- **Lighthouse:** `npx lighthouse http://localhost:8123/ --chrome-flags="--headless --no-sandbox" --preset=perf` with `CHROME_PATH=/opt/pw-browsers/chromium…` (find the binary). Record the scores in CHANGES.md.
- `node --check` on every changed JS file (AGENTS rule).

What the harness cannot prove: sound feel, haptics, real-phone scrolling smoothness, iOS Safari. List these as "needs a human with a device" in CHANGES.md every phase.

---

## 8. Execution plan (phases, tasks, acceptance)

Each phase ends with: harness pass → `sw.js` `CACHE_NAME` bump + `SHELL` additions → CHANGES.md entry (done, tested, NOT done) → CONTENT-TODO.md for any new words → commit → push to the working branch. Commit messages: what changed and why, one phase per commit (or per task in big phases).

**Parallelism:** P0 → P1 must be sequential (foundation). After P1, phases P2–P7 touch separate files (§2.4) and can run in parallel workers. P8 needs P1 (the state API) and can start in parallel with P2. P9 runs last. Only P0 touches `app.js`; any later need to touch it goes through the lead and is noted in CHANGES.md.

### P0 · Groundwork (no visible change in Classic) · DONE 2026-12-14
- [x] `tools/shoot.js` (smoke / full / baseline / check-classic, seed mode, assertions) and `tools/unit.js` (registry and design-state tests in the real page). Classic baseline in `tools/baseline/` (two `#main` HTML files and two viewport PNGs; regenerate with `--baseline` only for an intended Classic change, and say so in CHANGES.md).
- [x] `app.js`: registry. `MT.slot(name, fn, order, id)`, `MT.fillList`, `MT.sectionMeta`, `MT.renderer`, `MT.resolveOrder` (pure), `MT.parts()` (the last render's parts in default order: `{id, empty, shown, label, lock, group}`), `assemble()`, `emit('look:applied')`, `MT.setLookLogged` (History and Activity for `S.look.*`, with undo through `restoreHist`). Classic `#main` HTML is byte-identical in default order.
- [x] Ids on every slot: `landing ticker whatsnew story faq storiesEmpty remind help volunteer films blog`. Core ids: `hero mission programmes impact give gallery voices videos stories how visit share`. `help.js` was split into two slots (`help`, `volunteer`) with the same combined output; `retain.js` "what's new" is `whatsnew` (the plan called it `welcome`); `media2.js` films and short clips are ONE part `films`; `polish.js` empty-stories note is `storiesEmpty` (Signature renderer returns '' for it, section 4.0). Locked parts: `hero`, `give`, `help`.
- [x] v14 media hub: no change needed. It positions itself from where the media parts land in the DOM. Page layout (P8) must keep the media group contiguous. Test it there.
- [x] Bug fixes in BOTH systems: `.count` markup in Impact now carries the final value (Classic HTML intentionally changed; baseline regenerated); `.reveal` hides only under `html.io` (set when the observer starts, never in `data-motion=off`), so no-script, print and full-page capture see the content. The class is `io`, not `sig-io`.
- [x] `modules/sig/core.js`: `MT.design()` (saved values merged over `MT.DESIGN_DEF`, `?design=signature|classic` overrides for testing), `MT.setDesign(path, value, label)`, `data-*` writer, and a re-render when the page structure changed. Reset the appearance clears `S.look`, so it resets the design with no extra code.
- [x] All section 2.4 files scaffolded, loaded in `index.html`, listed in `sw.js` (cache `miale-shell-v18`).
- **Deviations from the plan:** (1) `design.system` defaults to `classic` until P9 flips it, so every phase can be tested against an unchanged Classic. (2) The `signature` FONTS entry and the `studio` morph move to P1 because they need the CSS. (3) Leave quickly is a slim tab at rest, so the harness asserts max side >= 44 and min side >= 24, not 44 x 44.
- **Accept:** met. Classic HTML identical, pixel diff <= 0.13 %, zero errors, `MT.design()` returns defaults, toggling the design updates `data-design`, order and hide work on the live DOM, and a locked part stays even when saved as hidden.

### P1 · Foundations (`sig-base.css`, `sig-motion.css`, core.js) · DONE 2026-12-14
- [x] Palettes (Porcelain light, Midnight = Porcelain's dark theme, Mangrove), tones, tokens, type scale, spacing, containers, `studio` morph (16th shape, `styles.css`), `signature` font (last in FONTS, so `loadFont`'s fallback is unchanged). Palette rules sit at specificity (0,2,0) before the owner's colours, so Brand & colours still wins. **Bare-element rules (`a`, `p`, `h1..h4`) use `:where()` so they never out-rank a component class** (a plain `html[...] a` turned every button's text teal; the contrast check caught it).
- [x] Components: buttons, `.sig-link` chevron, `.sig-head`, `.sig-tile`, `.sig-stat` (numeral sized to its cell with container units), `.sig-seg` + `MT.segment`, `.sig-acc`, `dialog.sig-sheet` + `MT.sheet`, `.sig-car` + `MT.carousel`, `.sig-rays` + `MT.rays`.
- [x] Motion (`sig-motion.css`): reveal without blur, stagger by `--i`, rays draw / spin / fade by level, sheet entrance, Still kills everything. Scroll-driven hero and mission effects come with P3 (they need the new hero markup). One scroll listener for the layer: `MT.sig.scroll(fn)`.
- [x] Tones: `assemble()` stamps `data-part` on each part (Signature only); `core.js` sets `data-tone` (default map in `TONE`, owner override `sections.tone[id]`), shifts a clashing neighbour to light (the media group may share one dark band), gives the media hub's bar and bands the tone of the part they introduce, and keeps `<meta name=theme-color>` in step with the tone under the header.
- [x] Metric-matched `Inter Fallback` in `fonts/fonts.css` (no layout shift on the swap).
- [x] Dev tools: `tools/kitchen/sink.html` + `node tools/shoot.js --kitchen` (every component x every tone x porcelain/mangrove x light/dark x still/rich x 390/1440) with an in-page WCAG contrast check; the same contrast check now runs on the real site in every `--design signature` case, and a real **reveal check** (after a visitor scrolls the whole page nothing visible may still be hidden).
- **Deviations:** (1) tones are full-bleed bands, not rounded inset tiles (a rounded tile cannot be full-bleed inside the `.wrap` the existing parts use; revisit as an owner option). (2) Palette "Midnight" is Porcelain's dark theme, not a separate palette. (3) **Font preload swapping moves to P9**: `index.html` still preloads Bricolage and Figtree; P9 flips the default to Signature and the preloads to Inter at the same time (a runtime swap cannot cancel a preload that has already started).
- **Accept:** met. Kitchen sink 16/16 (contrast and overflow), the real site under Signature 8/8 (contrast, reveal, safety, overflow), Classic unchanged.

### P2 · Navigation (`sig/nav.js`, `sig-nav.css`), §4.1
- [x] **DONE 2026-12-14** (`tools/nav.js` records the keyboard and Pixel 7 / iPhone 14 runs; full matrix 96/96). Island and bar styles, two-control right side, Comfort popover consolidation, mega flyout, mobile sheet, section bar, Leave quickly skin, totop skin, `scroll-padding-top`.
- **Accept:** keyboard-only run-through (Tab order, Esc, focus return) recorded as a Playwright script; menu works on touch emulation (Pixel 7 and iPhone 14 device descriptors); Leave quickly uncovered in every open state (mega, sheet, comfort, dialog).

### P3 · Hero, landing paths, mission, ticker (`sig/hero.js`, `sig-hero.css`), §4.2–4.5
- [x] **DONE 2026-12-14** (smoke 8/8). Hero variants, pause control, landing tiles, mission fill, ticker switch.
- **Accept:** all 3 hero variants × photo none/seeded × slider; the no-photo hero at 390 and 1440 is screenshot-reviewed by the lead (scale 2) before moving on; LCP element identified and fast.

### P4 · Story, programmes and sheet, impact (`sig/work.js`, `sig-work.css`), §4.6–4.8
- [x] **DONE 2026-12-14** (smoke 8/8).
- **Accept:** every programme and pillar shows its seeded photo with the focus point applied in card, sheet and mega; mixed rows (some photos withdrawn) still look deliberate; chapter height ≤ n × 80vh; carousel keyboard and touch; sheet view-transition (Rich) and instant (Still); counters correct with no JS.

### P5 · Stories, voices, media hub, blog (`sig/media.js`, `sig-media.css`), §4.9, 4.10, 4.16
- [x] **DONE 2026-12-14** (smoke 8/8).
- **Accept:** the un-consented seed is never rendered; audio player keyboard scrubbing; lightbox swipe and keys; social cards still tap-to-load with "Open on …".

### P6 · Give, remind, how, help, volunteer, FAQ, visit, share (`sig/act.js`, `sig-act.css`), §4.11–4.15, 4.17
- [x] **DONE 2026-12-14** (smoke 8/8).
- **Accept:** give flow end-to-end in local mode records "I have sent it" exactly as before (compare the `mt-events` entry); give bar hides over `#give` and never covers Leave quickly or ARTEN; help lines ≥ 7:1; comment form submits and validates as before, with errors still using the error sound path.

### P7 · Footer, notice, offline, maintenance, print, toasts (`sig/foot.js`, `sig-foot.css`), §4.17–4.19
- [x] **DONE 2026-12-14** (smoke 8/8).
- **Accept:** the help-lines strip in the footer honours the verified gate; maintenance page with the panic switch shows help lines first; offline page renders with no network (Playwright `context.setOffline(true)` after the SW installs).

### P8 · Admin (`admin-modules/design.js`, `layout.js`, `admin3.css`), §5
- [x] **DONE 2026-12-14** (`tools/admin.js` passes).
- [ ] The 3-crop preview on the programme-photo row (§4.7) and the UPLOAD-GUIDE.md programme-photo section.
- **Accept:** every control changes the preview within 300 ms and shows "Saved hh:mm"; History undo restores the previous layout; Activity has readable lines; reorder with keyboard only; locked rows cannot be hidden by any path (also try `MT.setDesign('sections.hide.help', true)` directly: the resolver must still render help); all 41+ existing admin pages still open with no horizontal scroll at 390 px (existing check).

### P9 · Hardening and handover
- [ ] Full harness matrix, axe, Lighthouse gates (§6, §7). Fix until green.
- [ ] Narrow any `!important` conflicts found (list them).
- [ ] Docs: ARCHITECTURE.md new section "12. Signature design system" (files, state shape, registry API, renderer contract, how to add a section with variants and tones). AGENTS.md: replace the temporary pointer (§10) with permanent rules (Signature is the default; the registry and renderer contract; locked sections; empty-state rule; 16 shapes). CHANGES.md: per phase. CONTENT-TODO.md: every new UI string (en and sw) flagged for native Kiswahili review.
- [ ] Owner sign-off checklist (in CHANGES.md): look at the site on a real Android phone and an iPhone, sound on; try Classic ↔ Signature; reorder a section; hide and show; switch palette. After sign-off, a LATER task (not this plan) removes Classic renderers and CSS.

---

## 9. Explicit non-goals and guardrails for executors
- Do NOT invent copy, figures, programmes, testimonials or translations presented as final. New UI labels are placeholders flagged in CONTENT-TODO.md (rule 1).
- Do NOT weaken consent: every photo goes through `MT.imgAllowed` / `MT.imgUrl` / `visibleGal()`; no new path to a media URL (rule 2 and master brief).
- Do NOT add frameworks, build steps, CDNs, web fonts from other hosts, analytics or audio files (rules 6–8).
- Do NOT touch sign-in, `devOpenAdmin`, `dev_open_admin`, the banner about device storage, or the People module behaviour (rule 11).
- Do NOT edit `assets/arten/` (owner's shell), `supabase/` or the database. No database work is needed for this redesign: `S.look.design` rides in the existing content row. Check that `MT.publicCopy` does not strip it, and that no person's name enters it.
- Do NOT hide, shrink or animate away Leave quickly, help lines or the Privacy text (rule 13).
- Do NOT bring back the back-to-top ring or oval toasts (decisions).
- When unsure, choose the simpler option that keeps Still mode working, and note it in CHANGES.md.

---

## 10. Hand-off prompt (paste this to the implementation agent)

> You are implementing the Signature redesign of Miale ya Tumaini. Read AGENTS.md, ARCHITECTURE.md and REDESIGN-PLAN.md in full before writing code. Work phase by phase in the order of §8, starting at P0. Tick the checkboxes in REDESIGN-PLAN.md as you finish tasks. After each phase: run the §7 harness, run `node --check` on every changed JS file, bump `CACHE_NAME`, update CHANGES.md and CONTENT-TODO.md, then commit and push to the working branch. Do not skip the Classic baseline in P0. Do not move to P2+ before P1's acceptance passes. If a rule in AGENTS.md conflicts with this plan, AGENTS.md wins: stop and note it. When everything through P9 is green, report the Lighthouse scores, the harness summary, and the list of things that still need a human with a real phone.


## Addendum 2026-12-14 (owner request): milk white, depth, scroll
Default canvas is milk white (#FCFBF7, white cards). New design options: `scroll` (off|refined|immersive|extreme, capped by Motion), `depth` (3D tilt, raised icons/figures, set-in photos), `entities` (floating CSS 3D shapes). P8's Design page must expose all three with live preview; the scroll level control must show the cap when Motion is lower than the chosen level. Built in `modules/sig/depth.js` and `css/sig-depth.css`.
