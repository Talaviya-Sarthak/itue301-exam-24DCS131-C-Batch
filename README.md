# MediSlot Clinic Appointment Booking System

MediSlot is a clinic appointment booking application for patients and doctors. It is being developed for the ITUE301 Advanced Web Development Frameworks practical examination (Set B).

## Project status

The backend is in `backend/`. A React frontend and the measured evidence requested by the practical are not present yet; sections for them are included below as a submission checklist.

## Technology

- Frontend: React and Vite (planned)
- Backend: Node.js, Express, and MongoDB with Mongoose
- Authentication: JWT and bcrypt
- Caching: node-cache
- Background events: Node.js EventEmitter

## UI direction

Use a **light theme** with a **skeuomorphic** visual style for the frontend. Keep the interface readable and provide clear feedback for loading, errors, appointment status, and actions.

## Prerequisites

- Node.js and npm
- MongoDB, either a local instance or MongoDB Atlas

## MongoDB and environment setup

1. Start a MongoDB instance or create a MongoDB Atlas database.
2. Create `backend/.env` with the following values:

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

The seed script inserts sample doctors and demo patient and doctor accounts. Use only in a local or test database, and change/remove demo credentials before any deployment.

## Run the backend

From `backend/`:

```powershell
npm start
```

The API listens on port `5000` by default, or on the port configured by `PORT`. The server connects to MongoDB before it starts accepting requests.

## Run the frontend

The frontend has not been added yet. Once available, install and start it from the `frontend/` directory:

```powershell
cd frontend
npm install
npm run dev
```

Configure the Vite API base URL in `frontend/.env` (for example, `VITE_API_URL=http://localhost:5000/api/v1`) and use it in the frontend API requests.

## API overview

The backend mounts its versioned routes under `/api/v1`:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Register a patient |
| `POST` | `/api/v1/auth/login` | Authenticate and issue a JWT |
| `GET` | `/api/v1/doctors` | List doctors |
| `PATCH` | `/api/v1/doctors/:id` | Toggle doctor availability |
| `POST` | `/api/v1/appointments` | Book an appointment |
| `GET` | `/api/v1/appointments/my` | List the signed-in patient's appointments |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Cancel an appointment |
| `PATCH` | `/api/v1/appointments/:id/status` | Advance an appointment's status |

Protected endpoints require `Authorization: Bearer <token>`. Access is further restricted by user role where applicable.

## Appointment rules

- Allowed time slots: `09:00`, `09:30`, `10:00`, `10:30`, `11:00`, `11:30`, `12:00`, and `12:30`.
- A video visit costs 80% of the doctor's consultation fee, rounded to the nearest rupee. An in-person visit costs the full fee.
- A doctor cannot have more than one non-cancelled appointment for the same date and time slot.
- Appointment statuses progress in order: `booked` → `checked-in` → `in-consultation` → `completed`.

## Richardson Maturity Model

**Target: Level 2.** The API exposes resources at versioned URLs and uses HTTP methods and status codes to represent operations and outcomes. It does not currently document hypermedia controls (HATEOAS), so it is not presented as Level 3.

## Performance and measurement evidence

Record measurements from actual builds and Postman runs before submission; do not treat these placeholders as results.

### Lazy-loaded Doctor Panel bundle

| Build | Main JavaScript bundle size |
| --- | --- |
| Before lazy loading | Pending measurement |
| After lazy loading | Pending measurement |

Attach evidence of the separate Doctor Panel chunk in the build output and of that chunk loading only when `/doctor` is opened under Slow 3G.

### Doctor-list cache timings

Record three `MISS` and three `HIT` response times for `GET /api/v1/doctors`.

| Request | Cache result | Response time |
| --- | --- | --- |
| 1 | MISS | Pending measurement |
| 2 | MISS | Pending measurement |
| 3 | MISS | Pending measurement |
| Average | MISS | Pending calculation |
| 1 | HIT | Pending measurement |
| 2 | HIT | Pending measurement |
| 3 | HIT | Pending measurement |
| Average | HIT | Pending calculation |

**Interpretation:** Add one sentence comparing the measured average `MISS` and `HIT` times.

### Asynchronous reminder evidence

Capture console output showing the request logger's `POST /api/v1/appointments` completion before the `[REMINDER] done` message. The booking response should not wait for the simulated reminder.

## Scaling analysis

With three backend instances, each instance's in-memory node-cache can hold a different doctor list, so replace it with a shared cache such as Redis and invalidate the shared key on updates. An in-process EventEmitter delivers reminders only on the instance that receives the booking, so publish jobs to a shared queue and process them with workers. Two instances can pass a read-then-write slot check concurrently; enforce uniqueness atomically in the database (for example, with a suitable unique index/booking strategy) and handle conflicts. Stateless API instances should rely on shared infrastructure rather than instance-local state.

## Submission evidence checklist

- [ ] Public repository named `itue301-exam-[roll-number]-[batch]`
- [ ] `/frontend`, `/backend`, this `README.md`, and a committed `.env.example` (never the real `.env`)
- [ ] Screenshots: appointments page and filters; successful booking; double-booking conflict; lazy bundle and Slow 3G load; cache `MISS` and `HIT`; asynchronous reminder log; saved MongoDB appointment
- [ ] PDF report named `[RollNo]_SetB_Report.pdf`
- [ ] Submit the public GitHub repository link, final commit SHA, and PDF through the faculty Google Form
