# RideLink — Task Backlog (Step 8)

Copy each row into a GitHub Issue (title = Task, add the labels, paste the DoD as the issue's acceptance criteria checklist). Milestones = the Week groups below, so your GitHub Projects board maps directly onto your Sunday planning cycle.

**Owner key:** V = Vishal (core platform: auth, APIs, DB, security, cloud) · A = Akib (experience: frontend, real-time UI, maps, safety UI) · Both = pair on this one, don't split it.

---

## Week 1 — Setup (Pre-work)

| Task                                            | Owner  | Labels             | Definition of done                                                                    |
| ----------------------------------------------- | ------ | ------------------ | ------------------------------------------------------------------------------------- |
| Create GitHub repo, branch protection on `main` | Either | `setup`            | `main`/`dev`/`feature/*` structure exists, PRs required to merge to `main`            |
| Configure ESLint + Prettier                     | Either | `setup`            | Both editors auto-format on save with the same config                                 |
| Set up MongoDB Atlas cluster                    | Either | `setup`, `backend` | Express connects successfully from local `.env`                                       |
| Scaffold Express server + `/health` route       | V      | `backend`          | `GET /health` returns 200                                                             |
| Scaffold React + Vite + Tailwind                | A      | `frontend`         | Blank app runs locally, Tailwind classes apply                                        |
| Draft Mongoose schemas (skeleton, no logic)     | Both   | `backend`, `db`    | `User`, `Ride`, `Booking`, `Review`, `SOSEvent` models exist and import without error |
| Write initial README (setup steps, env vars)    | Either | `docs`             | A third person could clone and run the app from the README alone                      |

---

## Week 2–3 — Auth & Security Baseline (Phase 1)

| Task                                                    | Owner | Labels                | Definition of done                                           |
| ------------------------------------------------------- | ----- | --------------------- | ------------------------------------------------------------ |
| `User` model with encrypted `phone` field (AES-256-GCM) | V     | `backend`, `security` | Phone stored encrypted, decrypts correctly on read           |
| `POST /api/auth/register` with Zod/Joi validation       | V     | `backend`             | Rejects malformed email/password/phone with clear 400 errors |
| Bcrypt password hashing (cost ≥10)                      | V     | `backend`, `security` | Passwords never stored in plaintext, verified via test       |
| JWT issuing + refresh token flow                        | V     | `backend`, `security` | Access token short-lived, refresh token httpOnly cookie      |
| Firebase phone OTP integration                          | V     | `backend`             | OTP sent and verified end-to-end in dev                      |
| Rate limiting on `/auth/*` routes                       | V     | `backend`, `security` | `express-rate-limit` blocks after N attempts in a test       |
| Register/Login UI forms                                 | A     | `frontend`            | Form validation mirrors backend rules, clear error states    |
| Auth context + protected route wrapper in React         | A     | `frontend`            | Logged-out users redirected from protected pages             |
| Unit tests for auth endpoints                           | V     | `testing`             | Register/login/OTP happy-path + key failure paths covered    |

---

## Week 4–5 — Rides & Booking (Phase 2)

| Task                                                           | Owner | Labels     | Definition of done                                                                   |
| -------------------------------------------------------------- | ----- | ---------- | ------------------------------------------------------------------------------------ |
| `Ride` model + `POST /api/rides`                               | V     | `backend`  | Only `driver`/`both` roles can post; input validated                                 |
| `GET /api/rides/search` with route + time filter               | V     | `backend`  | Index added on `route.origin` + `departureTime`; returns relevant results            |
| `Booking` model + `POST /api/bookings` (atomic seat decrement) | V     | `backend`  | Race-condition test: two simultaneous bookings for the last seat — only one succeeds |
| `PUT /api/bookings/:id/cancel`                                 | V     | `backend`  | Seat count restored on cancel                                                        |
| "Post a ride" form UI                                          | A     | `frontend` | Driver can post a ride end-to-end from the UI                                        |
| Ride search/results UI                                         | A     | `frontend` | Rider can search and see matching rides                                              |
| Booking confirmation UI                                        | A     | `frontend` | Rider can book and see confirmation state                                            |
| Integration test: concurrent last-seat booking                 | V     | `testing`  | Automated test proves no overbooking                                                 |

---

## Week 6–7 — Real-time & Safety (Phase 3)

| Task                                       | Owner | Labels                | Definition of done                                                         |
| ------------------------------------------ | ----- | --------------------- | -------------------------------------------------------------------------- |
| Socket.io server with JWT handshake auth   | V     | `backend`, `security` | Unauthenticated sockets are rejected                                       |
| `join_ride_room` authorization check       | V     | `backend`, `security` | Only the driver or a _confirmed_ rider of that ride can join its chat room |
| Chat UI component                          | A     | `frontend`            | Messages send/receive live within a ride room                              |
| `SOSEvent` model + `POST /api/sos/trigger` | V     | `backend`             | Endpoint responds fast, logs immediately, minimal validation friction      |
| SOS button + live location UI              | A     | `frontend`            | One tap triggers SOS and shares live location                              |
| Camera selfie verification upload flow     | Both  | `frontend`, `backend` | Selfie captured, uploaded, and flagged for verification                    |
| Ratings & reviews endpoint + UI            | Both  | `backend`, `frontend` | Review only postable after a `completed` booking                           |

---

## Week 8 — AI/ML Matching Layer (Phase 4)

| Task                                             | Owner            | Labels          | Definition of done                                             |
| ------------------------------------------------ | ---------------- | --------------- | -------------------------------------------------------------- |
| Build/simulate a training dataset of route pairs | Both             | `ml`            | Enough sample data to train and sanity-check a model           |
| Route-similarity ranking model (scikit-learn)    | Whoever leads ML | `ml`            | Given a search route, returns ranked candidate rides           |
| Fare-prediction regression model                 | Whoever leads ML | `ml`            | Given route/distance/demand, returns a plausible fare estimate |
| Python microservice exposing both models         | Whoever leads ML | `ml`, `backend` | Internal-only endpoint, not reachable from the public internet |
| Node → Python integration in ride search         | V                | `backend`       | Search results include ranking + fare estimate                 |
| Display AI-ranked matches + fare estimate in UI  | A                | `frontend`      | Rider sees ranked results with an estimated fair price         |

---

## Week 9 — Maps, Cloud, Polish (Phase 5)

| Task                                    | Owner | Labels               | Definition of done                                                  |
| --------------------------------------- | ----- | -------------------- | ------------------------------------------------------------------- |
| Leaflet + OSM route/pickup/drop display | A     | `frontend`           | Route renders correctly on the map for a given ride                 |
| Deploy backend (Render/Railway)         | V     | `devops`             | Backend reachable via public URL                                    |
| Deploy frontend (Vercel)                | A     | `devops`             | Frontend reachable via public URL, hits deployed backend            |
| Dockerize + deploy ML microservice      | V     | `devops`, `ml`       | Runs in prod, not publicly reachable                                |
| GitHub Actions CI (lint + test on PR)   | V     | `devops`             | PRs show pass/fail checks automatically                             |
| Separate dev/staging/prod env vars      | V     | `devops`, `security` | No prod secrets used in dev/test                                    |
| UI polish pass                          | A     | `frontend`           | Consistent spacing, states (loading/empty/error) handled everywhere |

---

## Week 10 — Testing, Security, Demo Prep

| Task                                             | Owner | Labels     | Definition of done                                                  |
| ------------------------------------------------ | ----- | ---------- | ------------------------------------------------------------------- |
| OWASP Top 10 checklist pass                      | Both  | `security` | Each item explicitly checked off or addressed                       |
| `helmet.js` + strict CORS lockdown               | V     | `security` | Only your frontend origin allowed in prod                           |
| Cross-role manual testing (driver + rider flows) | Both  | `testing`  | Full user journeys tested by both of you, on each other's builds    |
| Final README + API docs                          | Both  | `docs`     | Setup + endpoint reference complete and accurate                    |
| Demo script / slides                             | Both  | —          | Walkthrough rehearsed, covers problem → differentiation → live demo |

---

**Next (Step 9): Development plan** — turn this backlog into an actual sprint schedule with per-week check-in criteria, tying back into your Sat/Sun + Sunday-planning cadence from the first document.
