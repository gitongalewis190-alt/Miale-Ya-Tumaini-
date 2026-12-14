# CHANGES · this version

## 2026-12-14: Signature P8, admin: Design and Page layout
- **Identity > Design** (`admin-modules/design.js`): every Signature option in one page with a live preview of the real site (Phone, Tablet or Desktop width): design system, palette, accents, density, first-view style, height, photo darkening (with a live contrast readout), figures, scrolling-effects level (shows the Motion cap), 3D depth, floating shapes, rays, navigation style, section bar, Admin link in the header, ticker, programme card style, card captions, and a Reset (a restore point is saved first). Every change goes through `MT.setDesign`: Saved label, History, Activity, undoable.
- **Website > Page layout** (`admin-modules/layout.js`): move parts up and down, show or hide them, choose each part's style and background; the full order is always saved; First view, Give and Help lines are locked (never hidden); Photos and videos move as one row; picking a row scrolls the preview to it.
- Sidebar: Design under Identity; a new "Pages and layout" level under Website (Page layout, Blog, Site notice, Questions) so no level has more than seven items. Added to the guide and to the Kiswahili admin labels.
- **`_headers` `frame-src` now includes `'self'`.** The admin's own Preview and the new live previews are same-origin frames, which the old policy blocked when served. This is not an outside host; the outside list is unchanged.
- `tools/admin.js` is the acceptance run for both pages. `sw.js` cache `miale-shell-v26`.
- **Open:** the device toggle is on these two pages only; the shared preview pane on other pages is unchanged.

## 2026-12-14: Signature P6 and P7 (give, help, how, FAQ, visit, share, footer)
- **Give** keeps the one gold surface and takes no money (unchanged). **Help** is locked and now held to 7:1 text contrast in every tone and theme (harness asserts it). **How we work** is four across or two by two; **FAQ** is a centred quiet accordion; Visit, Share and the contact form take the solid card family.
- **Phone give bar** (`modules/sig/act.js`): a Give button at the bottom after the first screen, hidden while the Give card or a dialog is on screen; Leave quickly stays uncovered.
- **Footer** (`modules/sig/foot.js`): a help-lines strip at the top (same lines as Help, shown only when Help is on), then the existing columns on a quiet surface. Print hides the Signature extras.
- `sw.js` cache `miale-shell-v25`. Kiswahili ("Mtoto akiwa hatarini, piga simu") is developer-written.

## 2026-12-14: Signature P5 stories, voices, media hub, blog
- Stories become a one-quote-per-slide carousel with large type; voices get minimal players (48px play button, language chip, thin progress bar); the media hub is a segmented jump bar over one band, photos an even 4:5 grid, films a 16:9 poster with a 72px gold play button, shorts and social cards keep their tap-to-load and "Open on ..." links; the lightbox swipes left and right; the blog has a lead tile then the rest.
- Markup is Classic's own for photos, films, clips and audio, so consent, tap-to-load and the photo list (`visibleGal`) are untouched.
- `tools/shoot.js`: `SHOTSEL=#gallery,#voices` takes a viewport screenshot of a part after the seed.
- `sw.js` cache `miale-shell-v24`.

## 2026-12-14: Signature P4 programmes, story, impact (REDESIGN-PLAN.md)
- **Programmes** (`modules/sig/work.js`, `css/sig-work.css`): photo-first cards in three variants (`design.sections.variant.programmes`: gallery carousel (default), bento, list). Card caption panel or over-photo (`design.cardCaption`). A programme whose photo is not allowed (consent, expiry, panic switch, trash) shows a flat colour block with its icon. Photos only via `MT.imgUrl`. Tracking and `data-p` kept.
- **Programme sheet**: full-width photo on top, rounded sheet, bottom sheet with swipe-down on phones; the `dialog:programme` hook still fires for other modules.
- **Story chapters**: height n x 80vh + 20vh, big numeral and text left, photo dominant right (4:5), photo on top on phones; Still and Subtle keep the photo-topped tile grid.
- **Impact**: dark band, three plain stats with final values in the markup (screen readers get the value from the start), no card chrome.
- `sw.js` cache `miale-shell-v23`. Open: three-crop photo preview in the admin arrives with P8; focus-point for programme photos is not stored by the existing admin, so photos are centred.

## 2026-12-14: Signature, milk-white canvas, depth and scroll effects (owner request)
Still opt-in (`?design=signature`); Classic is unchanged.
- **Default colour is now pure milk white** (Porcelain light: canvas `#FCFBF7`, cards pure white, warm greys). Dark theme unchanged. Colours the owner sets in Brand & colours still win.
- **Depth** (`css/sig-depth.css`, `modules/sig/depth.js`): layered warm shadows (three elevation levels, no gradients), 3D pointer tilt on tiles and cards (fine pointers only), raised icons (stacked outline shadows) and extruded numerals, photos set into their cards with a rim and inner edge, a stacked-paper depth behind the split hero photo.
- **Floating 3D entities**: cubes, rings and slabs built from CSS, in the first view and in Impact. Decorative, hidden from assistive tech, hidden on phones, drift with scroll.
- **Scroll effects, four levels** (`design.scroll`): Off, Refined (the calm reveal), Immersive (sections rise out of depth, pictures drift in their frames, the first view recedes), Extreme (steeper depth with alternating sides, icons flip in, figures roll up, headlines scale into place, the hero photo zooms away). Built on CSS scroll-driven animation (runs off the main thread); a browser without it keeps the normal reveal. The level is **capped by Motion**: Still = off, Subtle = Refined, Rich = up to Immersive, Maximum = up to Extreme. Content is never hidden by these effects.
- New owner options `design.scroll`, `design.depth`, `design.entities` (controls arrive with the Design page, P8). `tools/scrollshots.js` takes review screenshots at each level.
- `sw.js` cache `miale-shell-v22`.
- **Open:** needs a real phone and a real GPU to judge smoothness of Extreme; Safari and Firefox support for scroll-driven animation varies (they fall back to the normal reveal).

## 2026-12-14: Signature redesign, P3 hero, landing paths, mission (REDESIGN-PLAN.md)
Still opt-in (`?design=signature`); Classic is unchanged.
- **First view** (`modules/sig/hero.js`, `css/sig-hero.css`): three styles, set by `design.hero.style` (auto picks cinematic with a photo, type without). Cinematic = full-bleed photo with a flat adjustable scrim and white type; type = centred headline with the rays motif; split = text and photo side by side. A photo style never shows an empty frame. The photo, slider, focus point and consent all come from the Classic markup (`MT.imgAllowed`), nothing new builds a photo URL.
- Slider gets a pause/play button (WCAG 2.2.2). In cinematic the figures move to Impact.
- **Landing paths** are four solid tiles (2x2 / 4 across); Get help keeps the brown accent and is never hideable.
- **Mission** words fill from muted to ink as they cross the screen (Rich/Max); Subtle and Still show plain ink.
- **Ticker** is off in Signature unless `design.ticker` is on.
- `sw.js` cache `miale-shell-v21`.
- **Open:** P4 onward. Kiswahili strings (Pause photos, Play photos, Scroll) are developer-written.

## 2026-12-14: Signature redesign, P2 navigation (REDESIGN-PLAN.md)
Still opt-in (`?design=signature`); Classic is unchanged.
- **Header** (`css/sig-nav.css`, `modules/sig/nav.js`): a floating island (or full-width bar, `design.nav.style`), glass or solid. Only the brand, the gold Give button, Comfort and the menu button show; language, theme and share moved into Comfort. Mega flyout restyled with a page dim; Esc and tap-outside close it.
- **Comfort** now holds Language, Appearance (Light/Dark/Auto) and Share this site as segmented controls (`MT.comfortTop` hook in `modules/comfort.js`, plus `MT.comfortRefresh`).
- **Phone menu** is a full-screen sheet below 1100px: large links, Give button, the help lines (only when switched on), language and appearance. The page behind is `inert` while it is open; Esc closes it; the burger stays visible as the close button.
- **Section bar** (from 768px, after the first screen): built from the page's own parts, shows where you are, has a Give button, and tucks under the header. Set by `design.nav.sectionBar`.
- Leave quickly and the back-to-top button are re-skinned only; behaviour, size and position are unchanged. Checked uncovered with Comfort, the mega menu and the phone menu open.
- Harness: header must show at most three controls, stay on one line and not wrap.
- `sw.js` cache `miale-shell-v20`.
- **Open:** P3 onward. Kiswahili strings are developer-written. Not tested on a real phone.

## 2026-12-14: Signature redesign, P1 foundations (REDESIGN-PLAN.md)
Still opt-in (`?design=signature`); Classic is unchanged.
- **Design tokens and palettes** (`css/sig-base.css`): Porcelain (white, #1D1D1F ink, teal brand, gold for Give only) with Midnight as its dark theme; Mangrove kept. Inter type scale (Display XL to caption), spacing scale, density, four section tones (light, tint, dark, brand).
- **Components:** buttons, text link with chevron, section header, tile, stat, segmented control, accordion, sheet, carousel, and the **rays** brand motif (`MT.rays`), all with Still versions.
- **16th shape "Studio"** and the **Signature font** (Inter with an Instrument Serif accent) were added to the admin lists (last in each list). New: `MT.sig.scroll`, `MT.carousel`, `MT.segment`, `MT.sheet`, `MT.rays`.
- **Tools:** `node tools/shoot.js --kitchen`; the contrast and reveal checks run on the real site.
- `sw.js` cache `miale-shell-v19`.
- **Open:** P2 onward. Not tested on a real phone or with sound.

## 2026-12-14: Signature redesign, P0 groundwork (REDESIGN-PLAN.md)
No visible change in Classic except two bug fixes (below). Nothing about sign-in, consent, safety features or the database was touched.
- **Section registry** in `app.js`: the page is now an ordered list of named parts (`MT.parts()`), so Page layout can reorder, hide and swap variants later. Slots take an optional id (`MT.slot(name, fn, order, id)`); `MT.sectionMeta`, `MT.renderer`, `MT.resolveOrder`, `MT.fillList`. Classic `#main` HTML is byte-identical in the default order (checked by `node tools/shoot.js --check-classic`).
- **History and Activity for look settings**: `MT.setLookLogged(key, value, label)`; `restoreHist` can undo them.
- **Help lines and volunteer** are now two slots (same output); **films** and short clips are one part; the empty-stories note is its own part.
- **Bug fix, both looks:** Impact counters were written as `0` in the markup (no-script, print, search engines and screenshots saw "0 meals a month"). They now carry the real value; the count-up is only an enhancement. **Bug fix, both looks:** scroll-reveal content is hidden only while the observer that will reveal it is running (`html.io`), so it can never stay invisible.
- **Bug fix, both looks (found by the new harness):** the first render could run *before every module script had executed* (the media database can answer between two script loads), which dropped the help lines, FAQ, landing paths and the Leave quickly button from that render on slow connections. The first render now waits for `DOMContentLoaded` (`DOMREADY` in `app.js`). Before the fix, about one full smoke run in two showed it; after, 48 of 48 cases passed.
- **Signature scaffolding** (not visible yet): `modules/sig/*.js`, `css/sig-*.css`; `MT.design()` and `MT.setDesign()`; `data-design`, `data-palette`, `data-density`, `data-nav`, `data-rays`, `data-hero`, `data-accents` on `<html>`. The design defaults to Classic until P9; try it with `?design=signature`.
- **Tools (development only):** `tools/shoot.js` (smoke and full matrix, seeded photos incl. one without consent, safety and layout assertions, Classic baseline check) and `tools/unit.js` (registry tests). `tools/baseline/` is the Classic reference.
- `sw.js` cache is `miale-shell-v18`; the new files are in `SHELL`.
- **Open:** everything from P1 on. The Kiswahili names for the page parts in `sectionMeta` were written by the developer and need a native review (CONTENT-TODO.md). Not tested on a real phone.

## 2026-12-08 (later): headquarters, place pictures, phone order, Leave quickly
- **Headquarters** added to the Visit card and to ARTEN: "Headquarters: JQ63+8F3, Nairobi" (a Google Maps Plus Code; the map link uses it).
- **Place pictures**: each place on the Visit card can show a picture (a map screenshot or a photo of the building) instead of the pin: Admin > Contact > Pictures for the places (`admin-modules/places.js`, content key `placeImg`). No pictures are supplied yet; the pin shows until you add them. The developer cannot take map screenshots from here, and the site loads no maps from other sites.
- **Phone order**: 0723 315 423 (the director) is now the LAST call number everywhere (Visit, footer, giving card, help lines, maintenance page, ARTEN, FAQ, offline page, JSON-LD uses the first number). WhatsApp, which only has that number, is the last icon.
- **Leave quickly** rests as a slim tab and squeezes out near the pointer (desktop) or on a timer (phone: open 4 s, then a 2.6 s reminder every 14 s). It is never hidden and one tap still leaves. Still motion: slim, no timer (`modules/exitfx.js`).

## Batch 2 (2026-12-08): premium pop-ups, short-video links, Photos/Videos part, share QR, blog, AI hand-off, named sign-in

### Shipped in the first push of this batch
- **Toasts, banners and the "Welcome back" card** redesigned: solid card, icon square, thin accent edge, 14px corners, auto-leave, slide in and out (`css/v14.css`, `modules/retain.js`).
- **Toggles** now render as real 52x32 switches everywhere (the old rule collapsed to a 20px dot). **ARTEN no longer overlaps the back-to-top button** (back-to-top moves left while ARTEN is on).
- **Short-video links**: TikTok, Instagram and Facebook links work next to YouTube and Vimeo. They show a card and load the other site only after a tap; an "Open on ..." link is always under the card. `_headers` `frame-src` now also allows `www.tiktok.com`, `www.instagram.com` and `www.facebook.com` (the ONLY outside hosts, and only after a tap).
- **Photos and Videos** are a distinct part of the public site: a jump bar, a Photos band, then a Videos band (films, short videos, links), always in that order (`modules/v14.js`).
- **Share** button in the header (one tap), and the QR code now carries the organisation's chosen logo in the centre (level H error correction).
- **Mega menu** shows the programme's picture on the right (consent-aware, through `MT.imgUrl`); it falls back to the icon.
- **Graceful exits**: pop-ups slide away before the next arrives, admin pages and the public/admin switch slide off (Still and reduced motion: none).
- **Blog** ("News"): admin page Website > Blog (draft/scheduled/live, picture from the library, summary suggestion, reading time) and a public section with per-post links `#post-<id>`. Starts empty; hidden until a post is live.
- **AI hand-off** (Images > Altered version): visible "Open in ChatGPT / Gemini / Copilot / Grok / Meta AI / Claude / Perplexity" buttons; copies prompt and picture (faces-hidden copy) where the browser allows, otherwise saves the picture and asks the person to attach it; phone share sheet; "My tools"; most-used order remembered on the device (`mt-ai`).
- **Named sign-in (optional, OFF by default)**: Settings > Admin > People & sign-in. "Who is signing in?" picker, simple password with eye toggle and checks, first person becomes owner and adds/resets/removes others, "My password" page, signed-in chip, name shown in the Activity log. Migration `supabase/migrations/2026-12-08_named-people.sql` (APPLIED and tested: first-only registration, owner-only changes, lockout after 5 tries, change password). The dev switch and the main sign-in are untouched. While `dev_open_admin` is on this is attribution, not a lock. The public content row never carries the `by` names (`MT.publicCopy`).

## Master brief (2026-12-07): Mangrove look, identity protection, video and clips, ARTEN, owner controls, weekly return

Sign-in was NOT touched (`devOpenAdmin: true` and `dev_open_admin = true` stay). The 28 existing admin pages all still open; 13 new pages were added (41 in total).

### What is new
- **Reset the appearance** (Identity, Experience pages and the Ctrl K palette): colours, shapes, glass, type, size, motion and sound back to the default Mangrove look. Words, photos, recordings, comments and other settings are untouched. Tested: look and colours cleared, a custom headline kept.
- **Look.** Mangrove palette (teal, brick red, gold), solid surfaces, flat blue. Landing: four clear paths under the first view (give, get help, help in person, our work) with small local coloured SVG icons (`icons/svg/`), safety visible in the footer, a fourth footer column.
- **Image library** (Media > Images, replaces the old page). Drop zone and camera, one next-step button per photo, soft trash (30 days).
- **Identity protection.** Automatic face blur on the device (browser FaceDetector first, otherwise a bundled TinyFaceDetector in `vendor/`), mosaic baked into the public file, manual draw and tap-to-toggle, strength slider. Originals are kept only on the device (IndexedDB) and, where the private `originals` bucket exists, there too. **Failure never blocks:** if detection fails the photo stays hidden and the editor can draw by hand, keep it hidden, or publish with a logged override. Altered-image flow: copy-paste prompts for outside tools (28, in groups), a retain-list, pixel comparison (layout, colour, per-face, "unchanged" test) with adjustable thresholds and an override.
- **Photos of people** stay hidden until consent is ticked, the consent has not expired, the panic switch is off and the photo is not in the trash (`MT.imgAllowed`).
- **Home photo or slider** (Media > Home photo & slider): single or slider, order, per-slide seconds; Still shows only the first.
- **Audio, Video, Short clips.** Audio: three steps, publish toggle (draft), speaker photo. Films: paste a YouTube/Vimeo link (poster first; the player loads only on play) or upload a compressed file with a limits box, progress bar and a picked thumbnail. Clips: vertical scroll-snap feed, autoplay only when motion is not Still, likes without sign-in, comments through approval, share, mute. Limits proposed: 45 MB and 180 s for films, 20 MB and 60 s for clips (owner confirms).
- **ARTEN** (owner's shell, saved unedited in `assets/arten/`). One mount, two jobs. Public: answer-only from `knowledge.md` and the live FAQ, Kiswahili and English, a child-safety check that shows only the help lines and the team's phones, limits on the device, optional server writing service (off). Admin: Ask and Do; slash commands (`/status /pending /approve /panic /maintenance /feature /notice /preview /go /find /lang /trash /log /export /undo /key`), confirm cards before anything visitors can see changes, every action logged, `/undo`.
- **Owner control.** Safety & controls (panic switch, maintenance page that keeps help lines, feature switches, health check), Trash (list items and files, 30 days), Approvals (one inbox, bulk approve), draft and scheduled publishing for stories, video links, FAQ and the notice, programme photos from the library, Consent register (CSV, expiry), Data requests log, Accessibility check.
- **Weekly return.** This week (Monday briefing counted from real records, impact moment typed by staff, gift queue, freshness score, wins, seasonal prompts), Content calendar, Monthly report (print or CSV), Message delivery (settings and previews only).
- **Front door.** Overview gets a big search bar, next-task card and setup ring; Guided setup page; command palette gains actions; Simple/Advanced and role views (menu convenience on one device, not access control); help bubbles; the admin menu and common labels in Kiswahili (partial, dictionary).
- **Footer/Privacy.** The Privacy dialog adds one paragraph about ARTEN while it is on.
- `sw.js` cache is `miale-shell-v15`; all new files are in `SHELL` (the face model files are cached on first use instead, so ordinary visitors do not download them).

### Tested (headless Chromium, 390 px and 1360 px)
Zero page errors in every run below. All 41 admin pages open and none scroll sideways at 390 px; public site has no sideways scroll at 390 px. Face upload: a face was found by the bundled model, blur baked, original kept. Altered-image compare on synthetic pictures: a restyled picture passes, an unchanged copy stops, an unrelated picture stops. Failure fallback: with both detectors forced off the result is `failed`, the photo is not treated as checked. Audio upload and trim UI, film upload with picked frame, clip upload; public films and clip feed render, autoplay starts, like and comment sheet work. Still motion sets `a-rm` and clips do not autoplay. Maintenance page shows with the help numbers. Public ARTEN: answers in English and Kiswahili, safety question returns help lines, unknown question points to the team. Admin ARTEN: `/status`, `/panic on` with confirm card, `/undo`. Drafts and scheduled stories are hidden on the public page; removing a story puts it in the Trash and Restore brings it back. CSP: nothing blocked except one inline handler that was found and removed. Syntax check passes on every JS file. No secret and no external load in the site files.

### NOT tested, NOT connected, NOT done
- **Migration applied (2026-12-07)** to the live project with a temporary access token, which the owner then deletes. Checked in the database as the anon role: the like function works, `staff_contacts`, `short_likes` and `arten_hits` are unreadable to anon, `originals` bucket is private, `media` accepts video types, `comments.short_id` exists. **Not tested:** the website talking to the database over the network (this sandbox cannot reach the project's REST host), and the like and clip-comment buttons against the live database.
- **Edge functions deployed (ACTIVE)** but with **no secrets set**: ARTEN keeps answering locally, `notify` refuses every call, link-video thumbnails need `ALLOWED_ORIGINS`. Not called end to end.
- **Brevo email and Twilio WhatsApp/SMS: not connected.** Settings and previews only; the page says so. Staff contacts are kept on the device (never in the public content row).
- **Not tested on a real phone:** sounds, haptics, camera capture, the ARTEN animation feel, iOS Safari (no FaceDetector there: the bundled model is used), real upload speed over mobile data.
- **Not built:** disguise for faces in video (brief section 3E, marked "later"); role enforcement (needs sign-in); per-page history (the existing History is per session); search of page *content* in the palette (pages and actions only); push notifications; visitor-facing smart reminders beyond the existing give-later reminder in `retain.js`.
- **Preview system (brief section 9):** kept as it is (an iframe of the real site with `?preview=1`, refreshed after each edit). Reasons are in ARCHITECTURE.md section 10. Not rebuilt.
- **Kiswahili** for every new string was written by the developer and needs a native review. The admin's Kiswahili is a dictionary of common labels, not full coverage.

## Database set up (2026-12-01): new project, production-shaped, admin still open for testing

- Project **Miale ua tumaini** (ref `jgnzncnhogxqivqbdqpl`, eu-west-1) was empty. Built from scratch: 8 tables, 5 indexes, 8 functions, row-level security on every table, explicit privileges, and a public `media` storage bucket (50 MB, images and audio only). The exact SQL is `supabase/schema.sql`.
- `config.js` now points at the new project (publishable key only).
- **Testing switch.** With login off, "admin only" rules would refuse every save. So `public.is_admin()` also returns true while `app_config.dev_open_admin = true`. Saves, uploads and moderation all really work. One SQL line turns it off (ARCHITECTURE.md section 7). While on, the database-level privacy of unapproved comments, unconsented photo rows and events is suspended; the website itself still hides them.
- Comment **signatures** are now unreadable through the table API for every role. Admins read them through `admin_comments()`; `supabase-client.js` was changed to do so.
- New data-management functions: `purge_events(days)` and `redact_event_phones()` (admin only), wrapped as `MTDB.purgeEvents` and `MTDB.redactPhones`.
- Found: new Supabase projects give the API roles no table access by default; grants were added on purpose, and default privileges for future tables stay closed.
- **Tested** at the database level as the anonymous role with the switch on (16 checks: event insert, comment send, no self-approval, signature blocked, content save, media insert, private table hidden, purge) and with it off (production rules: no unconsented media, no unapproved comments, no event reads, no writes). All passed and the test data was rolled back. Advisor: no errors; the warnings are the intended callable functions.
- **Not tested:** the website talking to the database over the network. This sandbox cannot reach Supabase. First real check: open the site and `/#/admin`, change a headline, reload in a private window.

---

## Round 5 · from UI to UX: return visits, data management, current web features

Checked in headless Chromium (recipe in ARCHITECTURE.md section 8): zero page errors, all 28 admin pages open, 390px has no horizontal scroll (public, Storage, Records), Still motion works, English and Kiswahili. Not checked: a real phone, sound, and how the View Transition cross-fade actually looks (it runs without errors; it was not inspected by eye).

### Done (20, each exercised by the test run)
**Visitor retention** (`modules/retain.js`, nothing leaves the device, nothing is tracked)
1. Continue where you left off: a link to the last section reached, offered on the next visit; never auto-scrolls.
2. Calm welcome-back line (second visit onwards, once per session, dismissible, no appeal).
3. Saved programmes: a Save button in each programme dialog, a "Saved" tag on the card and a list in the strip.
4. Give-later reminder (tomorrow / week / month), kept on the device; shown as one quiet line once due. No push, no message sent.
5. Reading progress per programme: a "Read" tag after the dialog has been open 4 seconds, and "You have read n of m".
6. Related programmes at the end of each dialog (unread ones first).
7. "What's new" strip under the hero, fed by the Site notice history (`newsfeed`, written when the notice changes; removable in Storage & data).
**Data management** (admin; `admin-modules/data.js`, `admin-modules/records.js`)
8. Storage meter: browser quota and usage, what the site itself keeps, and "ask the browser to keep it".
9. CSV export of Inbox, gift reports (with status and notes), comments and visits; cells starting `= + - @` are neutralised.
10. JSON backup import with validation (rejects non-JSON and wrong shape, skips malformed rows), a preview and a restore point first; content goes in through `MT.setG`.
11. Restore points: named, kept in IndexedDB, last 20, two-press restore (which first saves a restore point).
12. Gift-report workflow: New, Matched, Thanked, with a private note.
13. Retention tool: lists and deletes events older than N days, and one-click removal of phone numbers (all, or only the old ones). Works on this device's events.
14. Search and filter across Inbox events and comments (text, kind, gift status).
15. Backup reminder in "Needs your attention" when the last export is over 14 days old or missing.
16. Unused media finder (no category and no place on the site) with delete.
**Current web tech** (progressive; each is feature-detected)
17. View Transitions for language changes and for moving between programme dialogs; never in Still motion or with reduced-motion.
18. Dialog light-dismiss (`closedby="any"` with a small fallback where unsupported).
19. `content-visibility:auto` on below-the-fold sections, `decoding="async"` and `fetchpriority` hints, and a solid skeleton so the page never flashes empty.
20. Container query on the programme grid (compact card when its column is narrow) and `:has()` (saved-card border, strip hides itself when empty).
Also: Web App Manifest shortcuts "Give" and "Get help".

### Still open
- Gift status, notes, retention and redaction are per device. Shared versions need the proposal at the end of `supabase/schema.sql` (not applied).
- Import restores written content only (not colours, looks, photo placement or media files).
- Restore points and the What's new list are per device until the database exists.
- Kiswahili for all new strings was written by the developer; needs a native reader (CONTENT-TODO.md).
- Orphan detection is conservative-by-category: a photo with a category is never listed even if no page shows it.
- Popover API was not used; nothing in the site needed it.

## Round 4 · the two redesigns merged, self-contained, and 49 additions (this version)

### What this round is
The new landing page and the new admin redesign (two prototype files) were merged into the working site. Nothing that already worked was removed. The prototypes' sample data was not copied: every feature below is wired to the real store, edits from the admin, and falls back to browser storage when there is no database.

### Done
1. **Self-contained.** The site now loads nothing from another website. 10 font families are in `fonts/`, supabase-js and a QR generator are in `vendor/`. `_headers` allows only `'self'` for scripts, styles and fonts. Checked in a browser: the only network calls are to the Supabase project.
2. **Sign-in is off for testing.** `devOpenAdmin: true` stays. The login screen cannot appear, the Sign out buttons are hidden, and the admin shows a "Testing mode" note. The Launch checklist reminds the owner to turn it on.
3. **Landing page merged** (public): notice bar, pillar ticker, scroll-pinned chapters, three-step giving card, FAQ, help section, sticky give bar, share dialog with QR, hero figures and photo dots, and the rest of the list below.
4. **Admin merged**: drill-down sidebar, breadcrumbs, pins, recents, History with Restore, Needs-attention list, Consent register, translation progress, Site notice, FAQ, Help lines, Team roster, Activity log, Launch checklist, Help and shortcuts.
5. **Modular**: `modules/` (public) and `admin-modules/` (admin), a small registry in `app.js`, and a page registry in `admin.js`. See ARCHITECTURE.md.
6. **Documentation**: AGENTS.md rewritten, ARCHITECTURE.md and CONTENT-TODO.md added, README, DATA, JOURNEY and UPLOAD-GUIDE updated.

### The additions (49). All were seen working in a headless browser unless marked (device)
**Public**
1. Site notice bar, editable, dismissible, off until written
2. Comfort panel: motion level for the visitor (Still, Subtle, Rich, Max)
3. Comfort: text size A− to A++
4. Comfort: high-contrast mode
5. First-visit question "Sensitive to motion?" (never shown when the device already asks for reduced motion)
6. Kiswahili chosen automatically on the first visit when the browser is set to Swahili
7. **Leave quickly** button and Esc three times (opens a neutral page in a new tab, clears session data)
8. "If a child is in danger" help-lines section, with the organisation's own numbers under it
9. Volunteer / partner card that opens WhatsApp with the first words already written
10. Privacy dialog that lists exactly what the site stores
11. Pillar ticker band
12. Scroll-pinned chapters (a plain grid in Still motion)
13. Hero figures strip (first three impact figures)
14. Hero photo dots, slow zoom, pause on hover
15. Three-step giving card (Amount, Pay, Confirm)
16. M-Pesa Till, Paybill and Send-money tabs with step-by-step instructions and Copy buttons; empty methods hidden
17. "I have sent it" gift report, phone optional and only with a consent tick, recorded in the Inbox
18. FAQ accordion with FAQPage structured data
19. Sticky Give bar on phones
20. Share dialog with a QR code drawn on the device (no outside service), WhatsApp, Facebook, X, copy, system share
21. Give button in the navbar and scroll-spy highlight of the current section
22. "Next ·" links at the end of the main sections
23. Copy-address and Open-map links for every place
24. Gallery lightbox with arrow keys, counter, and photo descriptions as alt text
25. Stories empty state that explains consent
26. Print stylesheet (clean page, no moving parts, link addresses shown)
27. Install-the-app link where the browser offers it (device)
28. NGO structured data, title and description built from the content, in the visitor's language
29. Offline banner, and visited pages and images kept for offline use
**Admin**
30. Drill-down navigation, one level at a time
31. Breadcrumbs above every page
32. Pinned pages
33. Recent pages
34. History with Restore (this session)
35. Activity log (kept with the content, last 100)
36. "Needs your attention" list on Statistics
37. Consent register on Images
38. Photo descriptions for screen readers
39. Translation progress with "Edit in Kiswahili" links
40. Launch checklist
41. Site notice editor with preview
42. FAQ editor with preview
43. Help-lines editor with a verification gate
44. Donations editor: till, paybill, phone, with live preview of the real giving card
45. Content, one area at a time, plus a Safety and privacy editor
46. Team roster (a record; it does not grant access)
47. Help and shortcuts page; P opens preview, Esc goes up a menu level
48. Testing-mode note while sign-in is off
49. "Saved hh:mm" label

### Bugs found and fixed while merging (they were already in the code)
- **Phones: every section was 32px wider than the screen** (no `box-sizing` rule), so content was clipped on the right. Fixed in `styles.css`.
- **Back-to-top** showed a stretched, rotated arrow. Fixed.
- **`supabase/schema.sql` was cut off mid-statement** at the comments policy. Part 2 (comments, events, visits, preferences, function grants, storage) was rewritten from JOURNEY.md and DATA.md. **It has not been applied.** Compare with the live project before running.
- The hero stat chips on the photo were replaced by the figures strip (design from the new landing page).
- Fonts were loaded from Google; now local.

### Not done / still open
- **Not tested on a real phone or with real sound.** Layout was checked at 390px and 1360px in a headless browser. Haptics and install prompt need a device.
- **Giving does not take money.** It shows the organisation's details and records "I have sent it". A card or STK-push payment needs a payment provider and a backend function; that is a separate decision.
- Donor phone numbers (optional) are stored in `events.detail`. Keep that table admin-read-only (part 2 does) and delete old rows. See DATA.md.
- Team roster is a record only. Real roles (Editor, Viewer) need a schema change.
- Video file upload and video thumbnails (unchanged from before).
- Public photo URLs are reachable by address (public bucket).
- The help-line numbers, privacy text and Kiswahili need the organisation's confirmation. See CONTENT-TODO.md.
- `sitemap.xml` and the Open Graph tags still say REPLACE-WITH-DOMAIN.
- Online saving still needs sign-in switched on (by design while testing).

---

## Round 3 (this ZIP)
Done:
1. Contents: one area at a time (Home hero, Organisation, Mission, What we do, How we work, Footer, Section titles). Pill buttons switch areas. Premium button style across the admin.
2. Home hero: photo layout (right, left, or wide above the text), shape (portrait, square, landscape), headline animation (word by word, fade, still), and extra home photos that take turns every five seconds (Still motion shows only the first).
3. Text on photos: words on the home photo and the donation banner, with place (top, middle, bottom) and look (soft shadow, colour band, outline, capitals, slides in). Live preview beside the controls, and the same look on the site.
4. Images: a jump bar to each part of the page. HD conversion: camera rotation is corrected, the longest side goes up to 2400px, and files are saved at high quality. Photos are never enlarged.
5. Programmes and pillars: each card has its own photo, with the same drop area as the rest of the editor.
6. Programmes and testimonials: one card opens at a time, others show as compact rows.
7. Important figures: optional source note under each label (AGENTS.md rule 1: figures need a source).
8. Audio: speaker photo for each recording, shown beside the title on the site.
9. Media: a top menu switches between Images, Audio and Video.
10. Contact & social: a list of extra links (name and link), shown beside Facebook, Instagram and WhatsApp.
11. Motion: Try it now moves the demo box at the level it names.
12. Live preview updates for pillars, how we work, mission, footer and social links.
13. Earlier round: sidebar hover and accordion, stat cards, full calendar, save message, keyboard sound, back-to-top.

## Not done (say so before you test)
- Video file upload. Only YouTube and Vimeo links are supported. Uploading large video files needs a decision on storage size and cost.
- Video thumbnail upload. The site still shows the platform's own thumbnail.
- Shapes & glass: a colour preview on each style card and a quick variation picker.
- Scroll text blur: left as it was.
- Online saving: needs the Supabase admin sign-in finished. Until then changes stay on the device.
- Long-press and resize tiles, and the Done button: not in this code base.
- Not tested in a browser. Syntax checked only.

## Round 2 (this ZIP)
Done:
1. Admin sidebar opens on hover and closes when the mouse leaves. A click no longer keeps it open (the old focus rule did). Keyboard focus still opens it.
2. Sidebar is an accordion: Overview, Website, Media and Settings. One group opens at a time, and its entries appear only inside it. Settings holds Identity, Experience, Business and Admin as nested groups.
3. Statistics cards and admin panels are raised with a stronger edge and layered shadow. Dark mode keeps the same lift.
4. Full calendar dialog is no longer capped at the public 560px width, so it shows the full five weeks.
5. The "not connected to the database" wording is removed from Statistics, the tour, Listening and Data & backup.
6. The "Not saved online" banner now says "Saved on this device" and shows once per visit, not on every save. Saving online still needs an admin sign-in (see Still open).
7. Typing on a keyboard no longer plays a sound.
8. The circular scroll indicator is replaced by a square back-to-top button with a thin progress edge.

## Still open (not done in this ZIP)
- Hero: orientation, placement, multiple images, overlay text and animated text.
- Programmes: image upload and the same editing layout as Contents.
- Pillars: image upload.
- Contents: the simpler "one area at a time" layout, premium buttons, and HD image conversion on upload.
- Media: mega menu, image text overlays and text effects, audio artwork and speaker images, video upload.
- Shapes & glass: colour preview per style and a quick variation picker.
- Contact & social: more links and easier editing.
- Scroll text blur: a richer treatment on the public site.
- Online save: needs the admin sign-in step in Supabase to be finished.
- Not tested in a browser. Checked with node --check only.

## Added (what the brief asked for, and what was added on top)
1. Admin navigation regrouped into Overview, Website, Media and Settings, with submenus under Settings.
2. Media group: Images, Audio and Video (YouTube or Vimeo links).
3. Inbox: comments, donation clicks, social taps and early visits, newest first, with filters and mark-as-read. Unread count on the menu.
4. Shapes & glass: 15 shape styles, each previewed on its own card, and a glass on/off switch.
5. Typography: 6 font pairings with live samples, and text size from 90% to 115%.
6. Motion: Still, Subtle, Rich and Maximum, with a "Try it" for each. Maximum adds parallax on the hero photo.
7. Sounds & haptics: 9 synthesised sounds, 4 characters (Soft, Crisp, Warm, Glass), volume, per-sound switches, a Test button for each, and vibration on phones.
8. iOS-style banners: drop from the top, swipe up to dismiss. Used only for comments, donation clicks and alerts.
9. Mega menu for "Our work", four columns, with the fourth column showing the programme under the pointer.
10. Floating navbar with 8px padding and a rounded, translucent container.
11. Top edge line that reveals the navbar on hover, and returns on scroll up.
12. Statistics: eight counts (visits, today, last 7 days, unique devices, donation clicks, social taps, comments waiting, phone share). A 14-day strip, a full calendar in a dialog, and a ranking of programmes people open.
13. Recordings, plays and listening time moved from Statistics to Media > Audio.
14. Programme editor: live card preview and "Open as a visitor".
15. Image framing: drag to choose the focal point, zoom in, and see exactly what visitors see.
16. Audio editor: waveform, start and end trim, play selection, cut (writes a new WAV), restore original.
17. Stories & comments: live preview of each testimonial and approved comment.
18. Video section on the site and in the admin.
19. Guided tour for first-time admins, four steps, dismissable.
20. Data & backup: JSON export of content, settings, comments, events and a media list. Reset moved here.
21. "Back to the website" and "Preview" are always visible. On mobile, the same menu opens as a drawer.
22. Scroll reveal with rising blur, tuned by the motion setting.
23. Copy: default labels and empty states reworded to be specific. No facts changed.

## Still open (not done in this version)
- Not tested in a browser. The layouts, the mega menu, the banners and the sounds were written but not seen or heard on a device.
- The sounds are synthesised, so they need listening and tuning by ear. The four character packs are a first draft.
- Haptics do not work on iPhone Safari (no vibration API).
- The single-file preview artifact was not built.
- Default copy is a rewording of the existing text. The organisation must confirm every figure and claim.
- Statistics are per browser. The backend is needed for real counts.
- The admin sign-in is still the placeholder: anyone can open the admin.
- The database is not started. DATA.md is the contract.
- The donation link and M-Pesa / bank details stay empty until the organisation fills them in.

## 2026-12-14 · P9 Hardening and handover (Signature is now the default)
- Default design flipped to Signature (`DEF.system`); Classic still selectable. Font preload is now Inter. "Sixteen shapes" wording fixed.
- Accessibility (axe, 1440/390 light, 1440 dark): 0 serious or critical. Fixed faint scroll headings (scroll keyframes no longer touch opacity), carousel slides keep their button role and name, footer headings are level 2, footer share link at full opacity.
- Open (minor): `article[data-p]` role=button flagged as a best-practice nit (Classic uses the same pattern); mobile give bar `#sgb` is outside a landmark (pre-existing, `modules/give.js`).
- Docs: ARCHITECTURE.md section 12, AGENTS.md permanent Signature rules, REDESIGN-PLAN.md P9 ticked. `sw.js` is `miale-shell-v28`.
- Known deviations: the device toggle is only on Design and Page layout; programme photo focus point is not stored by the existing admin; the 3-crop programme preview was not built.
- **Owner sign-off checklist:** (1) open the site on a real Android phone and an iPhone, sound on; (2) switch Classic and Signature in Identity > Design; (3) reorder a section in Website > Page layout and see it live; (4) try Motion Still / Rich / Maximum and Scroll effect off / Extreme (Safari and Firefox without scroll-driven animation fall back to the normal reveal); (5) tick consent on one photo and check it appears only then; (6) confirm Leave quickly and the help lines on the phone; (7) have a Kiswahili speaker review the new labels (CONTENT-TODO.md).
- Not tested here: real phones, sounds, haptics, iOS Safari, GPU smoothness of Extreme.
- P9 results: full Signature matrix 96/96; Classic smoke 8/8 and pixel check ok; unit, nav (23) and admin (18) pass; axe 0 serious/critical. Lighthouse (local static server, no compression, Supabase blocked): accessibility 100, best-practices 96, SEO 100 on mobile and desktop; performance 26 mobile / 63 desktop under throttling. The one big layout shift (CLS 1.0) is `body.arten-strip-on`, the owner's ARTEN shell (not edited). Worth re-measuring on the real host with compression.
- Volunteer box now uses `--surface-2` with full ink text (passes in both themes).
- Milk white is the current look for everyone: a design saved before v2 (earlier testing, when Classic was the default) no longer overrides the Signature system or palette. Any choice made in Identity > Design is stamped `v:2` and kept. `sw.js` is `miale-shell-v30`. Anyone who explicitly wants Classic picks it once under Identity > Design.
