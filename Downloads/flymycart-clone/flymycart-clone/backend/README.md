# Globe Courier Clone — FastAPI Backend

Python backend for the React frontend in the parent folder.
Stack: **FastAPI + SQLAlchemy 2.0 + Pydantic v2**, JWT auth (PyJWT),
bcrypt password hashing (pwdlib), SQLite locally / PostgreSQL (Neon) in production.

## Run locally (zero setup — SQLite)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
- API: http://localhost:8000 · Docs (Swagger): http://localhost:8000/docs
- Health: http://localhost:8000/api/health
- Tables + seed data (Shopza products, XMAS15 offer) are created on startup.

Run the frontend in another terminal (from project root): `npm install && npm run dev`
→ http://localhost:5173 (it calls `VITE_API_URL`, default `http://localhost:8000`).

## Tests
```bash
cd backend && .venv/bin/python -m pytest -q     # 9 tests, temp SQLite
```

## Env vars (copy `.env.example` to `.env`)
| Var | Meaning |
|---|---|
| `DATABASE_URL` | Default `sqlite:///./flymycart.db`. Production: Neon Postgres URL |
| `JWT_SECRET` | Long random string for signing tokens. **Must change in production** |
| `JWT_EXPIRE_MINUTES` | Token lifetime (default 10080 = 7 days) |
| `CORS_ORIGINS` | Comma-separated frontend origins (localhost:5173 + Vercel URL by default) |
| `PORT` | Port for the server (default 8000) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Optional. If **both** set, an admin user is seeded on startup (needed for `GET /api/vendor/applications`). Never hardcode/commit a real password |

## API list
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/` , `/api/health` | – | Service info / health check |
| POST | `/api/auth/signup` | – | Create account → JWT |
| POST | `/api/auth/login` | – | Login → JWT |
| GET/PUT | `/api/auth/me` | ✅ | Profile |
| GET/POST | `/api/addresses` | ✅ | List / add address |
| PUT/DELETE | `/api/addresses/{id}` | ✅ | Update / delete own address |
| POST | `/api/rates/quote` | – | Carrier **estimate** quotes (`estimate: true`) |
| POST | `/api/bookings` | ✅ | Book shipment → AWB (`FMC…`) + tracking events |
| GET | `/api/bookings`, `/api/bookings/{id}` | ✅ | My bookings |
| GET | `/api/track/{awb}` | – | Public tracking; real 404 for unknown AWB |
| GET | `/api/shopza/products` | – | Seeded products |
| POST/GET | `/api/shopza/orders` | ✅ | Create order (server-side total) / my orders |
| GET | `/api/offers` | – | Active offers |
| POST | `/api/offers/validate` | – | Validate code + discount math |
| POST | `/api/vendor/apply` | – | Vendor application |
| GET | `/api/vendor/applications` | admin | List applications |
| POST | `/api/enquiries` | – | Contact enquiry |
| GET | `/api/chat` | – | Is the AI agent set up? |
| GET | `/api/chat/test` | – | Page to try the AI agent, not linked from the site |
| POST | `/api/chat` | optional | AI agent: tracking, prices and website content for everyone. Signed in: book, and see, change or cancel own bookings before pickup. Everything it saves waits for a Confirm (limits in `app/actions.py`). No refunds or price changes. Needs `GEMINI_API_KEY`. The window is `src/chat.jsx`, not shown on the site yet |

Booking status flow: `booked → pickup_scheduled → picked_up → in_transit →
out_for_delivery → delivered` (events stored in `tracking_events`; ops/admin
updates status as the parcel moves — no admin UI yet).

## Production database — Neon (free)
1. Create a project at https://neon.tech → copy the connection string.
2. Set `DATABASE_URL=postgresql://user:pass@ep-xxxx.aws.neon.tech/dbname?sslmode=require`
   in the backend host's env vars. Tables + seed are created on first startup.
3. Set a strong `JWT_SECRET` and `CORS_ORIGINS` to your frontend URL(s).

## Deploy the backend
**Render (free web service, recommended):**
1. Push this repo to GitHub (backend lives in `Downloads/flymycart-clone/flymycart-clone/backend`
   in `siva071/freshdigitalcreations`, or move it to repo root — your choice).
2. Render → New → Web Service → connect the repo.
3. Root Directory: the `backend` folder path. Runtime: Python 3.
4. Build command: `pip install -r requirements.txt`
5. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
6. Env vars: `DATABASE_URL` (Neon), `JWT_SECRET`, `CORS_ORIGINS=https://flymycart-clone.vercel.app`,
   optional `ADMIN_EMAIL`/`ADMIN_PASSWORD`. Deploy → note the `https://….onrender.com` URL.
   (Free tier sleeps when idle; first request can take ~30–60s.)
7. Frontend: in Vercel project settings set `VITE_API_URL=https://….onrender.com`, redeploy frontend.

**Vercel serverless (alternative):** FastAPI can run via an `api/index.py` ASGI
handler + `vercel.json` rewrites in a separate Vercel project with Root Directory
= `backend`. Works, but cold starts + Neon connection pooling need care; Render is simpler.

## Honest TODOs / placeholders
- **Live carrier rates & tracking:** DHL/FedEx/UPS/Aramex APIs need business
  accounts + API keys. Until then quotes are the estimate table (`app/rates.py`)
  and tracking shows our own booking events only.
- **Payments:** Shopza orders are `payment_status: pending`, method
  `whatsapp`/`cod`. Razorpay needs keys + checkout + webhook verification.
- **OTP / SMS / email verification:** not built (needs SMS/email provider).
- **WhatsApp API:** checkout/booking still open `wa.me` links; official
  WhatsApp Business API needs a Meta app + number approval.
- **Admin UI:** none — vendor applications list is API-only (admin JWT).
- **Migrations:** tables auto-create on startup; use Alembic before schema changes on a live DB.
