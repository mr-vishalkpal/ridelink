# How We Think and How We Change Things

The plan in these docs is a **starting guess**, not a final design. Real teams change plans constantly. This page explains how to think when designing, and how to change things without breaking the project.

---

## 1. Questions to answer before designing anything

Answer in this order. Tech choices come last.

1. **Who are the users, and what is their one big pain?** → requirements
2. **What are the 5 things it must do?** Everything else is "later." → MVP scope
3. **What data do we store?** → database collections
4. **Who is allowed to see or do what?** → security and access rules
5. **What are our limits?** Deadline, team size, skill level. → tech choices and how much to build
6. **What is the riskiest part?** Build or test it first. → for RideLink: seat booking (race condition) and SOS
7. **Only now: which tools?** Pick the simplest tools that fit the answers above.

If you can't explain why a tool or design is in the docs, ask "why this?" until you can.

## 2. What is expensive to change vs cheap

| Expensive (think carefully now)                                    | Cheap (change freely later)      |
| ------------------------------------------------------------------ | -------------------------------- |
| Core database shape (collections and relationships)                | Adding or removing a feature     |
| Auth approach (JWT + refresh tokens)                               | UI screens and styling           |
| Which service talks to which (only Express touches DB/ML/Firebase) | Prices, rules, validation limits |
| Repo structure                                                     | Which host we deploy to          |

This is why we build MVP first. Chat, AI, and verification are **separate layers** on top of the core. They can be added or dropped without breaking booking.

## 3. Adding a feature (example: "women-only rides")

Small features touch few places:

- `rides` schema: add `womenOnly: Boolean`
- Search API: add a filter
- Post-ride form: add a checkbox
- One test

Nothing else changes.

## 4. Removing a feature (example: chat)

- Delete the Socket.io chat routes and the chat page
- Remove the tasks from the backlog and the row from requirements
- Booking still works, because nothing core depends on chat

If removing something breaks the core, the design was too tangled. Note that in `decisions.md`.

## 5. The change process (every time)

1. **Discuss** in the group (2 minutes is enough for small changes).
2. **Write an entry in `decisions.md`**: date, what changed, why.
3. **Update the affected doc** (`01`, `02`, or `03`).
4. **Open or close GitHub Issues** so the board matches.
5. **Then code.**

## 6. Planning horizon

- **This week:** plan in detail.
- **Next 2-3 weeks:** plan roughly.
- **Everything beyond:** just a direction. Week 8 will look different once you reach it, and that is normal.

## 7. Signs the plan needs to change

- A task took 2x longer than estimated, twice in a row
- A feature nobody can explain the purpose of
- A teammate is blocked or overloaded for a week
- Faculty or a user gives feedback that contradicts a requirement

When any of these happens, raise it at the next Saturday check-in, use the change process above, and re-scope. Cutting scope early is a good decision.
