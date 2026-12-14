# CONTENT-TODO.md · words and numbers the organisation has not confirmed

AGENTS.md rule 1: facts come from the organisation. Everything below was either added by the developer or reworded, and is live on the site. Each item has an owner in the admin and, where visitors could rely on it, a gate in **Settings > Admin > Launch checklist**.

## Added by the developer (organisation must confirm or replace)

| Where | What | Why it needs a check | Where to change |
|---|---|---|---|
| Help lines | Childline Kenya **116**, national GBV helpline **1195**, police and emergency **999 / 112**, each marked "Free call" or a short note | Taken from public information, not supplied by the organisation. A wrong number on a child-protection site is harmful. Dial each one. | Website > Help lines, then tick "I have checked…" |
| Safety and privacy | The six paragraphs behind the Privacy link | Written from what the code really stores. A person responsible for data protection should approve the wording. | Website > Content > Safety and privacy |
| Quick exit | Sends the visitor to `https://www.google.com` | Any neutral page works. | Content > Safety and privacy |
| FAQ | Answer 1 ("How will I know my gift arrived?") was reworded. The original promised a "confirmation message" the site cannot send. The new answer says the team matches and confirms the gift. | The team must really do this. | Website > Questions (FAQ) |
| FAQ | Answer 2 now points to the Privacy link. Answers 3 and 4 are from the organisation's text. | | same |
| Giving card | All instructions ("Open M-Pesa and choose Lipa na M-Pesa…") | Standard M-Pesa steps, written by the developer. Check they match how the organisation wants donors to pay. | Settings > Business > Donations (numbers); wording in Content > Section titles |
| Giving card | "Our team will match your gift and confirm it." | The team must do this using the Inbox. | Content > Section titles ("g_done_d") |
| Volunteer card | "Want to help in person? … Message us on WhatsApp" and the prefilled first words of the message | Invitation to volunteer is the developer's wording. Confirm the organisation takes volunteers, partners and schools. | Website > Help lines |
| How we work | Fourth card, "Protecting every child" | Supplied by the organisation in the landing-page design. Confirm. | Content > How we work |
| Kiswahili | All Kiswahili for the new features | Written by the developer, not a native speaker's review. | Settings > Experience > Language shows what is empty; ask a Kiswahili speaker to read the rest |

| Return visits (round 5) | "Welcome back. Take your time.", "Continue where you left off", the give-later reminder text ("We can remind you to give later. The reminder stays on this device. Nothing is sent.") and its due line, "What's new", "You may also want to read" | New visitor-facing copy written by the developer. Check the tone suits the organisation, especially the give-later reminder. | Content > Section titles |
| Data protection | The note in Storage & data about phone numbers under the Kenya Data Protection Act, 2019, and the 365-day starting value | Developer's reading, not legal advice. The organisation must decide how long gift-report phone numbers are kept. | Settings > Admin > Storage & data |
| App shortcuts | "Give" and "Get help" in the installed app's long-press menu | New wording; confirm. | manifest.webmanifest |

## Added in the master brief (2026-12-07): the organisation must confirm or replace

| Where | What | Why it needs a check | Where to change |
|---|---|---|---|
| `knowledge.md` | Everything ARTEN can say publicly (about, numbers, where, contact, give, programmes, help, volunteering, photos, data, comfort) | Built only from text the organisation already supplied. Entries marked (CHECK) wait for the organisation: the volunteer process and the figures. Breadth is thin on purpose; the organisation should add what visitors really ask. | `knowledge.md` (and the FAQ page: FAQ entries become ARTEN answers) |
| ARTEN | The public wording ("I am a computer program, not a person", the child-safety card, the unknown-answer line) and the Privacy paragraph about it | Written by the developer. Data-protection wording needs approval. | `modules/arten-public.js`, Privacy dialog |
| ARTEN | The icon (supplied by the owner) | Confirm it is the final mark. | `assets/arten/flower.jpg` |
| Video limits | 45 MB / 180 s for films, 20 MB / 60 s for clips | Proposed by the developer. Owner confirms. | `S.videoLimits` (Media > Video) |
| This week | Impact moment (typed by staff), seasonal prompts (Women's Day, Day of the African Child, World Children's Day, giving season, school holidays) | Prompts are general calendar ideas, not facts about the organisation. School-holiday dates must be checked each year. | `admin-modules/weekly.js` |
| Message delivery | The placeholder message wording and the thank-you note | PLACEHOLDER. The organisation approves the exact words before anything is connected. | `admin-modules/weekly.js`, `supabase/functions/notify` |
| Message delivery | Brevo account and sender; Twilio account, WhatsApp/SMS sender, approved WhatsApp templates; list of staff recipients | Not supplied. Nothing is sent until they are. | Supabase function secrets |
| Impact figures | 17,000+ meals a month, 350+ children a day, since 2014 | Owner confirms before launch (also in the Launch checklist). | Website > Impact |
| Maintenance page | "We will be back soon" text and the help sentence | Developer wording. | Settings > Admin > Safety & controls |
| Landing | The four path titles and sentences ("Give a gift", "Get help", "Help in person", "See our work") | Developer wording. | `modules/landing.js` |
| Data requests | The note on replying "within the time the law allows" | Developer's reading, not legal advice. The organisation sets its own process. | `admin-modules/review.js` |
| Kiswahili | Every new Kiswahili string, ARTEN's Swahili questions and answers, the admin dictionary | Not reviewed by a native speaker. | `modules/*.js`, `knowledge.md`, `admin-modules/home.js` |
| Help lines | Still marked "not verified" until the organisation calls each number | Unchanged from before; now also shown by ARTEN's safety card. | Website > Help lines |

## Still empty on purpose (the site hides these until filled)
- M-Pesa till, paybill, send-money number, bank details, donation link. Until one is filled in, the giving card tells visitors to call. **No sample numbers appear on the public site.**
- Testimonials. The Stories area explains that stories appear only with written consent.
- Photos, recordings, videos.
- Site notice (off).

## Needs the real domain
- `sitemap.xml`, `robots.txt` and the Open Graph tags in `index.html` still say `REPLACE-WITH-DOMAIN`. The Launch checklist has a box for this.

## Figures
The three impact figures (17,000+ meals a month, 350+ children a day, working since 2014) come from the organisation. The Launch checklist asks the team to tick that they were checked against records. Add a source note under each in Website > Impact figures.


## Added 2026-12-08 (words the developer wrote; the organisation should read and confirm)
- ARTEN: the new greeting, note, "I do not have that written down" line, the answers to "who are you / what can you do / pay for me / sign me up", the per-section prompts and section names (`modules/arten-aware.js`). English and Kiswahili. Kiswahili needs a native reader.
- Photos / Videos band titles and sentences, "Open on ..." line, Share button label (`modules/v14.js`).
- Blog: section title "News and stories", "Read", "min read". The blog starts EMPTY: nothing to confirm until posts are written.
- Feed ARTEN: the four starter questions (opening hours, donated items, visiting, how a gift is used) are prompts only. The ANSWERS must come from the organisation; entries stay Draft until an answer is typed.
- Guide and tour wording (`admin-modules/guide2.js`): check it describes how the team actually works.
- People & sign-in wording and the password rules (6+ characters, not common, not the name).

- Headquarters line and the Plus Code JQ63+8F3, Nairobi (supplied by the owner in chat): confirm the spelling and that Google Maps shows the right spot. Add the map screenshot or building photo for each place in Admin > Contact.
- Phone order was changed on the owner's instruction (director's number last). WhatsApp has only the director's number; if there is another WhatsApp number, add it in Contact.


## Signature redesign (2026-12-14): new words that are placeholders
- Page part names in `app.js` (`sectionMeta`), English and Kiswahili: "First view / Mwanzo", "What would you like to do / Ungependa kufanya nini", "What is new / Mapya", "Mission / Dhamira", "Our impact / Athari yetu", "Questions / Maswali", "Give later reminder / Kikumbusho cha kutoa baadaye", "Films and short clips / Filamu na video fupi", "Help lines / Nambari za msaada", "Comments / Maoni", and the rest of that list. Written by the developer; a native Kiswahili speaker should review them before they are shown to the owner's staff in Website > Page layout.

## Signature redesign: developer-written interface words (2026-12-14)
New Kiswahili and English interface labels were written by the developer, not supplied by the organisation. Have a native speaker review: hero pause/play/scroll (hp_pause, hp_play, hp_scroll), footer danger/help strip (ft_danger), programme "more" (pc_more), carousel labels (car_*), navigation labels (nv_*), section labels on the Page layout page, and the Design page options. No figures, names or programme facts were added.
