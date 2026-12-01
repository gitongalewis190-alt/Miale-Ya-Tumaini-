# DATA.md · what the backend must store

The schema is in `supabase/schema.sql`. It has been written but not yet applied to a project.

| Entity | Fields (current names) | Where it lives now |
|---|---|---|
| Site content (per language en/sw) | hero, mission, pillars, how, programmes, figures, give, contact, foot, brand, testimonials, videos, section labels | localStorage `mt-s` (`c.en`, `c.sw`) |
| Colours | bg, blue, accent, brown | `mt-s` `col` |
| Photo slots | hero, logo, donate → media id | `mt-s` `slots` |
| Photo categories | kids, visitors, moments, stories, programmes → media ids | `mt-s` `cats` |
| Focus and zoom | per slot: x %, y %, z | `mt-s` `focus` |
| Look and sound | morph, glass, font, size, motion, sound{on, vol, pack, haptics, ev} | `mt-s` `look` |
| Media | id, kind (img, audio), cat, consent, title, speaker, lang, desc, date, dur, plays, blob, orig | IndexedDB `miale-media` |
| Comments | id, name, message, date, approved, signature (admin only) | localStorage `mt-comments` |
| Events | time, kind (comment, donate, social, call, prog, play, early), detail | localStorage `mt-events` |
| Visits | time, device kind (m or d), device hash, language | table `visits` |
| Admin session | signed-in flag | sessionStorage `mt-admin` (set automatically while `devOpenAdmin` is true) |
| Notice | on, text, link, linkText (per language) | `c.en.notice`, `c.sw.notice` |
| FAQ | list of q, a (per language) | `c.*.faq` |
| Help section | on, verified, t, d, volT, volD, volBtn, volMsg (per language) | `c.*.help` |
| Help lines | list of n, v, d (per language) | `c.*.helplines` |
| Safety | exitOn, exitUrl, privacy paragraphs (per language) | `c.*.safety` |
| Giving | title, text, amounts, link, mpesa, account, **till, paybill, paybillAcct, phone, phoneName** | `c.*.give` |
| Photo description | `media.descr` (also used as alt text on the gallery) | media table |
| Roster, activity log, launch ticks | `team`, `log` (last 100), `launch` | `mt-s` and the content row |
| Visitor choices | motion, text size, contrast | localStorage `mt-vmotion`, `mt-vsize`, `mt-vcontrast` (device only, never sent) |

Suggested tables when the time comes: content_entries (locale, key, value JSON), settings (key, value JSON), media (id, kind, storage_url, cat, consent, metadata), comments (id, status, approved_by, approved_at), events (id, kind, detail, created_at, device_hash), visits (id, created_at, device_hash, device_kind, locale). Keep signatures in a restricted store. Do not publish them.


## New in round 4
- **events** now also receives a `donate` row when a visitor taps "I have sent it": `detail = "Gift sent KSh 1,000 via till · 0712 345 678"`. The phone number is optional and only added with a consent tick. **It is personal data** (Kenya Data Protection Act, 2019): keep `events` admin-read-only (part 2 of `schema.sql` does), and delete old rows. A scheduled delete after 90 days is suggested. Not implemented.
- Everything else is stored inside the existing `site_settings` row `content`; **no schema change is needed for the new content blocks**.
- Roles: only the owner exists in the database. Editor and Viewer need a `role` column on `admins` and policies that read it. Not done.
- `supabase/schema.sql` was truncated in the repository; part 2 was restored (not applied). Compare with the live project first.

## New in round 5 (all on the device; no schema change applied)
- localStorage, visitor side (never sent): `mt-visits`, `mt-lastvisit`, `mt-pos` (last section reached), `mt-saved` (bookmarked programme indexes), `mt-read` (programme index → time read), `mt-remind` (give-later date), session keys `mt-rv`, `mt-retain-x`.
- Content: new key `newsfeed` (list of `{t, text, link, linkText}`, max 10, per language). Written automatically when the Site notice is switched on with new words; read by the "What's new" strip.
- localStorage, admin side: `mt-gift-st` (event `t|detail` → `{s: new|matched|thanked, n: note, u: time}`), `mt-last-export` (time of the last JSON export, drives the 14-day backup reminder).
- IndexedDB `miale-snapshots` (store `s`: `{id, name, t, c}`), the last 20 restore points of `S.c`. Colours/looks/photo placement are not in them.
- Retention and redaction act on the device's `mt-events`. **Proposal, not applied**: `gift_status` table and `purge_events()` function at the end of `supabase/schema.sql`, so status and retention can work on the database events too.
- Import (Storage & data) accepts the existing export JSON, validates it, saves a restore point, then writes content through `MT.setG` and merges comments/events/visits without deleting.

## Live database (2026-12-01)
Applied and tested: see `supabase/schema.sql`. Comment signatures are readable only through `admin_comments()`. `purge_events(days)` and `redact_event_phones()` handle retention of gift-report phone numbers. While `app_config.dev_open_admin` is true every "admin" rule is open (testing). The earlier note that part 2 was unapplied is obsolete.
