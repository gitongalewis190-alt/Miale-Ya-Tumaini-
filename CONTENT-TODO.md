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

## Still empty on purpose (the site hides these until filled)
- M-Pesa till, paybill, send-money number, bank details, donation link. Until one is filled in, the giving card tells visitors to call. **No sample numbers appear on the public site.**
- Testimonials. The Stories area explains that stories appear only with written consent.
- Photos, recordings, videos.
- Site notice (off).

## Needs the real domain
- `sitemap.xml`, `robots.txt` and the Open Graph tags in `index.html` still say `REPLACE-WITH-DOMAIN`. The Launch checklist has a box for this.

## Figures
The three impact figures (17,000+ meals a month, 350+ children a day, working since 2014) come from the organisation. The Launch checklist asks the team to tick that they were checked against records. Add a source note under each in Website > Impact figures.
