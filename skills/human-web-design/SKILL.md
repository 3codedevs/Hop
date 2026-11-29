---
name: human-web-design
description: Design and build websites that look like a skilled human designer made them for their real audience, not an AI template. Use this skill whenever someone asks to build, redesign, restyle, polish or "make beautiful / professional / premium / modern / less generic" any website or web page: a school, clinic, church, restaurant, shop, law firm, NGO, government service, startup, app landing page, portfolio, event or brand site. Also use it when they ask for a design system or visual direction, want design inspiration (Pinterest, galleries, mood boards), or ask whether a site looks AI-generated, even if they never say "design". Covers matching the design to the site type and audience (including how much animation is appropriate), gathering inspiration, colour, typography, layout, real photos and maps, motion, copy, and checking the result with screenshots.
---

# Human web design

Most AI-made websites look alike: the same trendy fonts, a pastel card for every feature, glass navbars, gradient blobs, uppercase monospace labels, everything animating, and em dashes in every sentence. People recognise these tells immediately and read them as "template", so the business feels untrustworthy.

There's a second failure that is just as common: **a design that ignores who the site is for.** A school gets a cinematic scroll story. A clinic gets a loader. A law firm, a bakery and a nursery all get the same dark "premium" look. A human designer would never do that, because they start from the visitor.

This skill is the method used to redesign a real Lagos commuting product (Hop), extended to work for any kind of site. It works with any stack. Code examples use React, Tailwind v4 and framer-motion because they're common. The reasoning carries over to plain HTML and CSS, WordPress, Vue, Svelte or anything else.

The core idea: **design for the visitor first, show restraint everywhere, and add one memorable thing that comes from the subject itself, but only as much as the audience can take.** A site looks designed by a person when:

- every element has a reason to exist
- the type is set with care
- the images and data are real
- the motion suits the people using it

## Stop: ask before you build

**Your first reply must be questions, not a website.** This rule applies even when the request looks complete. "Build a website for X" tells you the type, but not the content, photos, colours or taste. Building without them produces a generic site with placeholder numbers, no photos and invented colours. That's the opposite of what this skill is for.

In your first reply, do three things in **one** message:

1. **State what you understood** in two lines: the site type, the profile and motion budget from `references/site-types.md`, and the visitors' one job.
2. **Ask for the real content**, as a short numbered list the user can answer quickly. Ask only what applies to the profile:
   - the brand: logo, colours, crest or uniform colours, or "none yet"
   - **photos**: their own photos of the place, people, product or work. Ask "Can you send 5–10 photos?" and explain that real photos matter more than anything else
   - **real facts**: phone, WhatsApp, email, address, hours, prices or fees, dates, names
   - **inspiration**: a Pinterest board link or screenshots of 3–5 sites or designs they like. Give them 2–3 search terms from `references/inspiration.md` for their site type
   - anything the profile's must-haves need that the request didn't include (for a school: term dates, the head teacher's name)
3. **Offer a default:** "Or say *go ahead* and I'll build with clearly marked placeholders that you can fill in later."

Then **wait for the answer.** Only skip asking when the user has already given content and references in the same message, or has said "don't ask, just build".

If they say go ahead without content:
- mark every placeholder visibly in the page, for example `[Your phone number]` or a grey photo box labelled "Photo: front gate of the school"
- never use a fake-looking real value such as `+234 000 000 0000`, `example.com` or invented prices
- end your reply with a list of every placeholder to replace

After the user answers, write the six-line direction brief (step 2). Show it, then build. A one-line "Looks good" from the user is enough to go ahead.

## The method

Work through these steps in order. Steps 0 to 3 are thinking. That's where most of the quality comes from, so don't skip to code.

### 0. Know who it's for

Before anything visual, write a short brief. Ask the user for anything you can't find out:

- **Site type:** school, clinic, restaurant, startup and so on.
- **Visitors:** who they are, their age, their device and their connection. "Parents in Lagos on mid-range Android phones and mobile data" is a brief. "Users" is not.
- **The one job:** what visitors most often come to do (find the fees, book, order, judge a portfolio), and what the owner wants them to do.
- **Tone:** three words (for example calm, caring and serious).
- **Constraints:** an existing brand or logo, content they actually have, accessibility needs, who will update the site.

Then open `references/site-types.md`, find the matching **profile** and copy its settings into the brief:

- the **motion budget** (0 Still, 1 Quiet, 2 One moment, 3 Expressive)
- the colour mood and type direction
- the must-haves and the don'ts

**The motion budget is a hard ceiling.** For example:

- school, clinic, church, government or a dashboard: **no** scroll set-piece, smooth-scroll library or loader
- startup landing page: one set-piece
- design studio portfolio: can be expressive

When unsure, take the lower level. Each page can have its own level: pricing, forms and checkout are always 0–1.

If the user hasn't said what kind of site it is or who it's for, ask before designing. It's the one question that changes everything else.

### 1. Find the one truth

Write one sentence that says what is true about this business or product that isn't true of its competitors. For Hop: "the best way across Lagos depends on the hour you leave." For a school, it might be: "every pupil reads fluently by the end of Primary 2." Everything else hangs off this sentence: the headline, the signature moment and which facts to show.

Also list what is real and specific:

- places, prices, people, numbers, dates, constraints
- Hop: "BRT 102 boarding at Fadeyi", "danfo fares from ₦300"
- a school: "Admissions for September close on 30 June"

Specific detail is the strongest signal that a human who knows the subject made the page. Generic claims ("excellence", "seamless", "world-class") are the strongest signal of the opposite.

### 2. Gather inspiration

Read `references/inspiration.md`. Collect 8–15 references in this order:

1. **The user's own references** come first: links, screenshots, a brand they like.
2. **Pinterest**, through the user. Pinterest shows automated browsers a login wall, so don't claim to have searched it if you only saw that. Ask the user for a Pinterest board or screenshots, and give them the search terms from `inspiration.md` for their site type. If you control a browser they're logged into, and they asked you to use it, search there.
3. **Design galleries** that open without a login: Siteinspire (by category), Land-book (by page type), One Page Love, Lapa Ninja, Fonts In Use. Browse the category that matches the profile, not the home page. Home pages favour flashy level 3 sites.
4. **Real competitors** in the same industry and city. Note what this audience expects (fees, WhatsApp, HMO lists, menus) and what they all do badly.
5. **Skills** for technique. Install the finder with `npx skills add vercel-labs/skills@find-skills`, then search by technique (`npx skills find frontend design`, `npx skills find animation`, `npx skills find accessibility`). Vet each one (installs, source, read its SKILL.md) before installing. Skills teach technique; the site profile still decides direction and motion.

Study the references properly instead of guessing from memory. Render them, scroll through them, take screenshots, and record their fonts, colours, CSS variables and animation libraries. `scripts/audit.mjs` does this.

**Discard any reference whose motion is above the profile's budget, however good it looks.**

Then write a **six-line direction brief**: For, Feel, Colour, Type, Imagery, and "From refs". The last line names the specific mechanism you're borrowing and from which reference. Show the brief to the user and get a yes before building. There's an example in `inspiration.md`.

Never recreate a specific site, and never use Pinterest pins or gallery screenshots as images on the site. Borrow principles and mechanisms, not layouts, art or branding.

### 3. Choose a direction

The profile sets the frame. Within it, pick the layout direction:

| Motion budget | Reliable direction |
|---|---|
| **0 Still** | Task-first. The main task or fact in the first screen, plain sections, strong type and contrast, no hero image unless it carries information. (GOV.UK is the model.) |
| **1 Quiet** | Warm and clear. A real photo and one clear sentence in the hero, the visitor's main tasks as obvious buttons, then numbered sections with real content. Character comes from type, colour and photography, not motion. |
| **2 One moment** | A calm, light page with one or two dark chapters. The light sections sell the product; the dark chapter carries the one signature set-piece. |
| **3 Expressive** | The site is the show. Full-bleed media, bold type, a cinematic sequence, but the work and the contact details are still reachable in one tap, and everything works with motion off. |

**At level 2 and 3 only**, design the **signature set-piece**: one scroll-driven interaction built from the one truth. Find the variable that matters most and let scrolling control it:

| Product | Variable | Set-piece |
|---|---|---|
| Commuting (Hop) | Time of day | Scroll moves a clock from 06:00 to 22:00 over a city photo that fades from day to night; the best route and fare update each hour |
| Food ordering | The order's journey | Scroll follows one order from kitchen to doorstep |
| Fashion drop | The garment | Scroll turns the garment, or zooms from look to fabric |
| Savings or investing | Years | Scroll grows the balance year by year |
| Property | Walking through | Scroll walks from the street into the room |
| City or travel guide | Light | Scroll changes the city from day to night |

One set-piece per page. Two compete, and both feel like gimmicks.

**At level 0 and 1, the memorable thing is content, not motion.** Examples:

- a school's real "day in Primary 3" photo story
- a clinic's clear "what happens at your first visit"
- a restaurant's menu with beautiful photos and honest prices

If the user's taste is unclear (light or dark, playful or sober, which accent), ask one short question with two or three concrete options. If they already chose, don't reopen it.

### 4. Set the colours and tokens

Read `references/color.md`. Put every colour, font and easing curve in one place (CSS custom properties, or a Tailwind v4 `@theme` block) and use only those names in components. `references/tokens.css` is a starting point. Scattered hex values make the palette drift, and that's a visible tell.

- **Accent from the subject's own world:** the school's crest, the restaurant's food, the brand's logo, the city. Not from a trend.
- **Neutrals do most of the work:**
  - a paper background (warm off-white, or white for shops and dashboards)
  - near-black ink, never pure black
  - a muted grey for secondary text
  - a hairline colour
- **Proportions of about 60–30–10:** neutral background, ink and images, then accent. The accent goes on the primary button and one signal element, not on headings, backgrounds and every icon.
- **Contrast is non-negotiable:**
  - 4.5:1 for body text and 3:1 for large text and controls
  - 7:1 on body text for health, government and education sites
  - bright accents (orange, yellow) fail as text on white, so keep a deeper version for text
- **Radius:** pick one (about 12–24px for cards, fully rounded for pills) and keep it.
- **Easing:** one curve, `cubic-bezier(0.16, 1, 0.3, 1)`. Durations come from the motion budget (see `motion.md`).
- **Layout shell:**
  - max width about 1200–1320px
  - side gutter `clamp(20px, 4vw, 56px)`
  - section padding of 64–144px, less on task-first sites

### 5. Set the type like a person would

Typography is where AI-made sites give themselves away most, and where a little care pays most. Read `references/typography.md`, and take the type direction from the site profile.

- **Two families at most.** Either a serif for headlines plus a clean sans for everything else, or one confident sans for everything. Match the profile:
  - **legibility first** for health, government, schools and dashboards: Atkinson Hyperlegible, Source Sans 3, Inter or Figtree
  - **editorial** for products with a story, law and publishing: Newsreader or Source Serif 4 with Inter Tight
  - **expressive display** only for level 3 profiles
- **Avoid template-signature combinations:** Syne with Instrument Serif italics and uppercase mono labels, or Space Grotesk on everything. See `references/ai-tells.md`.
- **Emphasis with real italics**, not grey text, gradient text or a third font.
- **Sentence case** for labels, buttons, captions and navigation. No letter-spaced uppercase monospace labels.
- **No monospace for decoration.** For aligned numbers, use the body font with `font-variant-numeric: tabular-nums`.
- **Sizes:** body text at 16–18px (18px for older audiences), with line-height around 1.55 and a line length of 60–75 characters.
- **Tracking scales with size:** about −0.02em on large headlines, 0 on body.
- **Typesetting details:**
  - `text-wrap: balance` on headings and `pretty` on paragraphs
  - curly quotes
  - closed en dashes in ranges (₦900–1,300, 09:00–19:00)
- **Glyph coverage:** check that the fonts include ₦, ₹, € and accented names.

### 6. Lay it out

- **Phone first** when the audience is mostly on phones, which most broad audiences are. Design the 390px layout, then expand.
- Put the **visitor's main task in the first screen:** Apply, Book, Order, Call, WhatsApp, the fees, the opening hours. On phones, consider a fixed bottom bar with the one or two main actions.
- Start every section from a grid. Asymmetric splits (7/5) look more designed than everything centred.
- Prefer **numbered rows separated by hairlines** over stacks of coloured cards. Three equal cards with an icon each is the most common template pattern there is.
- **The hero has one job:** one clear headline, one sentence of support, the main action, and one real photo with a caption. No carousels: people don't wait for slide 3.
- **Navigation:** solid and slim, with a wordmark, four to six links and one primary button. No translucent glass navbars. Over long pages, a 2px progress bar can help.
- **Footer:** contact details as real text (tap-to-call, a WhatsApp link, an address with a map link), opening hours, and the key links again. **No oversized faded brand name at the bottom by default.** It's become one of the most common AI-site endings. Use it only on level 2–3 brand, portfolio or product sites, and only when the brand name is worth remembering. A school, clinic or shop footer is for information.

`references/patterns.md` has section patterns, each tagged with the motion budget it needs.

### 7. Use real things

- **Photography:** use real photos of the actual subject (the school, the food, the city, the people).
  - The client's own photos beat everything. Ask for them.
  - With no budget, use free Unsplash or Pexels photos. Check every candidate by eye, because titles lie and "Lagos" results are often not Lagos.
  - Keep only free-licence images, resize them to about 1600–2400px wide, write descriptive `alt` text, and credit the photographers.
  - Photos of children need the school's or parents' consent.
- **Data:** show real places, real prices as honest ranges, real dates and real names. Never invent statistics, testimonials, client logos or fake telemetry (coordinates, "ENGINE v1", status chips).
- **Maps:** if location matters, use a real map. A simple embedded map or a "Get directions" link is right for most level 0–1 sites. `references/real-maps.md` has a free, custom-styled MapLibre recipe for sites where the map is central.
- **Missing content:** if you don't have real content for a section, ask for it or leave the section out. Don't fill it with "Our Mission / Our Vision / Our Values" filler.

### 8. Motion within the budget

Read `references/motion.md`. Every recipe there is tagged with the lowest budget it's allowed at.

- **Level 0:** only feedback motion (hover, focus, press, opening menus and accordions, 150–200ms).
- **Level 1:** plus blocks that fade and rise once on entry. Plain CSS and an IntersectionObserver are enough; no motion library is needed.
- **Level 2:** plus Lenis smooth scroll, masked headline rises, one paragraph fill, and **one** sticky, scroll-scrubbed set-piece that never plays on its own.
- **Level 3:** plus skippable intros under 2s, WebGL, video chapters, custom cursors and page transitions, with everything still reachable and fast.
- **At every level:**
  - Cut decorative loops: text scramble, blinking colons, pinging dots, marquees, floating blobs, tilt-on-hover cards.
  - Never hide the main heading, prices, contact details or the primary button behind an animation.
  - Respect `prefers-reduced-motion`: content appears immediately and in place.

### 9. Write like a person, for these people

- Write in the voice of the profile:
  - **school:** warm and reassuring, for parents
  - **clinic:** calm and clear
  - **law firm:** precise
  - **restaurant:** appetising and direct
  - **startup:** specific and confident
- Short, specific, concrete sentences. Real numbers, places and dates.
- Avoid:
  - an em dash in every sentence
  - "X lies. Y doesn't."
  - "Unlock / Elevate / Seamless / Supercharge / World-class"
  - "✨"
- Plain English in the interface: "Saves ₦3,200 and 18 minutes over ride-hailing", not "Saves ₦3,200 & 18 min vs ride-hail".
- Use the words the audience uses: "fees" not "tuition investment", and "WhatsApp us" where that's how people actually get in touch.
- Label estimates honestly ("About ₦900–1,300"), and say when another option is better.

### 10. Check it by looking

Don't report a design as done from the code alone. Build it, run it and look at it.

1. Build and lint cleanly.
2. Screenshot it with `scripts/audit.mjs` at 1440×900 and 390×844, scrolling screen by screen, and look at every screenshot. Check for:
   - overlaps and clipped italics
   - widowed words in headlines
   - text running off cards on mobile
   - empty or broken sections
   - horizontal scrolling on mobile
3. **Fit check:** compare the result with the brief from step 0.
   - Can a visitor do the one job from the first screen on a phone?
   - Does any motion exceed the budget?
   - Would the audience recognise it as for them?
4. **Slow phone check:** load it with 4× CPU throttling and a "Fast 3G" network in Chromium. Content should be usable within about 3 seconds, and level 2 set-pieces should stay smooth. If not, simplify.
5. **Contrast check:** measure every text and background pair. Don't eyeball it.
6. Scrub any set-piece forwards and backwards and confirm it returns to the same state.
7. Load once with reduced motion and confirm everything is visible and in place.
8. Watch the console for errors.
9. Compare with the checklist in `references/ai-tells.md` and fix anything that matches.

Known traps:
- **Third-party CSS:** CSS that isn't in a cascade layer beats Tailwind v4 utilities. A map library setting `position: relative` on its container can collapse it to 0px high.
- **WebGL screenshots:** headless Chromium with SwiftShader flags can hang on WebGL screenshots. Use the default launch.
- **Screen readers:** a scramble or count-up animation can hide the real text from screen readers, unless the real text is also in an `sr-only` element.

## Scripts

- `scripts/audit.mjs` renders one or more URLs in headless Chromium (Playwright). It saves a screenshot per screen while scrolling, plus a mobile screenshot, and writes `probe.json` with:
  - computed fonts, colours and CSS custom properties
  - keyframes and running animations
  - detected libraries (Lenis, GSAP, three.js)
  - image alt-text gaps
  - the heading outline

  Use it to study references and to check your own build.

  ```bash
  npm i -D playwright && npx playwright install chromium
  node scripts/audit.mjs ./shots https://example.com http://localhost:5173
  ```

## References

Read these when you reach the matching step:

| File | Read it when |
|---|---|
| `references/site-types.md` | **Always, at step 0.** Profiles for 20+ site types, motion budgets, and what raises or lowers them |
| `references/inspiration.md` | Gathering references: Pinterest, galleries, competitors, skills, the direction brief (step 2) |
| `references/color.md` | Building the palette, contrast, dark mode (step 4) |
| `references/tokens.css` | Starting the token file (step 4) |
| `references/typography.md` | Choosing fonts and setting type (step 5) |
| `references/patterns.md` | Section patterns, tagged by motion budget (steps 3 and 6) |
| `references/real-maps.md` | The page needs a custom map (step 7) |
| `references/motion.md` | Any animation, tagged by motion budget (step 8) |
| `references/ai-tells.md` | Reviewing the result (step 10), or when a user asks "does this look AI-made?" |
| `references/case-study-hop.md` | You want a worked example of the whole method (a level 2 product site) |

## Before you call it done

- [ ] The first reply asked for content, photos, brand and inspiration (or the user had already given them, or said "just build")
- [ ] No fake-looking real values (000 phone numbers, example.com, invented prices); every placeholder is visibly marked and listed in the reply
- [ ] The brief names the site type, the visitors, their device and the one job; the profile and motion budget come from `site-types.md`
- [ ] The visitor's main task is in the first screen on a phone
- [ ] References were really collected (and Pinterest was used through the user, not claimed); the direction brief names what was borrowed from where
- [ ] One sentence states the one truth, and the headline comes from it
- [ ] Tokens in one place; one accent from the subject's world; every text pair passes contrast
- [ ] Two font families at most, chosen for this audience; real italics; sentence case; no decorative monospace
- [ ] Real photos (checked, licensed or the client's, credited, with alt text), real data, no invented stats or testimonials
- [ ] Motion stays within the budget on every page; at most one set-piece; everything works with reduced motion
- [ ] Copy is specific, in the audience's own words, with no AI-tell phrases
- [ ] Screenshots at desktop and mobile were taken and looked at; the slow-phone check passes
- [ ] Build, lint and console are clean
