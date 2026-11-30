# Miale ya Tumaini website

A calm, premium site and admin for a children's and family charity in Kware, Ongata Rongai, Kenya. Static HTML, CSS and vanilla JS. **No build step and no outside requests**: fonts and libraries are in the repository. Upload the CONTENTS of this folder to the repository root, or serve it with any static server (`python3 -m http.server`).

Start here: `AGENTS.md` (rules), `ARCHITECTURE.md` (how it is built and how to add to it), `CONTENT-TODO.md` (what the organisation must still confirm), `CHANGES.md` (what changed, what is open).

## Files
- `index.html`: page shell (public site, admin mount point, script order)
- `styles.css`, `css/site.css`, `css/admin2.css`: styling (tokens, 15 shapes, motion levels, public, admin)
- `app.js`: store, defaults, public render, module registry, `window.MT`
- `modules/`: public features (comfort and safety, notice, chapters and ticker, giving card, FAQ, help lines, share and QR, polish)
- `admin.js`, `admin-modules/`: the admin (original editors; extra pages; drill-down sidebar and history)
- `ux.js`: synthesised sounds, haptics, banners
- `supabase-client.js`, `config.js`, `supabase/schema.sql`: database
- `fonts/`, `vendor/`: local fonts, supabase-js, QR generator
- `sw.js`, `_headers`, `manifest.webmanifest`, `offline.html`, `robots.txt`, `sitemap.xml`, `icons/`

## Admin
Open `index.html#/admin`, the Admin link in the footer, or the person icon in the header. **Sign-in is switched off while the site is tested** (`devOpenAdmin: true` in `config.js`), so the admin opens straight away and saves on the device. Turn it on before launch: ARCHITECTURE.md, section 7.

Menu (one level at a time): Statistics, Inbox, Website (Content, Programmes, Impact figures, Stories & comments, Site notice, Questions, Help lines), Media (Images, Audio, Video), Settings (Identity, Experience, Business, Admin), Help & shortcuts. Ctrl K searches every page. Every editor has a live preview. History (top right) undoes edits made this session.

Photos of children show only after **Consent** is ticked. Visitor comments show only after **Approve and show**. A comment's signature is for admins only.

## Giving
The site does not take money. The giving card shows the organisation's M-Pesa till, paybill or phone number (Settings > Business > Donations; empty methods are hidden), and lets a visitor tell the team "I have sent it". That appears in the Inbox. See `modules/give.js`.

## Hosting
`_headers` sets the Content-Security-Policy: scripts, styles and fonts only from this site; images and media from this site and the Supabase project; YouTube and Vimeo players only if a film is embedded. `sw.js` precaches the shell and keeps visited pages for offline use; bump `CACHE_NAME` whenever a shell file changes and add new files to `SHELL`. Set the real domain in `sitemap.xml` and the Open Graph tags (currently `REPLACE-WITH-DOMAIN`).
