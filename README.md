# Hop

Hop tells Lagos commuters **when to leave** and **whether to rent a car instead of taking rides**. It compares BRT, trains, danfo, keke, ride-hailing and self-drive rental for the hour you travel, and rents cars with or without a driver when that wins.

- Landing page: `/`
- Demo app: `/app` (Plan, Live map, Rent, Trips, Account)

## Run it

```bash
npm install
npm run dev      # http://localhost:5173, with the API served locally
npm run build
npm run lint
```

## Live traffic

The trip planner uses live road traffic when a key is set, and Hop's simulated Lagos model otherwise.

1. In Google Cloud, create a project, enable the **Routes API**, and create an API key. This needs a billing account. TomTom has no live traffic for Nigeria.
2. Copy `.env.example` to `.env.local` and set `GOOGLE_MAPS_API_KEY`.
3. Restart `npm run dev`.
4. On Vercel, add the same variable under Project → Settings → Environment Variables, then redeploy.

How it works (`server/liveTraffic.ts`):
- For each trip, Hop asks the provider for a driving route at the leave time, and compares the time with traffic to the time on empty roads.
- Hop's own model is scaled to match that reading, so the ride and bus legs reflect real conditions.
- Readings are cached for 5 minutes per trip.
- If the provider fails or takes longer than 2.5 seconds, Hop quietly uses the simulated model.

The live map's hour-by-hour traffic colours are still simulated.

## Plan your day, arrive by, and the airport

- **Plan your day** (`/app/day`, `GET /api/day`): up to eight stops. Each trip is planned for the hour you'd be on it, then the whole day is totalled four ways: public transport, ride-hail every trip, one rented car (day rate, fuel for the real road distance, parking), and a car with a driver. Hop picks one, and answers "ride or rent?" directly, with the number of trips from which renting pays off.
- **Arrive by** (Plan screen, `GET /api/arrive`): the latest time you can leave and still arrive with 5 minutes to spare, scanning back in 5-minute steps.
- **Flying in** (`/app/airport`, `GET /api/airport`): from your landing time and flight type, when you're through arrivals (about 25 min domestic, 60 international), the ways on from there, and whether a booked driver waiting at the exit beats a ride-hail from the pickup point. Late at night, Hop always suggests the driver.

## Live trip and rerouting

Start trip on any option plays the trip back at 30–120× speed (`/app/go`). About a fifth of the way in, a jam appears on the road ahead, or you can report one yourself.
- `src/app/liveTrip.ts` puts the jam on the route and finds the last stop before it where you can still change.
- `GET /api/reroute` (`server/reroute.ts`) adds a 28-minute delay to every road through the jam, then compares every way on from that stop, including the same car on a road that goes round it.
- Hop only suggests a change that saves at least 5 minutes, and never "the bus you're already on". The suggested road is drawn dashed in orange before you choose.

## Accounts

Planning a trip needs an account (email and password, through Supabase). The live trip page (`/app/go`) stays open so people can share it with family. Without the Supabase keys nobody can log in, so the login page offers the demo instead.

1. Put `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local`, and in Vercel for the live site.
2. In Supabase, under Authentication, turn on the Email provider and set the minimum password length to 8.
3. Under URL Configuration, add `https://<your-site>/app/login**` and `http://localhost:5173/app/login**` to the redirect URLs. The confirm and reset links in emails need these.
4. Use the standard "Confirm signup" and "Reset password" email templates, with a link (`{{ .ConfirmationURL }}`).

Anyone who signed up with an emailed code can set a password with "Forgot password?".

## Demo account features

Saved places, saved routes and cars, best time to leave (`GET /api/leave`), traffic reports, ID check, booking with a test card, owner messages, car listings, payouts, notifications, five languages for the Plan home screen, and a staff dashboard (`/app/admin`).
All of it is kept in the browser's local storage and marked as a demo where it pretends. Nothing is sent anywhere. Reset it from Account.

## How it’s built

- **Frontend:** React 19, Vite, Tailwind v4, framer-motion, MapLibre with Hop’s own map style (OpenFreeMap tiles).
- **API:** Web-standard handlers in `api/`, deployed as Vercel Functions. In development, a Vite plugin serves the same handlers.
- **Logic and demo data:** in `server/` (planner, traffic model, network, fleet). Shared types are in `shared/`.
- **Road shapes:** `server/data/roads.ts` is generated from OSRM (© OpenStreetMap contributors) by `node scripts/fetch-roads.ts`. After adding places to `server/data/network.ts`, run it again: it keeps the pairs it already has and fetches only the new ones (`--all` refetches everything).
- **Prices:** the fleet is in `server/data/fleet.ts`, and petrol and the ride-hail fare model (`RIDE`) are in `server/data/network.ts`. The planner quotes self-drive with the cheapest car you can drive yourself.

## Docs

- [Product, workflows and roadmap](docs/ROADMAP.md)
- [Design audit and redesign notes](docs/design-audit/DESIGN_REPORT.md)

Traffic in the demo is simulated, and fares are estimates. Car photos are credited on each car’s page.
