# RideLink — Discovery & Requirements (Steps 1–6)

---

## Step 1: Identify the Problem

**Refined problem statement:**
Daily commuters traveling the same fixed route (home ↔ college, home ↔ office) pay the full cost of a solo ride every single day, even though dozens of people nearby are making the exact same trip at the exact same time. General ride-hailing apps (Uber/Ola) are built for one-off trips with surge pricing, not recurring route-matching. Long-distance carpool apps (BlaBlaCar) are built for intercity travel, not the daily 5–20 km city commute. What's missing is a **trusted, safety-first platform purpose-built for recurring same-route daily commuters** — not random strangers on a one-time trip.

**Why this matters (quantify it where you can for your presentation):**

- Repetition is the key insight — the same person, same route, same time window, 5+ days a week. That predictability is exactly what makes cost-splitting and route-matching viable, and existing apps don't optimize for it.
- Congestion + fuel cost + safety anxiety (especially for solo travelers, particularly relevant for women/night commutes) are the three pain points to keep front and center — they justify your SOS/verification features later.

---

## Step 2: Understand the Users

Define 2–3 concrete personas — this will drive your requirements and your UI decisions later.

| Persona                           | Profile                                                         | Goals                                              | Pain Points                                                       |
| --------------------------------- | --------------------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------- |
| **Student Commuter**              | Daily college-to-home traveler, budget-constrained              | Cheap, predictable, safe daily ride                | Auto/cab cost adds up monthly; unsafe with unknown random drivers |
| **Working Professional (Driver)** | Owns a car, commutes to office daily, wants to offset fuel cost | Recover fuel cost, low-effort matching             | Doesn't want to detour far; wants riders who show up              |
| **Working Professional (Rider)**  | No vehicle or prefers not to drive                              | Reliable, on-time ride sharing coworkers/neighbors | Trust — won't get in a car with an unverified stranger            |

**Do this together before Week 1 ends:** write one sentence per persona describing their single biggest frustration with existing options. That sentence becomes your pitch/demo narrative.

---

## Step 3: Define Requirements

### Functional Requirements

- User registration/login with role selection (Driver / Rider / Both)
- Driver: post a ride (route, time, seats, price)
- Rider: search rides by route/time, book a seat, cancel a booking
- In-app chat per ride (no phone number exchange)
- SOS button with live location sharing
- Camera selfie + OTP verification at signup
- Ratings & reviews after a ride
- Map view of route with pickup/drop markers
- AI-ranked ride suggestions + fare estimate

### Non-Functional Requirements (the part most student projects skip — don't skip it)

- **Security:** passwords hashed (Bcrypt), JWT-based sessions, encrypted sensitive fields (location, phone)
- **Performance:** ride search should return results in a reasonable time even as ride volume grows — index your MongoDB queries on route/time fields
- **Availability:** SOS feature must work reliably — this is safety-critical, test it more than any other feature
- **Usability:** booking a ride should take under ~3 taps/clicks from search
- **Scalability (nice-to-have for a college project, but worth stating):** stateless backend so it can scale horizontally later
- **Privacy:** riders/drivers should only see the minimum info needed to trust each other (not full addresses, not phone numbers)

---

## Step 4: Research Existing Solutions

Real competitors already exist in this exact space in India — worth knowing so your proposal doesn't claim a gap that isn't fully there, and so you can position what's genuinely different about RideLink.

- **sRide** — an India-focused carpool/taxipool app with route matching, live tracking, in-app chat, and heavy corporate partnerships (TCS, Infosys, Capgemini, and others), positioned around cost savings and verified co-riders.
- **Quick Ride** — one of India's larger cab/taxi + carpool/bikepool apps, covering daily office travel, scheduled trips, and outstation rides across major Indian cities.
- **BlaBlaCar** — dominant for intercity carpooling, not really built for the daily short city commute.
- Independent comparisons of these apps note that they differ by strengths — some pair pooled savings with a taxi fallback, others suit users who prefer negotiating fares directly — and generally recommend same-company or enterprise cohorts for daily commuting since that improves predictability and trust.

**What this means for your proposal:** "no platform exists" isn't quite accurate anymore — sRide and Quick Ride already do route-based daily carpool matching in India. Your differentiation needs to be sharper. Realistic angles:

- A genuinely **open, non-corporate-gated** platform (sRide leans heavily corporate-partnership-first) — usable by students and independent commuters without needing a company account.
- Your **AI/ML layer being visibly explainable** (why a match was ranked, transparent fare prediction) rather than a black-box "AI-powered" claim.
- Built specifically as a **student-scoped MERN project** demonstrating the full stack + ML + security, not competing commercially — this is fine and expected for a college project, but say it honestly in your proposal/demo rather than overclaiming "no one does this."

I'd suggest lightly revising the Problem Statement section of your original proposal to acknowledge these players and reframe your differentiation — it'll make the proposal stronger under any faculty scrutiny, not weaker.

---

## Step 5: Decide Scope (MVP vs. Full Vision)

With 2 people and a realistic multi-week timeline, don't build all features in parallel. Recommended MVP-first order:

**MVP (must work end-to-end first):**

- Auth (JWT/Bcrypt), Driver/Rider roles
- Post ride, search ride, book, cancel
- Basic map display (Leaflet + OSM)
- Ratings after ride

**Phase 2 (safety layer):**

- OTP + camera verification
- SOS with live location
- In-app chat (Socket.io)

**Phase 3 (differentiator layer):**

- AI/ML ride-matching + fare prediction
- Security hardening pass (rate limiting, input validation, encrypted fields)
- Cloud deployment + CI/CD

This order matters: get a boring-but-working app end-to-end first, then layer in what makes it impressive. A partially-working AI feature on top of a broken booking flow demos worse than a rock-solid MVP with AI as a visible bonus.

---

## Step 6: Choose Technology (confirmed)

Your original stack is solid and appropriate for the scope. Confirmed choices:

| Layer     | Choice                                         | Note                                                                          |
| --------- | ---------------------------------------------- | ----------------------------------------------------------------------------- |
| Frontend  | React + Vite, Tailwind, Framer Motion          | Good, standard, fast to build                                                 |
| Backend   | Node.js + Express                              | Fine for this scale                                                           |
| DB        | MongoDB + Mongoose                             | Good fit for flexible ride/user documents                                     |
| Real-time | Socket.io                                      | Right tool for per-ride chat rooms                                            |
| Maps      | Leaflet.js + OpenStreetMap                     | Free, no API key — good choice for a student budget                           |
| Auth      | JWT + Bcrypt + Firebase OTP                    | Standard, secure enough for this scope                                        |
| AI/ML     | Python + scikit-learn, served via microservice | Reasonable — keep it decoupled from the Node backend via a small internal API |

No changes needed here — this was already a well-chosen stack in your original proposal.

---

**Next up (Step 7): System Design** — DB schema, API contract, architecture diagram, and where security decisions get baked in. This is the next thing to build out
