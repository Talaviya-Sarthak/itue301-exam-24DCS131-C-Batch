# MediSlot Clinic Appointment Booking System

MediSlot is a clinic appointment booking application for patients and doctors. It is being developed for the ITUE301 Advanced Web Development Frameworks practical examination (Set B).

## Project structure

- `frontend/` — React and Vite application
- `backend/` — Express API, Mongoose models, middleware, and event listener

## Technology

- Frontend: React, Vite, and React Router
- Backend: Node.js, Express, and MongoDB with Mongoose
- Authentication: JWT and bcrypt
- Caching: node-cache
- Background events: Node.js EventEmitter

The interface uses a light skeuomorphic style, with tactile cards and controls, appointment status badges, and loading/error feedback.

## Prerequisites

- Node.js and npm
- MongoDB, either a local instance or MongoDB Atlas

## MongoDB and environment setup

1. Start a MongoDB instance or create a MongoDB Atlas database.
2. Copy `backend/.env.example` to `backend/.env` and set the following values:

   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=replace-with-a-long-random-secret
   PORT=5000
   ```

   For Atlas, replace `MONGO_URI` with the connection string for your database. Keep `.env` private and do not commit it.
3. Install backend dependencies and seed the database:

   ```powershell
   cd backend
   npm install
   npm run seed
   ```

The seed script inserts four sample doctors (including one unavailable doctor) and demo accounts:

| Role | Email | Password |
| --- | --- | --- |
| Doctor | `doctor@medislot.in` | `Doctor@123` |
| Patient | `patient@medislot.in` | `Patient@123` |

Use only in a local or test database, and change/remove demo credentials before any deployment.

## Run the backend

From `backend/`:

```powershell
npm start
```

The API listens on port `5000` by default, or on the port configured by `PORT`. The server connects to MongoDB before it starts accepting requests.

## Run the frontend

From the repository root, copy `frontend/.env.example` to `frontend/.env` if you need to change the API URL, then install and start it:

```powershell
npm --prefix frontend install
npm --prefix frontend run dev
```

The default API base URL is `http://localhost:5000/api/v1`. The frontend build can be checked with `npm --prefix frontend run build`.

## API overview

The backend mounts its versioned routes under `/api/v1`:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Register a patient |
| `POST` | `/api/v1/auth/login` | Authenticate and issue a JWT |
| `GET` | `/api/v1/doctors` | List doctors |
| `GET` | `/api/v1/doctors/:id` | Get a doctor |
| `PATCH` | `/api/v1/doctors/:id` | Toggle doctor availability |
| `GET` | `/api/v1/appointments/availability?doctorId=<id>&date=YYYY-MM-DD` | List booked time slots for a doctor and date |
| `POST` | `/api/v1/appointments` | Book an appointment |
| `GET` | `/api/v1/appointments/my` | List the signed-in patient's appointments |
| `GET` | `/api/v1/appointments` | List appointments for the doctor panel |
| `GET` | `/api/v1/appointments/:id` | Get an appointment (owner patient or doctor) |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Cancel an appointment |
| `PATCH` | `/api/v1/appointments/:id/status` | Advance an appointment's status |

Protected endpoints require `Authorization: Bearer <token>`. Access is further restricted by user role where applicable.

The global request logger records the final status and response time. The 404 and error handlers return structured JSON without a stack trace. Validation errors map to 400, duplicate keys to 409, invalid ObjectIds to 400, and unexpected server errors to a generic 500 response.

## Frontend features

- Login and patient registration, with auth state stored through `AuthContext`.
- Protected booking and appointment pages, plus a doctor-only panel loaded using `React.lazy` and `Suspense`.
- Live doctor fee display; video visits use the reduced fee calculated for display and independently recomputed by the server.
- Live slot availability disables already-booked times for the selected doctor and date; the API still rejects a conflicting booking if another patient takes the slot concurrently.
- Appointment cards with formatted dates, status badges, video tags, and cancellation controls.
- Patient-side status and visit-type filters operate on the fetched appointments without another API request.
- Doctor tools show the appointment queue, advance valid appointment statuses, and toggle doctor availability.

## Appointment rules

- Allowed time slots: `09:00`, `09:30`, `10:00`, `10:30`, `11:00`, `11:30`, `12:00`, and `12:30`.
- A video visit costs 80% of the doctor's consultation fee, rounded to the nearest rupee. An in-person visit costs the full fee.
- A doctor cannot have more than one non-cancelled appointment for the same date and time slot. A partial unique database index enforces this even if simultaneous requests reach separate server instances.
- Booking a slot marks only that doctor/date/time combination unavailable; the doctor's global availability and other slots remain unchanged. The booking form disables occupied slots and refreshes availability when the doctor or date changes.
- Cancelling a booked appointment releases its time slot for another patient.
- Appointment statuses progress in order: `booked` → `checked-in` → `in-consultation` → `completed`.

## Richardson Maturity Model

**Level 3 (HATEOAS).** API responses include `_links` that identify related resources and available actions, including self, booking, cancellation, availability, and the doctor's next valid status transition. Clients can discover these next steps from the response instead of constructing every related URL themselves.

## Performance and measurement evidence

The bundle sizes below are from local Vite production builds of the current app before and after toggling the Doctor Panel route between eager and lazy loading. Sizes are uncompressed build output.

### Lazy-loaded Doctor Panel bundle

| Build | Main JavaScript bundle | Doctor Panel chunk |
| --- | ---: | ---: |
| Before lazy loading | 186.50 kB | Included in main bundle |
| After lazy loading | 183.63 kB | 4.26 kB |

The lazy build reported gzip sizes of 59.00 kB for the main JavaScript bundle and 1.69 kB for the Doctor Panel chunk. The build output confirms a separate chunk; capture a screenshot of that output and of the chunk loading only when `/doctor` is opened under Slow 3G.

### Doctor-list cache timings

The report screenshots show Postman response times for two `MISS` requests and two `HIT` requests. The practical asks for three of each, so collect one more of each and update the final averages before submission.

| Postman request | Cache result | Response time |
| --- | --- | ---: |
| 1 | MISS | 7 ms |
| 2 | MISS | 15 ms |
| Average | MISS | 11 ms (provisional; 2 samples) |
| 1 | HIT | 3 ms |
| 2 | HIT | 5 ms |
| Average | HIT | 4 ms (provisional; 2 samples) |

**Interpretation:** Across the two captured Postman requests so far, `HIT` averaged 4 ms versus 11 ms for `MISS`; collect the third of each and recalculate the final averages.

For each timing pair, request `GET /api/v1/doctors` once for a `MISS`, then send it again for a `HIT`. To produce another `MISS`, use the doctor availability `PATCH` endpoint to invalidate the cache before repeating the GET pair.

Supplemental local measurements taken with PowerShell (not the required Postman evidence): `MISS` results were 58.11, 26.21, and 39.06 ms (average 41.13 ms); `HIT` results were 24.23, 20.70, and 21.33 ms (average 22.09 ms).

### Asynchronous reminder evidence

The reminder listener logs `[REMINDER] start` and `[REMINDER] done` around a two-second simulated delay; the booking controller emits the event after saving and returns without waiting for that delay. The supplied console screenshot shows the request logger's `POST /api/v1/appointments` 201 completion before `[REMINDER] done`.

## Scaling analysis

With three instances, `node-cache` is local to each process and can return stale or inconsistent doctor data; replace it with shared Redis and invalidate the shared key.
An in-process `EventEmitter` handles a reminder only on the instance receiving the booking; publish reminders to a shared durable queue for workers.
Two simultaneous slot checks can pass on different instances; the partial unique MongoDB index atomically prevents duplicate active bookings and returns a conflict.
Stateless API instances should keep no coordination state in local memory and rely on shared services such as Redis, MongoDB, and the queue.
