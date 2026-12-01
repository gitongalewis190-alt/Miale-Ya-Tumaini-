# ARCHITECTURE.md · how this site is built, and how to add to it

Static HTML, CSS and vanilla JavaScript. No build step, no framework, no package install, no outside requests. Open the folder with any static server and it runs.

## 1. File map

```
index.html             page shell: public site (#site), admin mount (#admin), script order
styles.css             tokens, 15 shape styles, motion levels, base, public site, original admin
css/site.css           public components added by modules (notice, ticker, chapters, giving, faq, help, comfort, print ...)
css/admin2.css         admin shell v2: drill-down sidebar, breadcrumbs, attention panels, layout fixes
fonts/                 10 font families as woff2 (SIL OFL), fonts.css declares them
vendor/                supabase.min.js (v2.45.4), qrcode.js (1.4.4). Pinned copies, no CDN
config.js              Supabase URL + publishable key + devOpenAdmin switch
supabase-client.js     window.MTDB: the only code that talks to the database
app.js                 store, defaults, public render, registry, window.MT
ux.js                  sound, haptics, banners, admin alerts
modules/               public features (each an IIFE that registers on MT); retain.js = return-visit features, modern.js = progressive web features
admin.js               admin shell + original editors + page registry
admin-modules/         pages.js (extra admin pages), data.js (Storage & data, restore points, import, retention, backup reminder), records.js (search, gift workflow, CSV), shell.js (sidebar, crumbs, history). New pages must load before shell.js
sw.js, _headers, manifest.webmanifest, offline.html, robots.txt, sitemap.xml, icons/
supabase/schema.sql    tables, functions, row-level security (see CHANGES.md about part 2)
```

Script order matters and is in `index.html`: vendor → config → supabase-client → app → ux → modules → admin → admin-modules.

## 2. The store

`S` (in `app.js`) is saved to `localStorage['mt-s']` and, when the database is connected and an admin session exists, to the `site_settings` row `content`. Shape:

```
S.c.en / S.c.sw     content by language: hero, mission, pillars, programmes, figures, give, how, faq, helplines, help, notice, safety, contact, foot, sec, ...
S.col S.look        palette, looks
S.slots S.cats S.focus S.overlay S.heroSlides   photo placement
S.team S.log S.launch                            roster, activity log, launch ticks
```

- `MT.get(key)` returns the saved value **merged over the default**, so a new field never shows as `undefined`.
- `MT.setG(key, value)` is the only way to change content. It saves, records History and the Activity log, and flashes "Saved hh:mm".
- Photos and recordings are not in `S`; they live in IndexedDB (or Supabase storage) and `S` holds their ids.

## 3. Module contract (public)

A module is one file in `modules/`, wrapped in an IIFE, loaded in `index.html`. It talks to the site only through `MT`:

| Call | What it does |
|---|---|
| `MT.defaults(key, en, sw)` | default content for a new editable block (then `MT.get(key)` works and the admin can edit it) |
| `MT.strings(en, sw)` | new labels. They join `sec()` and appear in Admin > Content > Section titles automatically |
| `MT.slot(name, fn, order)` | `fn(ctx)` returns HTML placed at a position. Names: `top`, `after:hero`, `after:mission`, `after:give`, `after:how`, `after:share`. `ctx` has the page data (`P`, `PL`, `F`, `C`, `HW`, `stories`, `telOf` ...) |
| `MT.on('dialog:programme', fn)` | runs each time a programme dialog is filled (`{i, p}`); add buttons or blocks inside `#dlgbody` |
| `MT.vt(fn)` | runs `fn` inside a View Transition when supported and motion is not Still; otherwise just runs it |
| `MT.on('site:rendered', fn)` | runs after every public render. Wire up DOM here; make it safe to run twice |
| `MT.keyLabel(key, text)` | the human name shown in History and the Activity log |
| `MT.get / MT.sec / MT.esc / MT.track / MT.toast / MT.copy` | read content, read a label, escape text, count an event, quiet confirmation, copy |

Rules: escape everything that came from content (`MT.esc`); use the existing tokens (`--blue`, `--accent`, `--surface` ...) so palette, dark mode and shape styles apply; give every feature a Still-motion version; add Kiswahili for every new string.

**Add a public section** (example: a "Partners" strip):
1. `MT.defaults('partners', [...], [...])` and `MT.strings({...}, {...})`.
2. `MT.slot('after:how', function (ctx) { return '<section class="wrap sec" id="partners">…</section>'; }, 20)`.
3. Style it in `css/site.css` with tokens.
4. Add the file to `index.html` and to `SHELL` in `sw.js`; bump `CACHE_NAME`.
5. Add an admin page for it (next section).

## 4. Admin pages

`admin-modules/pages.js` registers pages with `MT.adm.addPage(id, title, iconPath, def)`:

```js
MT.adm.addPage('partners', 'Partners', '<path d="…"/>', {
  split: true,            // editor left, live preview right
  lang: true,             // text exists in English and Kiswahili
  sub: 'One sentence under the title.',
  html: function () { return MT.adm.panelBox('Partners', MT.adm.listEd('partners', [['n','Name'],['u','Link']], 'partner')); },
  preview: function () { return '…html…'; },
  after: function () { /* optional DOM wiring */ }
});
```

Inputs use `MT.adm.F(key, label, value, {k, i, area, rows, lines})`. They carry `data-g / data-k / data-i`, and one generic handler in `admin.js` saves them through `MT.setG`. A checkbox uses `data-gb="key.field"`. Lists use `MT.adm.listEd` (add, remove with Undo, move up/down), and need a template in `MT.adm.TPL`.

Then put the page in the menu: add `{ id: 'partners', page: 1 }` to `TREE` in `admin-modules/shell.js`. The command palette (Ctrl K) and breadcrumbs pick it up from there.

## 5. Looks and motion

`MT.applyLook()` writes `data-morph`, `data-glass`, `data-motion`, `data-contrast` and CSS variables on `<html>`. Motion values: `off` (Still), `subtle`, `rich`, `max`. Visitor overrides come from `mt-vmotion / mt-vsize / mt-vcontrast`. `prefers-reduced-motion` forces `off`.

## 6. Self-contained policy

`_headers` sets `script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'`. The only network calls the page makes are to the Supabase project (`connect-src`) and to YouTube/Vimeo players if the owner embeds a film (`frame-src`). To check: open the site with the network panel and filter "third-party"; there should be none besides Supabase.

## 7. Turning sign-in on (do this last)

The database is live and set up (project "Miale ua tumaini", `supabase/schema.sql` records exactly what was applied). Sign-in is off while the site is tested, and saves ARE stored, because of a two-part testing switch:

- `devOpenAdmin: true` in `config.js` (the page skips the login screen), and
- `app_config` key `dev_open_admin = true` in the database (`public.is_admin()` returns true for everyone).

While both are on, anyone holding the public key can edit content and read unapproved comments, unconsented photo rows and the event log through the API. The page still hides them from visitors. Test data only.

To go to production, in this order:
1. Supabase > Authentication > Providers > Email: decide whether the first account must confirm its email. Set the site URL under URL Configuration.
2. Open `/#/admin` and create the owner account (the first account becomes the owner via `claim_admin()`). Confirm it can save.
3. Run in the SQL editor: `update public.app_config set value = 'false'::jsonb where key = 'dev_open_admin';`
4. In `config.js` set `devOpenAdmin: false`. Commit and push.
5. In a private window confirm a visitor can read the site and send a comment, and cannot see unapproved comments or unconsented photos. Upload one photo with consent ticked and one without; only the first should show.
6. The Launch checklist item "Sign-in is switched on" ticks itself.

## 8. Testing

There is no test runner in the repo. This recipe (Node + the Playwright that ships on the dev machines) is what was used to check this version:

```js
const { chromium } = require('playwright');
const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1360, height: 900 } })).newPage();
p.on('pageerror', e => console.log('ERR', e.message));
await p.route('**/config.js', r => r.fulfill({ body: 'window.MT_CONFIG={devOpenAdmin:true}', contentType: 'application/javascript' })); // local mode, no database
await p.goto('http://localhost:8000/index.html#/admin/overview');
```

Serve the folder with `python3 -m http.server 8000`. Check: no page errors, every admin page opens (`#/admin/<id>`), a field edit updates the preview and History, a phone viewport (390px) has no horizontal scroll, Still motion shows the pillar grid instead of the chapters.

`MT.setG` is wrapped once in `admin-modules/data.js` to append to the `newsfeed` list when the Site notice changes. `MT.adm.download`, `MT.adm.csv`, `MT.adm.snapshot` are shared helpers from the admin modules.

## 9. Known limits
- Public photo URLs are reachable by address even after consent is withdrawn (public bucket). A private bucket with signed links would close this.
- Statistics before the database is connected are per browser.
- Haptics do not work on iPhone.
- Sounds and real-phone layout need a human with a device.
