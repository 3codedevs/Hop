# Finding inspiration

Designers rarely start from a blank page. They collect references first: a mood board of sites, posters, packaging, photos and type they like. Then they write down why each one works. This file shows an AI agent how to do the same, honestly, and with the tools that actually work.

**Do this after step 0.** You need the site profile (`site-types.md`) first, because the search queries depend on it. Inspiration for a school site and for a fashion drop are different searches.

## The order to work in

1. **The user's own references.** Links, screenshots, a Pinterest board, a competitor they admire. These outrank everything else, because they show the user's taste.
2. **Pinterest**, through the user (see below).
3. **Design galleries** that an agent can open directly.
4. **Real competitors** in the same industry and city. They show what this audience expects, and what to do better.
5. **Skills** from the skills ecosystem, for technique (see "Skills" below).
6. **Your own knowledge**, used to judge all of the above against the site profile.

Stop collecting when you have about 8–15 strong references. More than that blurs the direction.

## Pinterest

Pinterest is where many working designers build mood boards. It's great for mood, colour, type and layout ideas from outside the web: posters, packaging, signage, interiors and photography. Those are where non-template ideas come from.

**What works for an agent, and what doesn't** (tested November 2026):

- Pinterest search and topic pages show a **login wall to automated browsers**. A headless browser sees "Log in to see more" and no pins. Don't pretend to have searched Pinterest if you only saw the login wall.
- What works:
  1. **Ask the user for a board.** This is the best option. Say something like: "Make a Pinterest board with 10–20 pins you like the look of, for this site, and send me the link or screenshots." Give them the search terms below to use. Open a shared board link in the browser. If it shows the login wall, ask for screenshots instead.
  2. **A logged-in browser.** If you control a real browser session the user is already logged into (for example a Chrome extension or computer-use tool), you can search Pinterest there. Only do this when the user asked you to use their browser.
  3. **Web search.** A search like `site:pinterest.com school website design` returns pin titles and descriptions. That's useful for ideas, but you can't see the images, so treat it as weak evidence.

**Search terms to give the user, or to use yourself.** Combine the site type with a mood word and a medium:

| Goal | Search terms |
|---|---|
| Overall look | `<site type> website design`, `<site type> web design inspiration`, `<industry> landing page` |
| Mood | `<mood> web design` (calm, editorial, warm minimal, brutalist, playful, luxury) |
| Colour | `<mood> color palette`, `<industry> brand colors`, `<city or country> color palette` |
| Type | `editorial typography`, `serif and sans pairing`, `<mood> typography poster` |
| Brand | `<industry> brand identity`, `<industry> logo and stationery` |
| Photography | `<industry> photography`, `<city> street photography` |
| Mobile | `<site type> mobile app ui`, `mobile website design <industry>` |

Examples by profile:

- School: `primary school website design`, `school brand identity`, `kids education web design calm`
- Clinic: `clinic website design`, `healthcare brand identity minimal`, `calm teal color palette`
- Restaurant: `restaurant website design`, `west african restaurant branding`, `food menu typography`
- Startup: `saas landing page editorial`, `fintech brand identity`, `product landing page minimal`
- Portfolio: `developer portfolio website`, `designer portfolio editorial`, `creative portfolio layout`

**Rules:**

- Pins are for **inspiration only**. Never download a pin and use it on the site. Pin images are other people's work, usually without a licence. Use your own, licensed or the client's images.
- Many pins of "website designs" are Dribbble concept shots that were never built. They often have tiny text, low contrast and no real content. Borrow their mood, not their usability.
- Write down why each reference works (see "From references to a direction" below). A folder of pretty pictures is not a direction.

## Design galleries an agent can open

Tested in a headless browser in November 2026:

| Gallery | What it's good for | Works headless |
|---|---|---|
| **Siteinspire** (siteinspire.com/websites) | Real sites, filterable by category (education, portfolio, minimal and more). Best for finding sites by type | Yes. Example: `siteinspire.com/websites/category/education` |
| **Land-book** (land-book.com) | Real sites sorted by page type: `/design/landing-page`, `/design/portfolio`, `/design/ecommerce`, `/design/pricing-page`, `/design/about-us-page`, `/design/blog` | Yes |
| **One Page Love** (onepagelove.com) | One-page sites, portfolios, events | Yes |
| **Lapa Ninja** (lapa.ninja) | Landing pages, sorted by category | Yes |
| **Fonts In Use** (fontsinuse.com) | Real type pairings in the wild: search a font to see it used well | Yes |
| **Mobbin** (mobbin.com) | Real app and web UI flows: sign-up, checkout, onboarding | Home page yes; most screens need an account |
| **Savee** (savee.com), **Cosmos** (cosmos.so) | Mood-board style feeds, like Pinterest for designers | Yes, feeds partly visible |
| **Recent** (recent.design, formerly Godly) | Bold, high-motion sites. Good for level 3 profiles only | Yes |
| Awwwards, Dribbble, Behance | Award sites and concept shots | **Blocked or partial** for bots. Ask the user for links or screenshots |

How to use a gallery:

1. Pick the category that matches the site profile. Don't browse the home page, which favours flashy level 3 sites.
2. Open 5–10 candidates and screenshot them with `scripts/audit.mjs`. It also records their fonts, colours and animation libraries.
3. Throw out anything whose motion level is above the profile's budget, however good it looks.

## Real competitors

Search for the same kind of site in the same place: `best schools in Lekki`, `private clinics in Abuja`, `restaurants in Yaba`. Open the top 3–5 real sites.

- Note what this audience expects to find: fees, WhatsApp, HMO lists, menus. Your site must have those too.
- Note what they all do badly: hidden phone numbers, PDF menus, carousels, stock photos. That's your chance to stand out.
- Never copy a competitor's copy, photos or layout.

## Skills

The open agent-skills ecosystem has skills for design techniques: frontend design, Tailwind, animation, accessibility, specific frameworks. Use them to learn techniques. Don't let them choose the direction: the site profile and the references decide that.

1. **Install the finder** once, if it's not installed:
   ```bash
   npx skills add vercel-labs/skills@find-skills
   ```
2. **Search by technique**, not by "make it beautiful":
   ```bash
   npx skills find frontend design
   npx skills find tailwind
   npx skills find animation
   npx skills find accessibility
   npx skills find <framework you're using>
   ```
   You can also browse the leaderboard at https://skills.sh/.
3. **Vet before installing.**
   - Prefer 1,000+ installs and known sources (`anthropics/skills`, `vercel-labs/agent-skills`).
   - Read the skill's `SKILL.md` before installing it.
   - Don't run a skill's scripts without reading them. Skills can contain code.
4. **Resolve conflicts.** If an installed skill says something that conflicts with this one, follow this skill on direction, motion budget and AI tells. Follow the other skill on technique: framework APIs, accessibility rules.

Skills that worked well with this method: Anthropic's `frontend-design` skill (`npx skills add anthropics/skills@frontend-design`) for aesthetic direction.

## From references to a direction

After collecting, write a **direction brief** of six lines, show it to the user and get a yes before building:

```
For:      Parents of pupils at a Lekki primary school, mostly on phones (profile: School, motion 1)
Feel:     Calm, warm and caring, like a good teacher's classroom, not a corporation
Colour:   Warm paper, school navy #1C2D5A as accent, sunflower yellow only for small highlights
Type:     Figtree for everything, 18px body; Source Serif 4 italic for the motto only
Imagery:  Real pupils and classrooms (with consent), daylight, eye level
From refs: Numbered admissions steps (ref 3), big tap-to-call bar on phones (ref 7), term dates as a simple table (ref 2)
```

The last line matters most. Name the **specific mechanism** you're borrowing from each reference, and from which one. "Inspired by ref 3" isn't enough.

Then check the brief against the site profile. If any line breaks the profile (a level 3 loader on a school site, say), change the line, not the profile.
