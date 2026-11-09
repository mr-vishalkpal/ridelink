# RideLink — System Design (Step 7)

Architecture diagram was shown above in chat. Core rule it encodes: **only the Express API talks to MongoDB, the ML microservice, or Firebase.** The client never does. Keep this invariant throughout — it's your main line of defense against someone bypassing validation.

---

## MongoDB Schema

### `users`

| Field              | Type                            | Notes                                    |
| ------------------ | ------------------------------- | ---------------------------------------- |
| `_id`              | ObjectId                        |                                          |
| `name`             | String                          |                                          |
| `email`            | String                          | unique index                             |
| `passwordHash`     | String                          | Bcrypt, never return in API responses    |
| `phone`            | String (encrypted)              | AES-256-GCM at rest — see Security notes |
| `role`             | Enum: `driver`, `rider`, `both` |                                          |
| `isPhoneVerified`  | Boolean                         |                                          |
| `isSelfieVerified` | Boolean                         |                                          |
| `profilePhotoUrl`  | String                          |                                          |
| `avgRating`        | Number                          | denormalized, recomputed on new review   |
| `ratingCount`      | Number                          |                                          |
| `createdAt`        | Date                            |                                          |

### `rides`

| Field               | Type                                     | Notes                                                                                                                                                            |
| ------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `_id`               | ObjectId                                 |                                                                                                                                                                  |
| `driverId`          | ObjectId → `users`                       |                                                                                                                                                                  |
| `route.origin`      | `{ lat, lng, address }`                  |                                                                                                                                                                  |
| `route.destination` | `{ lat, lng, address }`                  |                                                                                                                                                                  |
| `departureTime`     | Date                                     |                                                                                                                                                                  |
| `seatsTotal`        | Number                                   |                                                                                                                                                                  |
| `seatsAvailable`    | Number                                   | decremented on booking — **use `findOneAndUpdate` with a seat-count filter, not read-then-write, to avoid a race condition where two riders book the last seat** |
| `pricePerSeat`      | Number                                   |                                                                                                                                                                  |
| `status`            | Enum: `active`, `completed`, `cancelled` |                                                                                                                                                                  |
| `createdAt`         | Date                                     |                                                                                                                                                                  |

Index: compound index on `route.origin`, `departureTime` for search performance as ride volume grows.

### `bookings`

| Field         | Type                                                   | Notes |
| ------------- | ------------------------------------------------------ | ----- |
| `_id`         | ObjectId                                               |       |
| `rideId`      | ObjectId → `rides`                                     |       |
| `riderId`     | ObjectId → `users`                                     |       |
| `seatsBooked` | Number                                                 |       |
| `status`      | Enum: `pending`, `confirmed`, `cancelled`, `completed` |       |
| `fareCharged` | Number                                                 |       |
| `bookedAt`    | Date                                                   |       |

### `reviews`

| Field        | Type                  | Notes                                       |
| ------------ | --------------------- | ------------------------------------------- |
| `_id`        | ObjectId              |                                             |
| `bookingId`  | ObjectId → `bookings` | only allow if booking status is `completed` |
| `reviewerId` | ObjectId → `users`    |                                             |
| `revieweeId` | ObjectId → `users`    |                                             |
| `rating`     | Number, 1–5           |                                             |
| `comment`    | String                |                                             |
| `createdAt`  | Date                  |                                             |

### `sos_events`

| Field         | Type                       | Notes |
| ------------- | -------------------------- | ----- |
| `_id`         | ObjectId                   |       |
| `userId`      | ObjectId → `users`         |       |
| `rideId`      | ObjectId → `rides`         |       |
| `location`    | `{ lat, lng }`             |       |
| `status`      | Enum: `active`, `resolved` |       |
| `triggeredAt` | Date                       |       |
| `resolvedAt`  | Date                       |       |

`chat` messages don't need a persistent collection for the MVP — Socket.io can relay them live per ride room. Add a `chat_messages` collection later only if you decide to persist chat history.

---

## API Contract

Auth notes: 🔒 = requires valid JWT. 🔒+owner = requires JWT **and** the resource must belong to the requester (e.g. only the driver who posted a ride can edit it). ⏱ = rate-limited more aggressively.

### Auth

| Method | Endpoint               | Auth                                     | Notes                                                                          |
| ------ | ---------------------- | ---------------------------------------- | ------------------------------------------------------------------------------ |
| POST   | `/api/auth/register`   | Public ⏱                                 | Validate email/password/phone server-side, never trust client validation alone |
| POST   | `/api/auth/verify-otp` | Public ⏱⏱                                | Brute-force target — rate-limit hard, lock after N failed attempts             |
| POST   | `/api/auth/login`      | Public ⏱                                 |                                                                                |
| POST   | `/api/auth/refresh`    | Requires refresh token (httpOnly cookie) |                                                                                |
| POST   | `/api/auth/logout`     | 🔒                                       |                                                                                |

### Users

| Method | Endpoint                   | Auth | Notes                                            |
| ------ | -------------------------- | ---- | ------------------------------------------------ |
| GET    | `/api/users/me`            | 🔒   | Never return `passwordHash`                      |
| PUT    | `/api/users/me`            | 🔒   | Validate all fields                              |
| POST   | `/api/users/verify-selfie` | 🔒   | Image upload, forward to verification step       |
| GET    | `/api/users/:id/reviews`   | 🔒   | Public-facing profile view, not sensitive fields |

### Rides

| Method | Endpoint            | Auth                  | Notes                        |
| ------ | ------------------- | --------------------- | ---------------------------- |
| POST   | `/api/rides`        | 🔒 (driver/both role) |                              |
| GET    | `/api/rides/search` | 🔒                    | Query by route + time window |
| GET    | `/api/rides/:id`    | 🔒                    |                              |
| PUT    | `/api/rides/:id`    | 🔒+owner              |                              |
| DELETE | `/api/rides/:id`    | 🔒+owner              |                              |

### Bookings

| Method | Endpoint                   | Auth     | Notes                                         |
| ------ | -------------------------- | -------- | --------------------------------------------- |
| POST   | `/api/bookings`            | 🔒       | Atomic seat-decrement (see schema note above) |
| PUT    | `/api/bookings/:id/cancel` | 🔒+owner |                                               |
| GET    | `/api/bookings/me`         | 🔒       |                                               |

### Reviews

| Method | Endpoint       | Auth | Notes                                         |
| ------ | -------------- | ---- | --------------------------------------------- |
| POST   | `/api/reviews` | 🔒   | Only if the underlying booking is `completed` |

### SOS

| Method | Endpoint               | Auth     | Notes                                                                                          |
| ------ | ---------------------- | -------- | ---------------------------------------------------------------------------------------------- |
| POST   | `/api/sos/trigger`     | 🔒       | Highest priority path — minimal friction, log immediately, don't let validation slow this down |
| PUT    | `/api/sos/:id/resolve` | 🔒+owner |                                                                                                |

### Real-time (Socket.io, not REST)

- Handshake authenticates via JWT (pass token on connection, not after).
- `join_ride_room` — server checks the user is the driver or a **confirmed** rider of that ride before allowing the join. Don't let someone join a chat room for a ride they're not part of.
- `send_message` / `receive_message` events scoped to `ride:{rideId}` rooms.

### ML microservice (internal only — never exposed to the client)

- `POST /internal/ml/match` — called server-to-server from Express, not from the client
- `POST /internal/ml/fare-predict`
- Secure with an internal-only network rule or a shared internal API key — this service should be unreachable from the public internet in production.

---

**Next (Step 8): Break into tasks** — turn this into a GitHub Issues backlog split across your two names, mapped to the Week 1–10 roadmap from the earlier plan.
