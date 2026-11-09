# RideLink — Development Plan (Step 9)

This turns the Step 8 backlog into an actual schedule, wired into your existing Sat/Sun + Sunday-planning rhythm.

---

## Testing Strategy (decide this now, not later)

| Layer                | Tool                                                                           | What gets tested                                                                   |
| -------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Backend unit tests   | Jest + Supertest                                                               | Auth logic, validation, booking seat-decrement race condition, fare/matching logic |
| Frontend             | React Testing Library (light touch — don't over-invest for a 2-person project) | Key forms: register/login, post ride, book ride                                    |
| Integration          | Supertest against a test MongoDB (or `mongodb-memory-server`)                  | Full request → DB round trip for critical flows                                    |
| Manual cross-testing | Both of you, every Saturday                                                    | One of you plays driver, the other rider, on each other's latest build             |
| Security             | `npm audit`, manual OWASP Top 10 pass (Week 10)                                | Injection, broken auth, exposed secrets, missing rate limits                       |

**Rule of thumb:** every backend endpoint that touches money (bookings, fare) or safety (SOS) gets an automated test. Everything else can rely on manual testing given your timeline — don't let testing infrastructure eat the whole project.

## CI/CD (set up in Week 1, not Week 9)

- GitHub Actions workflow on every PR: run `eslint`, run `npm test`.
- On merge to `main`: auto-deploy backend (Render/Railway) and frontend (Vercel).
- Keep this pipeline dumb and fast at first — lint + test + deploy. Don't over-engineer it before you have code worth protecting.

---

## Weekly Schedule

Fill in real dates once you start — placeholders below assume you begin this coming Sunday.

### Week 1 — Setup

- **Sunday (plan):** Assign Week 1 backlog items (see Task Backlog doc).
- **Work (weekdays if possible):** repo, scaffolds, schemas, README.
- **Saturday (check-in):** Both apps run locally, health-check route works, README verified by the _other_ person actually following it from scratch.
- **Carry-over rule:** anything not done gets first priority in Week 2's plan, not silently dropped.

### Week 2–3 — Auth & Security Baseline

- **Goal:** a user can register, verify OTP, log in, and get a JWT — end to end.
- **Saturday Week 2 check-in:** register/login backend done and unit-tested; frontend forms may still be in progress.
- **Saturday Week 3 check-in:** full register → OTP → login → protected route flow works end-to-end in the browser.
- **Definition of done for this phase:** neither of you can log in as the other person, rate limiting visibly blocks rapid login attempts in a manual test.

### Week 4–5 — Rides & Booking

- **Goal:** driver posts a ride, rider searches and books it, seats decrement correctly.
- **Saturday Week 4 check-in:** post-ride and search APIs work (Postman/Thunder Client is fine, UI can lag slightly).
- **Saturday Week 5 check-in:** full UI flow works; run the concurrent-booking test together live to confirm no overbooking.
- **Definition of done:** two browser tabs booking the last seat simultaneously — only one succeeds, the other gets a clear "seat no longer available" response.

### Week 6–7 — Real-time & Safety

- **Goal:** chat works per-ride, SOS fires reliably, verification flow exists.
- **Saturday Week 6 check-in:** Socket.io chat works between two logged-in browser sessions.
- **Saturday Week 7 check-in:** SOS button fires and logs an event; camera/OTP verification flow complete.
- **Definition of done:** a rider not part of a ride cannot join that ride's chat room — test this explicitly, it's a real authorization bug if it fails.

### Week 8 — AI/ML Matching Layer

- **Goal:** ranked matches + fare estimate show up in real search results.
- **Suggestion:** treat this week as a joint pairing week even with the ownership split — it's new territory for both of you, and RideLink's actual differentiator, worth getting right together.
- **Saturday check-in:** Node successfully calls the Python microservice and displays a ranked, fare-estimated result list.

### Week 9 — Maps, Cloud, Polish

- **Goal:** app is deployed and reachable at public URLs, maps render correctly.
- **Saturday check-in:** demo the live deployed version, not localhost — this is the point where "works on my machine" bugs surface.

### Week 10 — Testing, Security, Demo Prep

- **Goal:** OWASP pass complete, full cross-role manual test done, demo rehearsed.
- **Saturday check-in:** full run-through of the demo script, timed, with both of you — expect to find at least a few rough edges here, that's normal and exactly why this week exists.

---

## How to run each Sunday planning session (practical mechanics)

1. Open the Task Backlog doc, pull that week's row group.
2. Check off what got done last week; anything undone moves to the top of this week's list, not silently forgotten.
3. Re-confirm owner assignments — if V is stuck on something A could unblock, say so now, not mid-week.
4. Write the week's goal in one sentence — if you can't state it in one sentence, the week is too vague.
5. Send the plan to both of you (WhatsApp/Notion/wherever) before Sunday ends.

---

**Next (Step 10): Start coding.**
