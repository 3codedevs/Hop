# Site profiles: design for who it is for

Read this at step 0, before any inspiration or visual decision. Every profile sets five things:

- **who** visits and what they came to do
- the **motion budget** (0 to 3, defined below)
- the colour mood
- the type direction
- the must-haves and the don'ts

A beautiful site for the wrong audience is a bad site. A parent checking school fees on a cheap Android phone over mobile data doesn't want a cinematic scroll story. A design studio's portfolio without one looks like it has nothing to show.

## Motion budgets

| Level | Name | Allowed | Not allowed |
|---|---|---|---|
| **0** | Still | Hover and focus states, button press feedback, accordions and menus opening (150–200ms), loading indicators | Any animation on scroll, smooth-scroll libraries, entrance animations, parallax, autoplaying video |
| **1** | Quiet | Level 0, plus: blocks fade and rise once on entry (0.4–0.6s, 12–16px), image fade-in on load, gentle hover lift on cards, a small header that shrinks on scroll | Smooth-scroll libraries (Lenis), sticky scroll-scrubbed scenes, scroll-linked text fills, loaders, cursor effects, video backgrounds |
| **2** | One moment | Level 1, plus: Lenis smooth scroll, masked headline rise, one paragraph fill, **one** signature scroll set-piece, one dark chapter opening to full width, line and route drawing | A second set-piece, loaders and intro screens, WebGL scenes, custom cursors, scroll-jacked horizontal sections |
| **3** | Expressive | Level 2, plus: an intro or loader under 2s that can be skipped, WebGL or 3D, video chapters, custom cursor on desktop, words splitting on scroll, horizontal scroll sections, page transitions | Anything that blocks content for more than 2s, motion that is missing on mobile with nothing in its place, ignoring reduced motion |

Rules for every level:

- **Never go above the profile's level. Going below is always allowed.** If in doubt, pick the lower level.
- **Every page gets its own level.** On a startup site the landing page may be level 2 while pricing, sign-up, checkout, docs and dashboard pages are level 0–1. A school may be level 1, while a one-off anniversary campaign page for that school could be level 2.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, every level becomes level 0, and content still appears in place, fully readable.
- **Phones:** on phones, level 3 drops to 2 and level 2 keeps its set-piece only if it stays smooth on a mid-range Android phone. Test with 4× CPU throttling.

### What moves the level down

Lower the level by one, or more, when any of these is true:

- The audience includes many older people, or people in a hurry or under stress (patients, people dealing with government services, parents paying fees).
- The main job is a task: fill a form, find a phone number, pay, book, read a document.
- Most visitors use low-end phones or expensive mobile data, which is common for broad audiences in Nigeria and much of Africa and South Asia. Keep the first load under about 1 MB.
- Accessibility needs are high: health, government, education, disability services.

### What moves the level up

Raise the level by one, up to the profile's ceiling, only when all of these are true:

- The site itself is proof of what is being sold, for example a creative developer's or a motion designer's portfolio.
- The audience is young or design-literate, and mostly on good devices.
- The owner wants to be remembered more than they need visitors to finish a task.

## Quick table

| Profile | Motion | Colour mood | Type direction |
|---|---|---|---|
| School (nursery, primary, secondary) | **1** | The school's own colours as accent, on calm paper | Friendly, very legible sans; optional sturdy serif for headings |
| University, college, training centre | **1** | Institutional colour plus neutrals | Serif headings with a legible sans |
| Hospital, clinic, pharmacy, health service | **0** | Calm, clean, warm neutrals with one trustworthy accent | Highly legible sans only |
| Government, public service, utility | **0** | Neutral, strong contrast, one accent | Plain, highly legible sans |
| Bank, insurance, pension (service pages) | **1** | Brand colour, lots of white, strong contrast | Sober sans, tabular numbers |
| Law, accounting, consulting firm | **1** | Ink, paper, one deep muted accent | Classic serif headings with a neutral sans |
| Church, mosque, faith organisation | **1** | Warm, welcoming, the organisation's colours | Warm serif or humanist sans |
| NGO, charity, foundation | **1** (2 for one impact story) | Warm neutrals, one hopeful accent | Serif headings, humanist sans |
| Local service business (salon, mechanic, cleaner, logistics) | **1** | The brand's colour, strong and simple | Bold, friendly sans |
| Personal CV or resume site | **1** | Paper and ink, one accent | One good sans, or serif with sans |
| News, blog, magazine | **0–1** | Mostly neutral; colour only for sections or brand | Reading serif for body, sans for UI |
| Docs, dashboard, web app, internal tool | **0** | Neutral greys, one accent, semantic colours | One sans, tabular numbers, a code mono only for real code |
| E-commerce store (general) | **1** | Neutral, letting product photos carry colour | Clean sans |
| Restaurant, café, food business, caterer | **1–2** | Appetite colours drawn from the food | Characterful display face with a clean sans |
| Startup, SaaS, app, fintech marketing page | **2** | Paper and ink with one accent from the product's world | Serif with sans, or one confident sans |
| Real estate developer, property | **2** (listings 1) | Light, architectural, with natural materials | Elegant serif or refined sans |
| Hotel, travel, tourism | **2** | Drawn from the place's photos | Elegant serif with a clean sans |
| Developer or engineer portfolio | **2** (3 if selling creative frontend skills) | Monochrome plus one accent | One confident sans, or serif with sans |
| Fashion, beauty, luxury brand, product drop | **2–3** | Editorial: one or two colours from the collection | High-contrast serif or bold grotesque |
| Designer, studio, agency, photographer portfolio | **3** | Whatever the work needs; often monochrome | Expressive display with a quiet sans |
| Music artist, festival, event, campaign microsite | **3** | Bold, from the artwork or campaign | Expressive display |
| Gaming, esports, tech hardware launch | **3** | Dark, high-contrast, one vivid accent | Bold, wide or technical display |

---

## Profiles in detail

### School (nursery, primary, secondary)

- **Who:** parents and guardians, mostly on phones, many not tech-savvy. Prospective pupils for secondary schools. Staff and alumni come second.
- **They came to:** check admissions and how to apply, fees or how to ask about fees, term dates and the calendar, location and contact details, and news and events. They also want to judge whether the school is safe, serious and caring.
- **Motion budget: 1.** Content fades in once. No smooth scrolling, no scroll scenes, no loaders, no autoplay video, no cursor effects. A parent must reach the phone number in one tap from any page.
- **Colour:** the school's crest or uniform colours as the accent, on a calm paper or white background. Don't use the crest colours at full strength for large backgrounds. Use them for buttons, headings and small marks.
- **Type:** a very legible, friendly sans: Atkinson Hyperlegible, Figtree, Source Sans 3 or Nunito Sans. Optionally a sturdy serif for headings, such as Source Serif 4 or Merriweather. Body text at 17–18px.
- **Imagery:** real pupils, with parental consent, real classrooms, sports days, prize-giving and the actual building. No stock photos of children from another country.
- **Must-haves:**
  - "Apply" and "Call / WhatsApp" visible on every page
  - admissions steps as a numbered list
  - term dates
  - a staff or leadership section with real photos
  - a map and directions
  - a news page that's easy for staff to update
- **Ask the school for:**
  - 5–10 photos (the gate and building, classrooms, pupils at work, sports or prize-giving)
  - the crest and uniform colours
  - fees per class, or at least a "from" figure
  - this year's term dates
  - the head teacher's name and photo
  - phone and WhatsApp numbers
- **Don't:**
  - a hero slider (carousel) with five rotating messages
  - fees hidden in a PDF, or behind "ask us"
  - a phone number set as an image
  - tiny grey text
  - a home page made of motto and mission statement only
  - a page with no photos of the school
  - a giant faded school name in the footer

### University, college, training centre

- **Who:** prospective students (young, on phones), parents, current students, staff and partners.
- **They came to:** find a programme, check requirements, fees and deadlines, apply, and find the portal.
- **Motion budget: 1.** A campaign or open-day page can go to 2.
- **Colour and type:** institutional colour as the accent. Serif headings (Source Serif 4, Newsreader) with a legible sans (Inter, Source Sans 3).
- **Must-haves:**
  - a programme finder with search and filters
  - clear deadlines
  - a prominent "Apply" button
  - links to the student portal and timetable
  - real student stories
- **Don't:** bury the portal link, use mission-statement-only home pages, or autoplay a campus video.

### Hospital, clinic, pharmacy, health service

- **Who:** patients and families, often worried, sometimes in an emergency, of all ages.
- **They came to:** get the emergency number, book an appointment, check opening hours, find the location, see which services are offered, and see whether their insurance (HMO) is accepted.
- **Motion budget: 0.** Nothing moves on its own. Speed and calm are the design.
- **Colour:** warm, clean neutrals with one calm, trustworthy accent, often a deep teal, green or blue. Use red only for emergencies.
- **Contrast:** at least WCAG AA everywhere, and AAA (7:1) for body text where possible.
- **Type:** highly legible sans only: Atkinson Hyperlegible, Source Sans 3 or Inter. Body text at 18px.
- **Must-haves:**
  - the emergency number in the header as a tap-to-call link
  - opening hours
  - booking or a call button
  - a services list
  - real doctors with their names and qualifications
  - accepted insurance
  - a map
- **Don't:** use scroll animation, stock photos of laughing doctors, medical claims without sources, or long PDFs for basic information.

### Government, public service, utility

- **Who:** every citizen, including older people, people with disabilities, people on low-end phones and people who are stressed.
- **They came to:** do one task (apply, pay, renew, report, check status) or find one fact.
- **Motion budget: 0.**
- **Design:** follow the GOV.UK Design System approach: task-first pages, one question per page in forms, plain language, and strong contrast. Use a neutral palette with one accent and a highly legible sans.
- **Must-haves:**
  - a search box
  - the task as the first thing on the page
  - an estimated time ("This takes about 10 minutes")
  - what you need before you start
  - contact details
- **Don't:** use big hero images, slogans, a minister's photo above the task, or any decorative motion.

### Bank, insurance, pension (service and product pages)

- **Who:** customers comparing products, or trying to log in, get help or report fraud.
- **Motion budget: 1** for marketing pages, **0** for anything with forms, accounts or help.
- **Colour and type:** the brand colour, lots of white space and strong contrast. A sober sans with tabular numbers for rates and fees.
- **Must-haves:**
  - a login button top right
  - rates and fees in plain tables
  - fraud and help contacts
  - security reassurance written in plain words
- **Don't:** use playful motion near money, illustrations of floating coins, or hide charges.

### Law, accounting, consulting firm

- **Who:** business owners and individuals with a serious problem who are judging trust.
- **They came to:** find out whether this firm handles their problem, who the people are, and how to contact them.
- **Motion budget: 1.**
- **Colour:** ink, paper and one deep, muted accent: oxblood, forest green, deep navy or bronze.
- **Type:** classic serif headings (Newsreader, Source Serif 4, EB Garamond, Libre Caslon) with a neutral sans.
- **Must-haves:**
  - practice areas, each with its own page
  - partners with real photos and credentials
  - a few real cases or clients, where allowed
  - contact and an office map
- **Don't:** use scales-of-justice stock images, handshake photos, or vague "excellence and integrity" copy.

### Church, mosque, faith organisation

- **Who:** members, visitors thinking about coming, and family abroad watching online.
- **They came to:** check service or prayer times, the location, the livestream and giving, and see upcoming events.
- **Motion budget: 1.**
- **Colour and type:** warm and welcoming, using the organisation's colours. A warm serif or humanist sans.
- **Must-haves:**
  - this week's times on the home page
  - a "Plan your visit" section
  - the livestream link
  - giving details in plain text, so people can copy the account number
  - a map
- **Don't:** use a full-screen video background, lens flares, or put events only on flyer images with no text.

### NGO, charity, foundation

- **Who:** donors, volunteers, partners and the people served.
- **Motion budget: 1.** One impact story can be level 2, for example a scroll through one real person's journey.
- **Colour and type:** warm neutrals with one hopeful accent. Serif headings with a humanist sans.
- **Must-haves:**
  - a "Donate" button on every page
  - real stories with names, shared with consent
  - impact numbers that are true and dated
  - where the money goes
  - registration details
- **Don't:** use poverty-porn imagery or unsourced numbers.

### Local service business (salon, mechanic, cleaner, tailor, logistics)

- **Who:** nearby customers on phones, ready to call.
- **They came to:** check what's offered, the prices, the area served and the opening hours, and to call or WhatsApp.
- **Motion budget: 1.**
- **Colour and type:** one strong brand colour and a bold, friendly sans.
- **Must-haves:**
  - a tap-to-WhatsApp and tap-to-call bar fixed at the bottom on phones
  - a price list
  - real photos of the work
  - reviews
  - the areas covered
- **Don't:** make a one-page site where the phone number only appears in the footer.

### Personal CV or resume site

- **Motion budget: 1.**
- **Must-haves:** the person's name and role at the top, real experience with dates, a downloadable PDF, and contact details.
- **Colour and type:** paper and ink with one accent. One good sans, or a serif with a sans.

### News, blog, magazine

- **Who:** readers.
- **Motion budget: 0–1.** Typography is the design.
- **Type:** a reading serif for body text (Source Serif 4, Newsreader, Literata) at 18–20px with a 65–72 character measure. Sans for the UI.
- **Must-haves:**
  - a clear date and author
  - reading time
  - related posts
  - fast loading
- **Don't:** use scroll animations on article text, or let popups interrupt reading.

### Docs, dashboard, web app, internal tool

- **Who:** people doing work, again and again.
- **Motion budget: 0.** Motion is only for feedback (150–200ms), such as a panel opening or a row being added.
- **Colour and type:**
  - neutral greys, one accent, and semantic colours for success, warning and error
  - one sans with tabular numbers
  - monospace only for real code, IDs and logs
- **Must-haves:**
  - dense but calm layouts
  - keyboard support
  - empty, loading and error states for everything
- **Don't:** use marketing-page styling, hero images, or entrance animations on data.

### E-commerce store (general)

- **Who:** shoppers comparing items and prices, mostly on phones.
- **Motion budget: 1.** Motion belongs on product imagery only: an image swap on hover, a zoom.
- **Colour and type:** neutral, so the product photos carry the colour. A clean sans.
- **Must-haves:**
  - fast product grids
  - real prices
  - delivery and returns information near the price
  - trust signals (reviews, payment methods)
  - WhatsApp ordering where that's how customers actually buy
- **Don't:** use loaders, scroll-jacking, or slow hero videos before the products.

### Restaurant, café, food business, caterer

- **Who:** hungry people on phones, deciding quickly.
- **They came to:** see the menu and prices, opening hours and location, order or reserve, and see what the food looks like.
- **Motion budget: 1**, or **2** for a brand-led place with great photography (one food-journey set-piece).
- **Colour:** appetite colours taken from the food itself: chilli red, palm-oil orange, cream, deep green.
- **Type:** a characterful display face for headings with a clean sans.
- **Must-haves:**
  - the menu as real HTML text, not a PDF or image
  - an order button (WhatsApp, or a delivery app)
  - opening hours
  - a map
  - real food photos, shot in daylight
- **Don't:** use stock food photos, or a menu only as a photo of a printed menu.

### Startup, SaaS, app, fintech marketing page

- **Who:** potential users and investors, often on good devices; judges at a hackathon.
- **Motion budget: 2.** One signature set-piece that demonstrates the product's one truth (see SKILL.md, step 3). Pricing, sign-up and docs pages are level 0–1.
- **Colour:** paper and ink with one accent from the product's world. See `color.md`.
- **Type:** serif with sans, or one confident sans.
- **Must-haves:**
  - what it does in one sentence
  - the core interaction (search, calculator, demo) above the fold
  - how it works
  - honest proof (real numbers, real users, or "in beta")
  - pricing, if it's paid
- **Don't:** use three icon cards, fake logos of customers you don't have, or invented statistics.

### Real estate developer, property

- **Motion budget: 2** for a development's showcase page (walk-through set-piece). **1** for listings and search.
- **Colour and type:** light and architectural, with natural material tones. An elegant serif or refined sans.
- **Must-haves:**
  - real photos or honest renders labelled as renders
  - floor plans
  - price ranges or "from" prices
  - the location on a real map
  - payment plans
  - contact or WhatsApp

### Hotel, travel, tourism

- **Motion budget: 2.**
- **Colour and type:** colours drawn from the place's own photos. An elegant serif with a clean sans.
- **Must-haves:**
  - booking or dates at the top
  - real room photos
  - prices
  - location
  - reviews

### Developer or engineer portfolio

- **Who:** recruiters, founders and clients judging skill and taste in about 30 seconds.
- **Motion budget: 2.** Level **3** is allowed if the person sells creative frontend or motion work, because then the motion is the proof.
- **Colour and type:** monochrome plus one accent. One confident sans, or a serif with a sans.
- **Must-haves:**
  - name, role and the one thing they're best at
  - 3–5 real projects, each with a case study covering the problem, what they did and the result
  - contact (email and WhatsApp) that works on phones
- **Don't:** use skill bars, "100% passion" copy, or link to private source code.

### Designer, studio, agency, photographer portfolio

- **Motion budget: 3.** The site is the sample. The work must still load fast and be viewable without the effects.
- **Colour and type:** whatever the work needs, often monochrome so the work shows. An expressive display face with a quiet sans.

### Music artist, festival, event, campaign microsite

- **Motion budget: 3.**
- **Colour and type:** bold, taken from the artwork or campaign. Expressive display type.
- **Must-haves:** dates, tickets or streaming links in the first screen, and a lineup or tracklist as real text.

### Gaming, esports, tech hardware launch

- **Motion budget: 3.**
- **Colour and type:** dark, high-contrast, one vivid accent. Bold, wide or technical display type.
- **Must-haves:** the product or game shown in motion, specs as real text, and a buy, pre-order or download button.

### Not on this list?

Find the closest profile by asking three questions, and take the lowest level they point to:

1. Is the visitor here to **do a task** (level 0–1), to **be persuaded** (1–2), or to **be impressed** (2–3)?
2. Is the visitor likely to be **stressed, older or on a cheap phone**? Then lower the level.
3. Is the site itself the **proof of the skill** being sold? Then a higher level is allowed.
