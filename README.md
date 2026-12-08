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
| `PATCH` | `/api/v1/doctors/:id` | Toggle doctor availability |
| `GET` | `/api/v1/appointments/availability?doctorId=<id>&date=YYYY-MM-DD` | List booked time slots for a doctor and date |
| `POST` | `/api/v1/appointments` | Book an appointment |
| `GET` | `/api/v1/appointments/my` | List the signed-in patient's appointments |
| `GET` | `/api/v1/appointments` | List appointments for the doctor panel |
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

**Level 2.** The API exposes versioned resource URLs and uses HTTP methods and status codes to represent operations and outcomes. It does not provide hypermedia controls (HATEOAS), so it does not reach Level 3.

## Performance and measurement evidence

The bundle sizes below are from local Vite production builds of the current app before and after toggling the Doctor Panel route between eager and lazy loading. Sizes are uncompressed build output.

### Lazy-loaded Doctor Panel bundle

| Build | Main JavaScript bundle | Doctor Panel chunk |
| --- | ---: | ---: |
| Before lazy loading | 186.50 kB | Included in main bundle |
| After lazy loading | 183.63 kB | 4.26 kB |

The lazy build reported gzip sizes of 59.00 kB for the main JavaScript bundle and 1.69 kB for the Doctor Panel chunk. The build output confirms a separate chunk; capture a screenshot of that output and of the chunk loading only when `/doctor` is opened under Slow 3G.

### Doctor-list cache timings

Record three `MISS` and three `HIT` response times for `GET /api/v1/doctors`.

| Request | Cache result | Response time |
| --- | --- | --- |
| 1 | MISS | 58.11 ms |
| 2 | MISS | 26.21 ms |
| 3 | MISS | 39.06 ms |
| Average | MISS | 41.13 ms |
| 1 | HIT | 24.23 ms |
| 2 | HIT | 20.70 ms |
| 3 | HIT | 21.33 ms |
| Average | HIT | 22.09 ms |

**Interpretation:** In this local HTTP measurement, cached `HIT` responses averaged 22.09 ms versus 41.13 ms for database-backed `MISS` responses.

These six response times were measured against the local API with PowerShell's HTTP client, alternating each `MISS`/`HIT` pair after cache invalidation; repeat in Postman and capture its timing/header evidence for the report.

### Asynchronous reminder evidence

The reminder listener logs `[REMINDER] start` and `[REMINDER] done` around a two-second simulated delay; the booking controller emits the event after saving and returns without waiting for that delay. Capture console output showing the request logger's POST completion before `[REMINDER] done`.

## Scaling analysis

With three backend instances, node-cache is not shared, so instances can return stale/inconsistent doctor data; use Redis and invalidate the shared key. An in-process EventEmitter only processes the reminder on the instance handling the booking; use a shared durable queue with separate workers. The partial unique database index prevents concurrent slot clashes across instances, while the preliminary clash query returns a clear conflict response for ordinary duplicate requests. Stateless API instances should rely on shared infrastructure rather than local memory.

## Submission evidence checklist

- [ ] Public repository named `itue301-exam-[roll-number]-[batch]`
- [ ] `/frontend`, `/backend`, this `README.md`, and committed environment examples (never real `.env` files)
- [ ] Screenshots: appointments page and filters; successful booking; double-booking conflict; lazy bundle and Slow 3G load; cache `MISS` and `HIT`; asynchronous reminder log; saved MongoDB appointment
- [ ] PDF report named `[RollNo]_SetB_Report.pdf`
- [ ] Submit the public GitHub repository link, final commit SHA, and PDF through the faculty Google Form
