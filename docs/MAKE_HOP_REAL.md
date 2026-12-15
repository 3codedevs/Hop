# Making Hop real: systems analysis and plan

*Team 3code · written 14 December 2026 · after Hop won 1st place in the Claude Builder Club challenge at Miva*

The demo proved the idea. This document plans the move from a demo to a product real people in Lagos can rely on: what changes, which tools to use, what the law asks of us, what it costs, and in what order to build.

Numbers marked **(check)** come from research but must be confirmed with the provider before we rely on them.

---

## 1. Where Hop is today

| Part | Today | To be real |
|---|---|---|
| Road routes | Real: 1,711 routes from OpenStreetMap | Keep, and keep adding places |
| Traffic | **Simulated** model by hour | Live readings and our own trip data |
| Bus, BRT, danfo, ferry, keke | Estimated fares and timetables | Our own surveyed data, updated as fuel prices change |
| Ride-hail prices | Fare model, calibrated once (2026 prices) | Calibrated every month with real receipts |
| Accounts and saved places | Browser storage only | Real accounts on a server |
| Rentals, owners, bookings | Demo with a test card | Real owners, real payments, real ID checks |
| ID check | Pretend | A licensed ID-check provider |
| Live trip and rerouting | Replay at 30–120× speed | Real GPS during a real trip |

**Main point:** Hop's engine (planner, "when to leave", "ride or rent") is already real code. What's fake is the **data going in** and the **money and identity side** of rentals. Most of the work is data and trust, not screens.

---

## 2. Recommended scope: three phases

Making everything real at once is how student projects die. Ship in order of risk:

| Phase | What becomes real | Why first |
|---|---|---|
| **1. Real commute advice** | Live traffic, real fares, accounts, saved trips, alerts ("leave in 10 minutes") | No money or cars involved, so it's low legal risk. Proves people trust Hop's advice. |
| **2. Real rentals with partner fleets** | Rent a car (with or without a driver) from 1–3 existing rental companies, with real payment and ID checks | Partners already have cars, insurance and trackers. We avoid the hardest part of peer-to-peer. |
| **3. Peer-to-peer and Driver days** | Private owners list cars; scheduled drivers | Needs insurance, disputes and damage handling we'll only understand after phase 2 |

**Recommendation:** commit to phase 1 now, and start talking to rental companies for phase 2 while building it.

---

## 3. Recommended tech stack

### Keep what works

| Layer | Choice | Why |
|---|---|---|
| App | **React 19 + Vite + TypeScript + Tailwind v4** (current) | Works, the team knows it, no rewrite |
| Map | **MapLibre + OpenFreeMap tiles + Hop's own style** (current) | Free, no per-view charges |
| Routes | **OpenStreetMap roads via OSRM** (current script) | Free and real. Re-run when adding places. |
| API | **Vercel Functions** (current `api/` folder) | Already deployed |

### Add

| Need | Recommendation | Notes |
|---|---|---|
| **Database, accounts, files** | **Supabase**: Postgres with **PostGIS** for places and routes, Auth with email sign-in codes, Storage for car and pickup photos, row-level security | The same stack as Mira, so no learning curve. I couldn't confirm an Africa region, so pick **London (eu-west-2)**, Europe's closest major region to Lagos, and measure the speed from Lagos. |
| **Phone app** | **PWA first** (installable from the browser, works offline for saved trips), then wrap with **Capacitor** for the Play Store if needed | About 85–87% of Nigerian phones are Android, many of them budget Tecno, Infinix and Itel phones. A light PWA beats a heavy app store download. Don't rewrite in React Native. |
| **Live traffic** | **Google Routes API** (the code for it is already in `server/liveTraffic.ts`) | The only live source I could confirm for Lagos. 10,000 free requests a month (Essentials), then about $5 per 1,000 (check). It needs a billing card, so a virtual dollar card from a Nigerian fintech may solve the "no card" problem. **Azure Maps, TomTom and HERE all have no live Nigeria traffic right now** (Azure's page says it's "temporarily unavailable"). |
| **Login codes** | **Resend** for one-time sign-in codes by **email**, plugged into Supabase Auth as its email sender | Cheaper and simpler than SMS: no Do-Not-Disturb routing and no per-message telco fees. Resend has a free tier (check the current limits) and good deliverability. The trade-off: some Lagos commuters check email less than SMS, so codes must be short and the email small. We can add phone sign-in later if the pilot shows people struggle. |
| **Trip alerts** | **Push notifications** (Web Push from the installable app, standard VAPID keys, no paid service) for "leave now" alerts | Free, instant and no business verification needed. Works well on Android Chrome (about 86% of Nigerian phones). On iPhone it only works once Hop is **added to the home screen** (iOS 16.4+), so the install prompt matters. Some budget Android phones (Tecno, Infinix, Itel) delay notifications to save battery, so the app shows how to allow Hop in battery settings. WhatsApp alerts can be added later as a paid backup if the pilot shows missed alerts. |
| **Automatic prices** | A **daily scheduled job** (Vercel) using **Claude with web search** to find the Lagos petrol price and watch for LAMATA fare changes | See section 4.4. Needs an Anthropic API key (club credits). |
| **Payments** (phase 2) | **Paystack**, using subaccounts and split payments | Each owner or fleet gets a subaccount. Paystack sends their share and Hop keeps its fee. Split payments are documented. I found no "hold the deposit" feature, so plan deposits as **charge, then refund after a clean return** (confirm with Paystack). |
| **ID and licence checks** (phase 2) | **Dojah** or **Smile ID**: NIN, driver's licence (checked against FRSC) and a selfie | Both pay per check. Neither publishes prices, so get quotes from both and pick the cheaper. |
| **Car tracking** (phase 2) | Use the partner fleets' existing GPS trackers first. Later, **Teltonika devices + Traccar** (open-source tracking server). | We track the **car**, not chase people (as decided on 7 Dec). |
| **AI** | **Claude**, only to understand typed requests ("Yaba to Lekki by 8am, cheapest") and explain results | The numbers stay in our own planner, so AI never makes up a fare. Use the club's Claude credits. |
| **Errors and uptime** | Sentry (free tier), Vercel Analytics, a free uptime checker | We need to know when it breaks before users tell us |

---

## 4. The data problem (the real work)

### Traffic
- **Short term:** Google Routes for the trip being planned, cached for 5–15 minutes per corridor so we stay inside the free tier.
- **Long term:** our own traffic data. With permission, Hop records anonymous speeds from real trips, plus jam reports from users. Over time that becomes something nobody else has for Lagos. It's also why we ask for location consent properly (see section 5).

### Public transport
- **There is no public data feed (GTFS) for Lagos BRT or danfo.** LAMATA's data is licensed only to researchers, and MIT's danfo map data was never released to the public. An unofficial ferry feed exists on Transitland.
- So we build our own:
  1. **Field survey** of our corridors: stops, fares, wait times and the hours they run. This is the researcher's job, and judges valued it.
  2. **Fare updates from users** ("I paid ₦800 Yaba–Obalende today"), checked before going live.
  3. **An admin screen** to change fares fast when petrol prices move (`/app/admin` already exists as a demo).
  4. Ask **LAMATA** for a data partnership once we have users. A working product is a better pitch than a cold email.

### Ride-hail
- **Uber left Nigeria on 2 September 2026.** Bolt (around 60% of the market before Uber left), inDrive and LagRide remain, and none offers a public price API.
- Keep our fare model, re-check it **monthly** against real receipts, show it as a range, and add an **"Open in Bolt / inDrive"** button rather than pretending we know their exact price.
- Fares are unstable: drivers protested and went on strike over pay in 2026, so expect changes.

### 4.4 Automatic prices: fuel index and LAMATA watcher

Prices in Lagos follow petrol, and LAMATA changes BRT fares a few times a year. Instead of editing numbers by hand, one daily job keeps every price current.

```
Daily job → find the Lagos petrol price (with sources) → safety checks → save with date and sources
                                     ↓
                one "fuel index" that every price reads from
Daily job → look for LAMATA fare news → clear-cut? apply on the start date : ask for approval in /app/admin
```

**Where the fuel price comes from.** No official live fuel price API exists. NBS publishes monthly, a month late. The job asks Claude (with web search) for the current Lagos retail petrol price from NNPC and news reports, and gets back the price, the date and the source links.

**Safety checks before saving:**
- Reject anything outside ₦700–2,500 per litre.
- If the price moves more than 15% from the last saved price, keep the old one unless two independent sources agree.
- If the search fails, keep the last price. The app never breaks.
- Manual override in `/app/admin`.

**How prices follow fuel.** Only the fuel share of each price moves, not the whole fare:

`new price = today's price × (1 − s + s × new fuel ÷ today's fuel)`

| Price | Fuel share `s` | Moves with fuel? |
|---|---|---|
| Danfo, korope | about 0.45 (fuel is 35–48% of the fare) | Yes |
| Keke, okada | about 0.40 (check) | Yes |
| Ride-hail | only the fuel part of the per-km price | Yes |
| Self-drive fuel cost | 1.0 (it is the fuel) | Yes |
| Airport driver pickup | the per-km part only | Yes |
| **BRT and rail** | none, because LAMATA sets them | **No: fare table** |

- **Fares rise fast and fall slowly**, like in real life. Increases pass through within days. Decreases pass through gradually.
- Example: if petrol rises 10%, danfo fares rise about 4.5%, not 10%.

**Why not the formula from the fare research doc as written.** The doc (`transit_fare_research_fuel_indexed_estimation_model.md`) is good research, but its formula has four problems:
1. It applies to BRT, which doesn't follow fuel. It also misses badly on long routes: Badagry–Mile 2 really costs ₦1,140, but the formula's lowest estimate is ₦1,433.
2. It scales the whole fare with fuel, though the doc itself says fuel is only 35–48% of a danfo fare.
3. Its ride-hail rule (5.5–7.5 × the bus fare) ignores traffic time and surge, and comes out far below real 2026 prices.
4. Several numbers have no source. Check them before using them.

Its **LAMATA route fare table** is useful and becomes Hop's BRT price list, once checked.

**BRT and rail fare table.** Replace Hop's rough "₦300 + ₦25/km" with LAMATA's real route fares (from the research doc, after checking). This is the table the watcher updates.

**LAMATA watcher.** The same job looks for fare news on LAMATA's own site and posts, and in Nigerian news outlets.
- **Applied automatically** when it's clear-cut: the change is on LAMATA's own channels, or at least two outlets agree, and the fares (or a percentage) and the start date are stated. A "13% increase" is applied to the whole table, rounded to ₦10, on the start date.
- **Waits for approval** otherwise: a notice in `/app/admin` ("LAMATA fare change found · 2 sources · Approve / Reject").
- Every change is logged with its date and sources, and can be undone.

**Honesty in the app.** Show the input users care about, for example *"Petrol ₦1,225/L · checked 15 Dec · sources"* and *"BRT fares: LAMATA, from 2 Mar 2026."*

---

## 5. Legal, trust and safety checklist

| Area | What to do | When |
|---|---|---|
| **Business** | Register the business with CAC (the Corporate Affairs Commission). Open a business bank account (Paystack needs it). | Before taking any money |
| **Data protection** (NDPA 2023 + GAID 2025, in force since 19 Sept 2025) | Privacy policy in plain words. Clear consent for location and trip recording. Collect only what we need. Name someone responsible for data. Register with the NDPC as a "data controller of major importance" if we reach that size (check the thresholds). | Privacy policy and consent in phase 1. Registration check before phase 2 (ID numbers and selfies are sensitive data). |
| **Car rental** | No clear Lagos rule for peer-to-peer car sharing turned up, so ask the **Lagos State Ministry of Transportation** and a lawyer. Cars rented out need insurance that covers hire use (ask insurers and NAICOM, the insurance regulator). Drivers for "with driver" trips need valid licences (check what Lagos requires of commercial drivers). | Before phase 2 |
| **Rental agreements** | Written terms: deposit, fuel, lateness, damage, what the six photos prove, and how disputes work | Phase 2 |
| **Honesty** | Keep labelling estimates as estimates. Never show a simulated number as live. This is part of the brand, so keep it. | Always |
| **Safety** | An emergency contact on live trips, a share-my-trip link, and a WhatsApp support line run by a person | Phase 1–2 |

---

## 6. Rough monthly costs at launch (check every line)

| Item | Cost |
|---|---|
| Vercel Pro (Hobby is for non-commercial use only) | about $20 per member |
| Supabase Pro | about $25 |
| Google Routes | $0 up to 10,000 requests, then about $5 per 1,000 |
| Map tiles (OpenFreeMap) | $0 |
| Email sign-in codes (Resend) | $0 on the free tier at pilot size (check the limits) |
| Claude API (daily price job) | a few dollars a month at most, from club credits |
| ID checks (phase 2) | per check, quote needed |
| Paystack | a percentage per payment (check the current Nigerian rates) |
| Domain | about $15 a year |

**Phase 1 can run for roughly $50–70 a month**, provided the traffic calls are cached.

---

## 7. Build order for phase 1 (about 6–8 weeks part-time)

1. **Automatic prices** (section 4.4): the fuel index, the LAMATA watcher, the daily job, and the admin approval and override. This can start first, because it only needs the Anthropic key, not the database.
2. **BRT and rail fare table:** check the LAMATA fares from the research doc and replace "₦300 + ₦25/km".
3. **Accounts and database:** move saved places, trips and settings from browser storage to Supabase. Sign in with an email code sent through Resend.
4. **Live traffic on:** get a Google key, add caching, and show "live" vs "estimate" clearly.
5. **Real danfo and keke fares:** survey 5–10 main corridors and add the admin fare editor and user fare reports.
6. **PWA:** installable, with offline saved trips. This comes before alerts, because push notifications need it, and on iPhone they only work once Hop is on the home screen.
7. **"Leave now" alerts:** push notifications for saved daily trips, sent by a scheduled job that checks traffic shortly before each trip.
8. **Real live trip:** use the phone's GPS instead of the replay, and keep the rerouting logic.
9. **Privacy and consent screens**, plus Sentry.
10. **Pilot:** 30–50 real commuters (Miva students, friends) for 2 weeks. Measure: did they trust the "leave at" time, and was it right?

**Pass mark for phase 2:** most pilot users say the advice was right and keep using it.

---

## 8. Biggest risks

| Risk | What we do |
|---|---|
| No billing card, so no live traffic | Virtual dollar card. Until then, keep the honest simulated model and our own trip data. |
| Fares change with fuel prices | The daily fuel index (section 4.4), user fare reports and the date shown on every fare |
| The price search reads a wrong number | Safety checks, two-source rule for big jumps, approval for unclear LAMATA news, and a log with undo |
| Push alerts arrive late or not at all (battery savers, iPhone not installed, permission refused) | Install prompt, battery-settings guide, an in-app "next trip" banner, and WhatsApp as a later paid backup if the pilot shows missed alerts |
| Sign-in codes go unseen in email | Short codes, small emails, and phone sign-in added later if the pilot shows it's needed |
| Google's costs grow with users | Caching, our own traffic data, and budget alerts on the Google account |
| Rental fraud or damage | Partner fleets first, ID checks, deposits, the six-photo check and trackers |
| Exams and time | Phase 1 only, with a clear owner for each step |
| Copycats | Our moat is Lagos data and trust, not code |

---

## 9. Decisions the team needs to make

1. Do we commit to **phase 1 only** for now?
2. Who gets the **virtual dollar card** for Google billing, and who sets up the **Anthropic API key** (club credits) for the price job?
3. Who owns the **corridor survey**, and which 5–10 corridors come first?
4. Do we register the business now or after the pilot?
5. **PWA only**, or also an Android app on the Play Store?
6. Which rental companies do we approach for phase 2?

---

## Sources

- Google Maps Platform pricing (Essentials 10,000 free a month, Routes rates): https://developers.google.com/maps/billing-and-pricing/pricing
- Azure Maps traffic coverage (Nigeria "temporarily unavailable"): https://learn.microsoft.com/en-us/azure/azure-maps/traffic-coverage
- Azure Maps routing coverage: https://learn.microsoft.com/en-us/azure/azure-maps/routing-coverage
- MIT Atlas of Popular Transport, Lagos (danfo data not public): https://atlasofpopulartransport.mit.edu/lagos
- Transitland, Lagos ferries feed (unofficial): https://www.transit.land/feeds/f-s14k-lagosferries
- World Bank, LAMATA data under a restricted licence: https://reproducibility.worldbank.org/catalog/326
- Paystack split payments: https://paystack.com/docs/payments/split-payments
- Resend pricing: https://resend.com/pricing
- Supabase Auth with a custom email sender (SMTP): https://supabase.com/docs/guides/auth/auth-smtp
- Smile ID, Nigeria: https://usesmileid.com/countries/nigeria
- Dojah, Nigeria ID checks: https://dojah.io/id/nigeria
- NDPC, GAID 2025: https://ndpc.gov.ng/wp-content/uploads/2025/07/NDP-ACT-GAID-2025-MARCH-20TH.pdf
- DLA Piper on the GAID: https://privacymatters.dlapiper.com/2025/06/nigeria-ndpc-issues-gaid-key-compliance-insights/
- StatCounter, mobile OS share in Nigeria: https://gs.statcounter.com/os-market-share/mobile/nigeria
- Uber's exit and the market after it (Gazette): https://gazettengr.com/ubers-exit-shows-nigerias-ride-hailing-industry-has-hit-a-wall/
- Bolt, inDrive and LagRide after Uber (ThisDay): https://www.thisdaylive.com/2026/09/05/enviable-bolt-indrive-to-the-rescue-as-uber-shuts-down/
- Supabase regions: https://supabase.com/docs/guides/platform/regions
