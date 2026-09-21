# RideLink — What to Learn Before Each Phase

**Approach:** don't try to learn everything before Week 1. Learn each phase's topics in the 2–3 days before you start that phase's coding — it sticks better and you won't forget it by the time you use it. Treat this as a per-phase checklist, not a one-time syllabus.

---

## Before Week 1 (Setup)

- **Git & GitHub workflow** — branches, pull requests, resolving merge conflicts (you'll hit this fast with 2 people)
- **REST API fundamentals** — what a REST endpoint is, HTTP methods/status codes, request/response cycle
- **Express.js basics** — routes, middleware, `req`/`res`, error-handling middleware
- **MongoDB + Mongoose basics** — documents vs collections, schemas, basic CRUD
- **Environment variables / `.env` management** — why secrets never go in code
- **Vite + React basics** (if rusty) — component structure, `useState`/`useEffect`

*You already have prior MERN experience per your proposal — this is mostly a refresher pass, not new material.*

---

## Before Week 2–3 (Auth & Security)

- **JWT (JSON Web Tokens)** — what's inside a JWT, access token vs refresh token, why refresh tokens live in httpOnly cookies
- **Password hashing** — why Bcrypt, what "salt rounds" means, why you never store or log plaintext passwords
- **Input validation libraries** — Zod or Joi, schema-based validation on the backend
- **Rate limiting concept** — why `/auth` routes need it, what `express-rate-limit` does
- **Symmetric encryption basics** — AES-256-GCM at a conceptual level: what "encryption key" and "IV" mean, since you're encrypting the phone field
- **React Context API** — for storing auth state across the app
- **Protected routes in React Router** — redirecting unauthenticated users

---

## Before Week 4–5 (Rides & Booking)

- **MongoDB indexing** — what a compound index is and why search gets slow without one
- **Atomic updates in MongoDB** — `findOneAndUpdate` with a filter condition (this is what prevents the seat-overbooking race condition — understand *why* read-then-write is unsafe before you write the booking logic)
- **Race conditions** — the general concept, not just the MongoDB fix for it
- **Query parameters & filtering in REST APIs** — how search-by-route-and-time should be structured
- **Controlled forms in React** — form state, validation feedback in the UI

---

## Before Week 6–7 (Real-time & Safety)

- **WebSockets vs REST** — why chat needs a persistent connection instead of polling
- **Socket.io fundamentals** — rooms, namespaces, authenticating a socket connection with a JWT at handshake
- **Browser Geolocation API** — `navigator.geolocation`, permissions, accuracy considerations (needed for SOS live location)
- **File/image upload handling** — Multer (or a cloud storage SDK) for the selfie verification upload
- **Authorization vs authentication** — the specific distinction matters here: authenticated ≠ allowed to join *this* ride's chat room

---

## Before Week 8 (AI/ML Layer)

- **Python basics refresh** (if it's been a while) — you'll be writing a small Flask/FastAPI service, not just scripts
- **scikit-learn fundamentals** — what a regression model is (for fare prediction), what similarity/distance-based matching looks like (for route ranking)
- **Haversine distance** — the formula for distance between two lat/lng points; you'll need this as a feature for both matching and fare prediction
- **Train/test split & basic model evaluation** — enough to sanity-check your model isn't just memorizing
- **Building a minimal API in Flask or FastAPI** — just enough to expose `/match` and `/fare-predict` endpoints
- **Calling one backend from another (server-to-server HTTP)** — how Express will call your Python service internally

*This is the one week where I'd genuinely recommend learning together rather than solo — it's new for both of you and it's your project's actual differentiator.*

---

## Before Week 9 (Maps, Cloud, Polish)

- **Leaflet.js basics** — map initialization, markers, drawing a route/polyline
- **GeoJSON** — the data format Leaflet expects for routes/shapes
- **Docker basics** — what a `Dockerfile` and container are (needed to deploy the ML microservice cleanly)
- **CI/CD concept + GitHub Actions YAML** — triggering lint/test/deploy on push
- **Deployment basics for your chosen hosts** — how env vars are set in Render/Railway/Vercel dashboards (different from local `.env`)

---

## Before Week 10 (Testing, Security, Demo)

- **OWASP Top 10** — at least skim what each of the 10 categories means, even without deep expertise
- **Jest + Supertest basics** — writing a backend test, mocking a database call or using `mongodb-memory-server`
- **`helmet.js` and CORS** — what security headers they add and why

---

