# RideLink Docs

Everything about _what_ we are building and _why_ lives here. Both of us can read and edit these files.

**Team:** Vishal Kumar Pal (23BTCSE018), Akib Ali (23BTCSE006)

## Index

| File                         | What it is                                                            | When to open it                             |
| ---------------------------- | --------------------------------------------------------------------- | ------------------------------------------- |
| `01-requirements.md`         | Problem, users, functional and non-functional requirements, MVP scope | When unsure what a feature is for           |
| `02-system-design.md`        | MongoDB schema + API contract + architecture rules                    | Before writing any endpoint or model        |
| `03-task-backlog.md`         | Week-by-week task list with owners                                    | Every Sunday planning session               |
| `04-dev-plan.md`             | Sprint schedule, testing strategy, CI/CD                              | When planning a week                        |
| `05-learning-guide.md`       | What to learn before each phase                                       | 2-3 days before a phase starts              |
| `06-team-split.md`           | Who owns what (revised, lighter workload for Akib)                    | When picking up or reassigning tasks        |
| `07-how-we-change-things.md` | How to think about design, and how to add/remove features             | Before changing any feature, schema, or API |
| `decisions.md`               | Change log: every decision and why                                    | Add an entry whenever something changes     |

## The one rule

If a PR changes a **feature, the database schema, or an API**, it must also update the matching doc in this folder, and add a line to `decisions.md`.

Docs that don't match the code are worse than no docs.

## How to edit

- Small fix (typo, clarification): edit directly on a branch, open a PR.
- Real change (new feature, schema change, removed feature): follow `07-how-we-change-things.md`.
- Not sure? Ask in the group first. Editing docs is never a "wrong" thing to do.
