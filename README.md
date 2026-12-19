# 🚗 CampusPool

**Same route. Shared ride. Smarter commute.**

CampusPool is a campus carpooling and shared-cab coordination platform for Rajagiri students. It connects students travelling along similar routes so they can share rides and split the cost.

> CampusPool is **not** a cab-booking app. It does not book cabs or integrate with Uber/Rapido. It helps students make better use of journeys that are already happening.

**Live demo:** `[<your-vercel-url>](https://campus-pool-nine.vercel.app/)` · **API:** https://campuspool-skxv.onrender.com/health

<!-- Add 2-3 screenshots here: Find a ride, Ride detail, My rides -->

---

## The problem

- Students travelling to the same places often travel separately.
- Students with vehicles carry the fuel cost alone.
- Students booking cabs pay the full fare individually.
- WhatsApp groups have no structured listings, seat management or fare calculation.

## How it works

CampusPool supports two kinds of shared ride:

| Type | Flow |
|---|---|
| 🚗 **Own vehicle** | A student offers a ride with route, time and seats. Others request to join with their pickup and drop-off. The driver accepts or rejects. Fuel cost is split between everyone. |
| 🚕 **Shared cab** | A student books a cab on their own (Uber, Rapido, etc.) and creates a ride room. Others request to join. Once the fare is known, the creator enters it and CampusPool splits it. |

**Example:** a ₹240 ride to Vyttila costs ₹240 for one person. With the driver and one passenger it is ₹120 each, and with three people it is ₹80 each.

## Features

**Rides**
- Create rides of both types, with predefined campus pick-up and drop-off points
- Search by origin, destination, time window (±1 hour) and seats
- Fuzzy location matching (typing "vytila" finds Vyttila Mobility Hub)
- Expired rides are hidden automatically

**Joining and seats**
- Join requests with driver approval
- Seat counts update automatically on acceptance and cancellation
- Passengers see the price **if they join** before they request
- Time-conflict check, so nobody drives and rides at the same time

**Fare splitting**
- Cost is shared equally between the driver and accepted passengers
- Per-head amount is rounded up to whole rupees
- Cab fare can be entered after booking, and everyone's share updates

**Verification and access**
- Passwordless login with a 6-digit code emailed to the student's college address
- UID is taken from the email (`uid@rajagiri.edu.in`), so it can't be claimed by someone else
- Optional college roster: when loaded, only listed UIDs can sign up
- Phone numbers are visible only to the driver and accepted passengers

**Notifications and admin**
- In-app notifications (new request, accepted, declined, ride cancelled, fare updated)
- Admin dashboard with student UIDs and phone numbers, all rides, and popular routes

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React (Vite), React Router, Tailwind CSS |
| Backend | Python, Flask, SQLAlchemy, Flask-JWT-Extended |
| Database | PostgreSQL (production), SQLite (local) |
| Matching | RapidFuzz (fuzzy location matching) |
| Email | Brevo transactional email API |
| Hosting | Render (backend and database), Vercel (frontend) |
| Maps | OpenStreetMap with Leaflet (route preview, in progress) |

## Project structure

```
CampusPool/
├── backend/
│   ├── app.py              # App factory, config, blueprints
│   ├── models.py           # Database models
│   ├── utils.py            # Error helper, date parsing, notifications, conflict check
│   ├── seed.py             # Locations + demo data (also the demo reset command)
│   ├── load_roster.py      # Optional: load valid student UIDs from a CSV
│   ├── requirements.txt
│   ├── routes/
│   │   ├── auth.py         # Email-code login and signup
│   │   ├── rides.py        # Create, search, detail, fare, cancel
│   │   ├── requests.py     # Join, accept, reject, cancel
│   │   ├── notifications.py
│   │   └── admin.py        # Admin-only dashboard data
│   ├── services/
│   │   ├── fare.py         # Fare split logic
│   │   └── matching.py     # Fuzzy location matching
│   └── tests/
└── frontend/
    ├── vercel.json         # SPA rewrite for React Router
    └── src/
        ├── api.js          # Single API wrapper (token + error handling)
        ├── pages/          # Auth, Search, RideDetail, CreateRide, MyRides, Admin
        └── components/     # Layout, RideCard, StatusBadge, Bell, Toast, EmptyState
```

## Running locally

**Requirements:** Python 3.11+, Node.js 18+, Git.

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt

set DEMO_MODE=1                # macOS/Linux: export DEMO_MODE=1
python seed.py                 # creates the database and demo data
python app.py                  # http://localhost:5000
```

Without a `BREVO_API_KEY`, login codes are printed in the backend terminal instead of being emailed.

### Frontend

```bash
cd frontend
npm install
npm run dev                    # http://localhost:5173
```

The frontend talks to `http://localhost:5000` by default. Set `VITE_API_URL` to point it elsewhere.

### Demo accounts

With `DEMO_MODE=1`, these accounts log in with the fixed code `123456`:

| Email | Role in the demo |
|---|---|
| `rahul@rajagiri.edu.in` | Driver with a ride to Vyttila |
| `anjali@rajagiri.edu.in` | Passenger, and a cab-ride creator |
| `meera@rajagiri.edu.in` | Second passenger |

Any other college email needs a real emailed code. Run `python seed.py` again to reset all data.

## Environment variables

**Backend**

| Variable | Purpose | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | local SQLite file |
| `JWT_SECRET_KEY` | Signs login tokens. Use 32+ random characters | dev placeholder |
| `ALLOWED_EMAIL_DOMAIN` | Accepted email domain | `rajagiri.edu.in` |
| `UID_PATTERN` | Regex a student UID must match | `[A-Z0-9]{5,15}` |
| `ADMIN_EMAILS` | Comma-separated admin mailboxes | empty |
| `BREVO_API_KEY` | Brevo API key for sending codes | empty (codes print to console) |
| `MAIL_SENDER` | Sender address verified in Brevo | none |
| `DEMO_MODE` | `1` enables the fixed demo code for the three demo accounts | `0` |
| `DEMO_CODE` | The fixed demo code | `123456` |

**Frontend**

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend base URL, without a trailing slash. Read at build time |

## API overview

All endpoints except `/health`, `/locations` and the two login endpoints need `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/request-code` | Email a 6-digit login code |
| POST | `/auth/verify-code` | Verify the code; creates the account on first login |
| GET | `/auth/me` | Current user |
| GET | `/locations` | Predefined campus points |
| GET, POST | `/rides` | Search rides / create a ride |
| GET | `/rides/<id>` | Ride detail |
| PATCH | `/rides/<id>/cost` | Creator sets the actual fare or fuel cost |
| POST | `/rides/<id>/cancel` | Creator cancels |
| POST | `/rides/<id>/join` | Request a seat (`pickup_id`, `dropoff_id`) |
| GET | `/rides/<id>/requests` | Creator's incoming requests |
| POST | `/requests/<id>/accept`, `/reject`, `/cancel` | Request actions |
| GET | `/my/rides` | Rides offered and joined |
| GET, POST | `/notifications`, `/notifications/read` | Notifications |
| GET | `/admin/stats`, `/admin/users`, `/admin/rides` | Admin only |
| GET | `/health` | Health check |

## Reliability and design decisions

- **No overbooking.** Accepting a request locks the ride row and re-checks seats. Database constraints also stop seats going negative or above capacity.
- **No duplicate requests.** A unique constraint on `(ride_id, passenger_id)` enforces this in the database, not just in code.
- **Server-side validation.** The UI hides invalid actions, and the backend enforces every rule independently (own-ride joins, past times, full rides, conflicts).
- **Privacy.** Phone numbers are hidden until a request is accepted. UIDs are visible only to the account owner and admins.
- **Login codes** are stored hashed, expire after 10 minutes, allow 5 attempts, and can be re-requested once a minute.
- **Admin access** is controlled by an environment variable and checked on the server for every admin request.

## Tests

```bash
cd backend
pytest -v
```

The suite covers fare splitting, fuzzy location matching, email-code signup, UID derivation, admin access control, the last-seat race, duplicate joins and past-time rides.

## Deployment

| Part | Platform | Settings |
|---|---|---|
| Database | Render Postgres | Free plan |
| Backend | Render Web Service | Root `backend`, build `pip install -r requirements.txt`, start `gunicorn "app:create_app()"`, `PYTHON_VERSION=3.11.9` |
| Frontend | Vercel | Root `frontend`, framework Vite, `VITE_API_URL` set to the backend URL |

After the first deploy, seed the production database from your machine using the **External** database URL:

```bash
set DATABASE_URL=<external-database-url>
python seed.py
```

**Free-tier notes:** the Render backend sleeps after 15 minutes of inactivity and takes about a minute to wake, and the free Postgres database expires 30 days after creation. Re-seed before every demo, because demo rides are timed relative to the current time.

## Known limitations

- Without a college roster, verification confirms inbox ownership and UID format, not current enrolment.
- Notifications are in-app only (polled every 10 seconds); push notifications are not built.
- Payments are not handled. Fares are entered by the ride creator and shown to everyone.
- Matching is by exact origin and destination; "on the way" partial-route matching is not built yet.
- Cost sharing between private-vehicle owners and passengers should stay strictly cost-recovery. Compliance with local rules needs to be confirmed before real use.


## Acknowledgements

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
