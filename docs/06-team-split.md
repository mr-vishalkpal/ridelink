# RideLink: Team Split (Revised)

This replaces the ownership split in `03-task-backlog.md` where they differ. Goal: Akib gets real, meaningful, manageable work that builds skills step by step. Vishal carries the harder and riskier parts.

**Legend:** V = Vishal, A = Akib

---

## Ownership by area

| Area            | Vishal (V)                                                                                                                                             | Akib (A)                                                                                                                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Backend**     | Auth, JWT, refresh tokens, OTP, encryption, rate limiting, ride APIs, bookings (atomic seat logic), Socket.io, SOS, ML integration, security hardening | `GET/PUT /api/users/me`, reviews endpoint (`POST /api/reviews`, `GET /api/users/:id/reviews`), seed-data script                                                                                       |
| **Frontend**    | Auth context + protected routes, chat UI, SOS button + live location, Leaflet map, AI-ranked results display                                           | Landing page, navbar/layout, login + register forms, post-ride form, ride cards + search results list, booking confirmation, "My Bookings" page, profile page, star-rating component, Tailwind polish |
| **ML**          | Python service, models, Node-Python bridge                                                                                                             | Builds the sample/training dataset (CSV of route pairs) and helps sanity-check results                                                                                                                |
| **DevOps**      | Docker, CI/CD, deployment (backend, ML), env vars                                                                                                      | Deploys frontend to Vercel (one-time, guided), keeps `.env.example` up to date                                                                                                                        |
| **Docs and QA** | Reviews API/schema doc changes                                                                                                                         | Owns `docs/` upkeep, Postman collection, manual test checklist                                                                                                                                        |

## Akib's two owned features

Owning a feature end-to-end matters more than a list of small tasks. These two are Akib's:

1. **Reviews & Ratings**: reviews endpoint (simple CRUD), star-rating component, showing rating on profile and ride cards. Rule: a review is only allowed if the booking is `completed`.
2. **Profile & My Bookings**: `/users/me` endpoints, profile page, My Bookings page with cancel button (calls Vishal's cancel endpoint).

## Updated backlog owners

Changes vs `03-task-backlog.md`:

| Task                                                             | Was        | Now                                                           |
| ---------------------------------------------------------------- | ---------- | ------------------------------------------------------------- |
| Register/Login UI forms                                          | A          | A                                                             |
| Auth context + protected route wrapper                           | A          | **V**                                                         |
| "Post a ride" form UI                                            | A          | A                                                             |
| Ride search/results UI                                           | A          | A (cards + list); V wires in AI ranking later                 |
| Booking confirmation UI                                          | A          | A                                                             |
| Chat UI component                                                | A          | **V**                                                         |
| SOS button + live location UI                                    | A          | **V**                                                         |
| Leaflet + OSM route display                                      | A          | **V**                                                         |
| Display AI-ranked matches in UI                                  | A          | **V**                                                         |
| Deploy frontend (Vercel)                                         | A          | A (Vishal guides first time)                                  |
| UI polish pass                                                   | A          | A                                                             |
| Ratings & reviews endpoint + UI                                  | Both       | **A** (V reviews the PR)                                      |
| Camera selfie upload flow                                        | Both       | **V** (A builds only the simple upload button if time allows) |
| Build training dataset                                           | Both       | **A** builds, V uses                                          |
| Users endpoints, seed script, Postman collection, test checklist | not listed | **A** (new)                                                   |

## Suggested Akib schedule (light, steady)

| Weeks | Akib works on                                                                     |
| ----- | --------------------------------------------------------------------------------- |
| 1     | Repo setup help, ESLint/Prettier, README, landing page + navbar                   |
| 2-3   | Login + register forms (calls Vishal's API), `.env.example`                       |
| 4-5   | Post-ride form, ride cards + results list, booking confirmation, My Bookings page |
| 6-7   | Reviews endpoint + star-rating component, profile page, `/users/me`               |
| 8     | Sample dataset for ML, seed-data script                                           |
| 9     | Tailwind polish, loading/empty/error states, Vercel deploy                        |
| 10    | Postman collection, manual test checklist, cross-role testing, demo slides        |

## Working rules

- Every task for Akib is a GitHub Issue with **exact steps and a clear Definition of Done**. Nothing vague.
- **Pair first, then solo:** Vishal pairs on Akib's first task of each phase (30-60 min), then Akib continues alone.
- Vishal's PR reviews of Akib's code are teaching, not grading. Explain the _why_, not just "change this".
- Akib reviews Vishal's PRs too, even just to read and ask questions. That is how he learns the whole app.
- If a task is blocked for more than a day, say so immediately. Don't wait for Sunday.

## Cut list (if Vishal falls behind)

Drop in this order:

1. Fancy ML (keep only a simple distance-based ranking + simple fare formula)
2. Selfie verification (keep OTP)
3. Map route drawing (keep simple pickup/drop markers)

**Never cut:** auth, post/search/book/cancel, SOS, the concurrent-booking test.
