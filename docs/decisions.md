# Decisions Log

Newest entries at the top. Add an entry whenever a feature, schema, API, tool, or ownership decision changes.

**Entry template:**

```
## D-XXX: Short title (YYYY-MM-DD)
- **Decision:** what we decided
- **Why:** the reason
- **Affects:** which docs/files/issues changed
- **Reversible?** easy / hard
```

---

## D-007: Lighter workload for Akib (2026-09-20)

- **Decision:** Akib owns Reviews & Ratings and Profile & My Bookings end-to-end, plus landing/layout/forms/cards, `/users/me`, seed script, Postman collection, and docs upkeep. Vishal takes chat UI, SOS UI, maps, auth context, and all hard backend.
- **Why:** Akib is less experienced; steady, well-defined tasks build skill better than an overloaded frontend role.
- **Affects:** `06-team-split.md`, owners in `03-task-backlog.md`
- **Reversible?** Easy. Revisit after Week 1 once we see real pace.

## D-006: Product positioning (2026-09-20)

- **Decision:** Do not claim "no platform exists." Acknowledge sRide and Quick Ride. Differentiate as: open to students and independent commuters (not corporate-gated), explainable AI ranking and fare, and an honest student full-stack project.
- **Why:** Overclaiming fails under faculty questions.
- **Affects:** Problem Statement in proposal, `01-requirements.md`
- **Reversible?** Easy.

## D-005: MVP-first build order (2026-09-20)

- **Decision:** Build order is core (auth, rides, booking, ratings) → safety (OTP, selfie, SOS, chat) → differentiator (AI, hardening, cloud).
- **Why:** A working boring app demos better than a broken impressive one.
- **Affects:** `03-task-backlog.md`, `04-dev-plan.md`
- **Reversible?** Medium. Order can shift, but core must come first.

## D-004: Chat messages not persisted in MVP (2026-09-20)

- **Decision:** Socket.io relays messages live per ride room. No `chat_messages` collection yet.
- **Why:** Less work; persistence is not required for the demo.
- **Affects:** `02-system-design.md`
- **Reversible?** Easy. Add a collection later.

## D-003: Only Express talks to DB, ML service, and Firebase (2026-09-20)

- **Decision:** The client never calls MongoDB, the ML service, or Firebase admin directly. The ML service is internal only.
- **Why:** One place to enforce validation and access control.
- **Affects:** `02-system-design.md`, deployment config
- **Reversible?** Hard. This is a core architecture rule.

## D-002: Stack (2026-09-20)

- **Decision:** React + Vite + Tailwind, Node + Express, MongoDB + Mongoose, Socket.io, Leaflet + OSM, JWT + Bcrypt + Firebase OTP, Python + scikit-learn microservice.
- **Why:** Matches the original proposal and both our skills; free tiers available for everything.
- **Affects:** all docs
- **Reversible?** Frontend/tools are easy to change; DB and auth are hard.

## D-001: Monorepo with docs folder (2026-09-20)

- **Decision:** One private repo with `/client`, `/server`, `/ml-service`, `/docs`. Branches: `main` (protected) → `dev` → `feature/*`.
- **Why:** Simple for two people; docs are versioned alongside code.
- **Affects:** repo setup tasks
- **Reversible?** Medium.
