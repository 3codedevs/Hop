# Home-safe check: what we ship now and what waits

**Decision:** keep the home-safe check, but drop the automatic off-route alerts for now. For showcase night we ship a simple version that doesn't depend on GPS accuracy. The automatic version moves to the roadmap and waits for the mobile app and real-phone testing.

---

## Why we're not shipping automatic off-route alerts yet

The original idea: Hop follows the rider by GPS and alerts their family if the trip goes off route or stops where it shouldn't.

Four problems:

1. **Phone GPS is unreliable.** Readings jump 50–300 m, worse on cheap phones, under bridges, between tall buildings and on interstate roads. A rider on the right road can look off route.
2. **Transfers look like going off route.** Getting down from a danfo and walking through Oshodi to the BRT leaves the bus route on purpose. A simple checker would raise an alarm at every change.
3. **It hasn't been tested.** We have sensible starting thresholds, but no one has measured false alarms on real Lagos trips. We can't claim it's accurate.
4. **The web app can't track in the background.** Phone browsers stop sharing location once the screen locks. Real tracking needs the mobile app.

**The risk:** a false alarm tells a family their loved one may be in danger when they're fine. That causes real distress and destroys trust in Hop. A missed problem is worse if people believe the feature guarantees their safety.

---

## What we ship now: the simple home-safe check

It relies only on the clock and the rider's own taps, so weak GPS can't cause a false alarm.

| Part | What it does |
|---|---|
| **Share my trip** | Family get a link showing the planned route, expected arrival time and last known location. It doesn't judge whether the rider is on route. |
| **Arrival check-in** | The rider sets "I'll be home by 23:30." If they haven't tapped "I'm home" by then, Hop asks them first. Only if they still don't answer does Hop message their chosen contact. |
| **Emergency numbers** | 112 and 767, one tap away on every trip screen. |

**How the check-in works**

1. Before a trip, the rider turns on the check-in and picks a contact. Hop suggests an arrival time from the trip plan plus a buffer.
2. At that time, if the rider hasn't tapped "I'm home", Hop asks them privately: "Did you get home OK?"
3. If there's still no answer after a waiting time the rider chose (for example 10 minutes), Hop messages the contact: *"Tolu planned to be home by 23:30 and hasn't checked in yet. Last shared location: near Ojota at 23:05."*
4. If it was nothing, one tap sends the contact: *"All good, false alarm."*

**Rules**
- It's off unless the rider turns it on. They can pause or cancel it at any time.
- Use calm wording everywhere. Never "Danger" or a red "Off route!".
- Family messages say only what Hop knows: the time, the last location and that there's been no check-in. They never guess that something has happened.
- Show this in the app, not just in the terms: *"Home-safe check helps your contacts know you got home. It is not an emergency service. In danger, call 112 or 767."*

**Building it:** the trip plan already gives the expected arrival time (`arriveAt` on `TripOption`). We add a contact list and a check-in timer to `src/app/store.ts`, and a share link. For the demo, the message to family is shown on screen and labelled "Simulated for demo".

---

## Later: automatic off-route detection

We build this once Hop is a mobile app, and only after testing. The plan:

1. **Best signal:** Android's Fused Location Provider in high-accuracy mode, iPhone navigation-level accuracy, and continuous fresh readings.
2. **GPS check before a trip:** confirm precise location is on, Google Location Accuracy is on and Hop is excluded from battery saver. This matters on Tecno, Infinix, itel and Xiaomi phones, which close background apps. Show the signal quality.
3. **Clean the readings:** ignore poor-accuracy readings and impossible jumps, smooth the path, and widen tolerances on weak phones.
4. **Snap to real roads,** for example with OSRM's match service, which Hop's road data already comes from.
5. **Understand transfers:** check the rider against the current and the next leg, set a 250–300 m transfer zone around change points, use the phone's walking and in-vehicle detection, and give the rider an "I'm on the BRT now" button.
6. **Allow more room by mode:** narrow for BRT and rail, wide for danfo, keke and walking, and patient on interstate roads.
7. **Require proof before acting:** several good readings off route, for at least 90 seconds, at least 400–500 m away, and not getting closer to the destination. A detour towards the destination is fine.
8. **Treat no signal as unknown, not danger.**
9. **Ask the rider first,** then alert family, exactly as in the simple version.

**Before launch:** record real trips on cheap Android phones and iPhones, in Lagos traffic, through transfers and on an interstate run. Measure false alarms per trip and how quickly it catches a real wrong turn. Launch to a small pilot group only when false alarms are rare.

---

## What to say at showcase night

- Show the simple check-in, and mention automatic tracking as "coming in the mobile app, once tested on real phones."
- Don't quote accuracy figures we haven't measured.
- If asked how accurate it is: *"No GPS is perfect, so we designed it so mistakes are harmless. The rider is always asked first, the family is never alarmed by a guess, and it gets tested on real phones before launch."*
