# AGENTS.md · brief for any agent working on Miale ya Tumaini

Read this first. Then read ARCHITECTURE.md (how the code is organised and how to add to it) and CONTENT-TODO.md (what is still a placeholder).

## Goal
A premium, calm website and admin for a Kenyan children's and family charity. Visitors read, listen, watch and give. The charity's staff edit everything themselves, with live previews, and never need a developer for routine changes. A new visitor should always know what to do next; a new editor should never ask "where do I start?".

## Rules that do not change
1. **Facts come from the organisation.** Do not invent figures, names, programme details, or testimonials. Default copy is what the organisation supplied. Anything new is a placeholder and must be flagged in CONTENT-TODO.md and, where a visitor could rely on it, gated in the admin Launch checklist.
2. **Consent first.** Photos of children are hidden on the public site until consent is ticked. Do not weaken this. Where a child must be protected, no front-facing face is shown.
3. **Solid, not generic.** Surfaces are solid colours. Glass is an option the owner can turn off (Settings > Shapes & glass). No gradients on brand surfaces. The blue is flat.
4. **Every change has a visible result.** Editors show a live preview beside them. Saves confirm with the "Saved" label (it shows the time). Errors use the error sound and a short vibration.
5. **Motion is the owner's choice, and the visitor's.** Four levels: Still, Subtle, Rich (default), Maximum. The owner sets the default; a visitor can change it for themselves under Comfort. Everything must work with Still. A device that asks for reduced motion is always treated as Still.
6. **Sound is synthesised.** `ux.js` builds every sound with the Web Audio API. Do not add audio files for UI sounds unless asked. Browsers need one tap before sound can start, so nothing plays on load.
7. **No new frameworks.** The project is static HTML, CSS and vanilla JS. Keep it that way until the backend decision is made.
8. **Self-contained.** The site loads nothing from another website: fonts are in `fonts/`, supabase-js and the QR generator are in `vendor/`, and `_headers` allows only `'self'` for scripts, styles and fonts. Do not add a CDN, an analytics tag, a social widget or a web font link. Outbound *links* (WhatsApp, maps, social pages) are fine; outbound *loads* are not.
9. **Storage is Supabase.** `supabase-client.js` (window.MTDB) is the only place that talks to the database. If config.js is empty, the site falls back to browser storage. Never put the service-role key in the site.
10. **Row-level security is the access control.** Change `supabase/schema.sql` deliberately and re-run it. Keep the rules for consent and comment approval intact. `supabase/schema.sql` is the exact record of what is applied to the live project (2026-12-01); keep it in step with any change you make there.
11. **Sign-in stays OFF until the owner says otherwise.** `config.js` has `devOpenAdmin: true` AND the database has `app_config.dev_open_admin = true` while the site is being tested, so nobody has to log in and saves are really stored. Do not remove that switch, do not add a login wall, and do not start "fixing" the banner that says changes stay on the device. Turning sign-in on is a launch step with its own checklist (ARCHITECTURE.md, "Turning sign-in on"). The owner has since asked for an OPTIONAL named-people sign-in (Settings > Admin > People & sign-in, `admin-modules/people.js`): it is OFF by default, is a separate switch (`S.flags.people`), never replaces or removes `devOpenAdmin` / `dev_open_admin`, and while dev mode is on it is attribution (who made a change), not a lock. Say so honestly wherever it is described.
12. **Additions go in modules.** New public features go in `modules/`, new admin pages in `admin-modules/`, each registering itself on `MT`. Do not grow `app.js` or `admin.js` with feature code. See ARCHITECTURE.md.
13. **Safety features are part of the product.** The Leave quickly button, the help lines, the Privacy text and the consent rules protect real children and families. Do not hide, shrink or remove them to make a layout look cleaner.

## Architecture (short version; the long version is ARCHITECTURE.md)
- `app.js` owns the store (`S`), defaults, the public render, the module registry (`MT.slot`, `MT.on`, `MT.defaults`, `MT.strings`) and `window.MT`.
- `ux.js` owns sound, haptics, click sounds and banners. It reads settings from `MT.look().sound`.
- `admin.js` owns the admin shell and the original editors. Pages added later live in `admin-modules/pages.js`; the sidebar and breadcrumbs live in `admin-modules/shell.js`. The admin only talks to the rest of the site through `MT`.
- `modules/*.js` are the public features: comfort and safety, notice, chapters and ticker, the giving card, FAQ, help lines, share and QR, small polish.
- Looks live in `S.look`: `morph` (one of 16 shapes), `glass` (on/off), `font` (one of 6 pairings), `size`, `motion`, `sound`. `MT.applyLook()` writes them to `<html data-*>` and CSS variables. A visitor's own motion, text size and contrast choices are read there too (`mt-vmotion`, `mt-vsize`, `mt-vcontrast`).
- Every edit goes through `MT.setG(key, value)`. That one function saves, updates History (this session), and writes the Activity log. Do not write to `S.c` directly.
- Events: `MT.track(kind, detail)` writes to the `events` table when connected, and to `mt-events` on the device. Kinds: comment, donate, social, call, prog, play, early. Admin sessions and previews are not tracked (so while testing, public clicks in the same browser tab session after visiting the admin are not counted).

## Decisions taken (and why)
- Floating navbar with a mega menu for "Our work". The fourth column shows the programme under the pointer. Touch devices open the menu on tap.
- The top edge line is the reveal cue when the navbar is tucked away.
- The back-to-top button is a square with a thin progress edge (the owner replaced the ring on purpose). Do not bring the ring back.
- The admin sidebar is a drill-down: one level at a time with a Back button, a path (breadcrumbs) above every page, Pinned and Recent at the top. There are never more than ~7 things on screen in the menu.
- Statistics leads with simple counts and a "Needs your attention" list. Recordings, plays and listening time live in Media > Audio.
- Settings are grouped under Identity, Experience, Business and Admin, so each page has one job.
- Audio cutting writes a new WAV and keeps the original until restored.
- The giving card does not take money. It shows the organisation's own M-Pesa details and records "I have sent it" so staff can match gifts. Nothing is processed on the site.
- Help-line numbers were added by the developer from public information and are gated by a "verified" tick in the admin.

## Working on this
- Run `node --check` on every JS file after edits.
- Test in a browser before shipping. There is a headless recipe in ARCHITECTURE.md ("Testing"). Sounds and real-phone layout still need a human with a device.
- When any shell file changes (HTML, CSS, JS, fonts), bump `CACHE_NAME` in `sw.js` and add new files to its `SHELL` list.
- Update CHANGES.md with what you did and what is still open. Update CONTENT-TODO.md if you added any words or numbers the organisation did not supply.
- The database schema is in `supabase/schema.sql`; DATA.md is the contract. Do not start database work unless asked.

## Added by the master brief (2026-12-07). Read ARCHITECTURE.md section 10.
- Photos of people go through `MT.imgAllowed` only (consent, expiry, panic switch, trash). Never output a photo URL any other way.
- Face detection runs on the device. A failed detection never blocks the editor and never counts as "checked"; the photo stays hidden until the editor chooses.
- ARTEN is the owner's shell in `assets/arten/` (do not edit it). Public ARTEN is answer-only from `knowledge.md`: add facts there only from the organisation. The child-safety check returns help lines, never an AI answer.
- Staff phone numbers, emails, passphrases and keys never go in the content row (`site_settings`), which is public. Brevo and Twilio are NOT connected.
- The migration `supabase/migrations/2026-12-07_master-brief.sql` is applied and the four functions in `supabase/functions/` are deployed, but their secrets are not set, so ARTEN's server writing service, link thumbnails and `notify` do nothing yet.
- Sign-in is still OFF. Role and simple/advanced views are menu conveniences, not access control.

## Added 2026-12-08 (batch 2)
- Pop-ups, toasts and cards: one calm family (solid card, icon square, thin accent edge, 14px corners). Do not bring back oval toasts. Styles live in `css/v14.css`.
- Short-video links: YouTube, Vimeo, TikTok, Instagram, Facebook. The last three load only after a tap and always have an "Open on ..." link. The only outside hosts in `_headers` `frame-src`; add no others.
- Photos and Videos are one ordered part of the public page (`modules/v14.js`). The blog (`modules/blog.js`), ARTEN awareness and Feed ARTEN (`modules/arten-aware.js`, `admin-modules/arten-feed.js`), the AI hand-off (`admin-modules/aihand.js`), the guide and tour (`admin-modules/guide2.js`) and People (`admin-modules/people.js`) are modules; keep them that way.
- Who made a change (`by`) is stripped from the public content row (`MT.publicCopy`); it is kept locally and, with People on, in the private `staff_activity` table. Never put a person's name, phone or email in `site_settings`.
- The child-safety pattern in `modules/arten-public.js` (`SAFE`) was widened (beats, slaps, scared of ...). It returns help lines only. Widen, never narrow.

## Signature design system (default since 2026-12-14)
- Signature is the DEFAULT front end (`html[data-design=signature]`). Classic stays selectable (`?design=classic`, or Admin > Identity > Design). Details: ARCHITECTURE.md section 12; plan and sign-off: REDESIGN-PLAN.md.
- Code: `modules/sig/*.js`, `css/sig-*.css`, `admin-modules/design.js` and `layout.js`. Part markup is supplied with `MT.renderer(id, fn)`; do not grow `app.js` with feature code.
- State is `S.look.design` (`system`, palette, tone, hero, scroll, depth, entities ...), written only with `MT.setDesign(path, value, label)` so History and Activity work.
- Default palette is milk white (#FCFBF7 canvas, white cards, solid, no gradients). Dark theme is Midnight.
- Scroll effects and 3D entities are capped by Motion: Still = off, Subtle = refined, Rich = up to immersive, Maximum = up to extreme. Content is never hidden or faded by scroll effects. Everything works in Still.
- `_headers` `frame-src` includes `'self'` (the admin preview iframes). Add no other hosts.
- Help-line text must stay at least 7:1 contrast (the harness asserts it).
