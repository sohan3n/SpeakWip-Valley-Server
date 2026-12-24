# Speakwip Valley — Server (Backend API)

Express + MongoDB backend API powering the **Speakwip Valley** companion web app — auth, RBAC, dual sandbox payments, and the AI-powered 4-skills Practice Studio.

## 🎯 Context

Speakwip Valley is a 100% offline English learning institute in **Hathazari, Chattogram, Bangladesh** (serving especially Madrasa students). This backend extends those offline cohorts with structured course enrollment, dual sandbox payments, role-based dashboards, and AI practice tools. It serves exactly **3 roles** — **Student** (default on signup: enrollments, payment tracking, gated Practice Studio), **Instructor** (courses/resources CRUD + enrollment status management), and **Admin** (user & role management, block/unblock with instant cutoff, cohort access codes, full payments ledger). Feature details and the client-side UX live in the [Client README](https://github.com/sohan3n/SpeakWip-Valley-Client).

## 🔗 Live API & Health Check

| | |
|---|---|
| **Live API** | https://speakwip-valley-server.onrender.com |
| **Health Check** | https://speakwip-valley-server.onrender.com/api/health |
| **Server Repo** | https://github.com/sohan3n/SpeakWip-Valley-Server |
| **Client Repo** | https://github.com/sohan3n/SpeakWip-Valley-Client |

## 🛠 Tech Stack

Verified from `package.json`:

- **Node.js + Express 5** (ES Modules, `"type": "module"`)
- **MongoDB + Mongoose**
- **JWT** (`jsonwebtoken`) + **bcryptjs** — `HttpOnly` cookie sessions
- **Google Auth Library** — Google Login token verification
- **Resend** — transactional email (verification links)
- **Cloudinary + Multer** — image uploads (textbook photo OCR)
- **SSLCommerz** (`sslcommerz-lts`) — BDT sandbox payments
- **Stripe** — USD Checkout sessions
- **`@google/genai`** — Gemini AI using `gemini-3.5-flash-lite` (override with `GEMINI_MODEL`)
- **Zod** — request body validation
- **Free Dictionary API** — pronunciation/audio lookup for flashcards

## 🏗 Architecture & Security Guards

Mounted in `src/app.js` (with `trust proxy` set for Render's reverse proxy so `Secure` cookies work):

| Guard | Where | What it does |
|---|---|---|
| **`verifyToken`** | every private route | Reads the **`HttpOnly` cookie `swv_token`**, verifies the JWT, then **re-loads the user from MongoDB on every request** — so an Admin block, role change, or tools-access revocation cuts off access **instantly**, even if the old JWT is still valid. Returns `401` when unauthenticated/invalid, `403` when the live user is blocked. |
| **`verifyRole(...)`** | route-level RBAC | Allows only the listed roles (`student`, `instructor`, `admin`); otherwise `403`. |
| **`verifyToolsAccess`** | all 4 practice routers | Gates the paid AI/4-skills endpoints; returns `403` with `code: "TOOLS_LOCKED"` for locked students. Instructors & admins bypass automatically. |

**Payment & integrity design:**
- **Server-side verification, never trusts client amounts** — course prices are pulled from MongoDB and Tools Pass prices from server env (`amountBDT = course.priceBDT // Always pulled from DB, never client`); Stripe sessions are verified server-side, SSLCommerz `val_id` is validated against the gateway API before enrollment is marked paid.
- **Idempotent payment handling** — gateway callbacks (`/ssl/success`, `/ssl/ipn`) resolve the enrollment by unique `transactionId` before marking paid.
- **Duplicate active enrollment protection** — `400` at the controller **plus** a unique partial index on `{studentId, courseId}` for active statuses.
- **Seat limit checks** — enrollment is rejected (`400`) when `enrolledCount >= seatLimit`.
- **Admin self-protection** — an admin cannot block themselves or demote their own role (`400`).

## 📖 API Endpoint Reference

> All paths are relative to the API base URL. **Auth** = requires `verifyToken` (cookie). Role column lists required roles beyond authentication. Practice routes (Flashcards / Stories / Writing / Speaking) additionally require `verifyToolsAccess`.

### Health
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | — | Service health & environment |

### Auth (`/api/auth`)
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/register` | — | Email/password signup (sends verification email) |
| POST | `/login` | — | Email/password login → sets `swv_token` cookie |
| POST | `/google` | — | Google Login token verification |
| GET | `/verify-email/:token` | — | Verify email address |
| POST | `/logout` | — | Clear the auth cookie |
| GET | `/me` | Auth | Current session user |

### Courses (`/api/courses`)
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | — | List courses (server-side search / filter / sort / pagination) |
| GET | `/:id` | — | Course detail |
| POST | `/` | instructor, admin | Create course |
| PATCH | `/:id` | instructor, admin | Update course |
| DELETE | `/:id` | instructor, admin | Delete course |

### Resources (`/api/resources`)
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | — | List resources (type / level / search filters) |
| POST | `/` | instructor, admin | Create resource |
| PATCH | `/:id` | instructor, admin | Update resource |
| DELETE | `/:id` | instructor, admin | Delete resource |

### Upload (`/api/upload`)
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/` | Auth | Single image upload (multipart, max 2 MB) → Cloudinary URL |

### Enrollments (`/api/enrollments`)
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/my` | Auth | Own enrollment/payment history |
| GET | `/instructor` | instructor, admin | Enrollments for instructor's own courses |
| GET | `/all` | admin | Full payments ledger |
| PATCH | `/:id/status` | instructor, admin | Update status (`approved` / `completed` / `cancelled`) — instructors limited to their own courses |

### Payments (`/api/payments`)
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/initiate` | Auth | Start payment (SSLCommerz BDT or Stripe USD) → gateway URL |
| POST | `/stripe/verify` | Auth | Verify Stripe Checkout session server-side |
| POST | `/ssl/success` | gateway | SSLCommerz success callback (validates `val_id`) |
| POST | `/ssl/fail` | gateway | SSLCommerz failure callback |
| POST | `/ssl/cancel` | gateway | SSLCommerz cancel callback |
| POST | `/ssl/ipn` | gateway | SSLCommerz IPN (server-side verification) |

### Access Codes (`/api/access-codes`)
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/` | admin | List cohort access codes |
| POST | `/` | admin | Generate access code |
| PATCH | `/:id` | admin | Activate / deactivate / delete code |
| POST | `/redeem` | Auth | Redeem a code for tools access |

### Users (`/api/users`)
| Method | Path | Auth | Description |
|---|---|---|---|
| PATCH | `/profile` | Auth | Update own name & avatar |
| GET | `/` | admin | List users (search / role / status filters) |
| PATCH | `/:id/role` | admin | Change role (cannot demote self) |
| PATCH | `/:id/block` | admin | Block / unblock (cannot block self) |
| PATCH | `/:id/tools-access` | admin | One-click tools-access grant / revoke |

### Dashboard (`/api/dashboard`)
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/student` | Auth | Student KPIs & recent enrollments |
| GET | `/instructor` | instructor, admin | Instructor KPIs |
| GET | `/admin` | admin | Admin KPIs |

### Flashcards (`/api/flashcards`) — Auth + Tools Access
| Method | Path | Description |
|---|---|---|
| GET | `/decks` | List own decks |
| POST | `/decks` | Create deck |
| DELETE | `/decks/:id` | Delete deck (cards cascaded) |
| GET | `/decks/:id/cards` | Deck detail + cards |
| POST | `/decks/:id/cards/manual` | Add a card manually |
| POST | `/decks/:id/cards/paste` | Bulk-add cards from pasted words |
| POST | `/decks/:id/cards/photo` | Add cards from textbook photo (OCR, multipart) |
| PATCH | `/cards/:cardId/favorite` | Toggle favorite star |
| PATCH | `/cards/:cardId/mastery` | Set mastery status |
| DELETE | `/cards/:cardId` | Delete card |

### Stories (`/api/stories`) — Auth + Tools Access
| Method | Path | Description |
|---|---|---|
| GET | `/` | List own stories |
| POST | `/generate` | Generate a CEFR-graded story (Gemini) |
| POST | `/translate-selection` | Select-to-Translate (selected text → Bangla) |
| GET | `/:id` | Story detail + quiz |
| POST | `/:id/quiz` | Submit comprehension quiz |
| DELETE | `/:id` | Delete story |

### Writing (`/api/writing`) — Auth + Tools Access
| Method | Path | Description |
|---|---|---|
| GET | `/` | List own writing entries |
| POST | `/evaluate` | Evaluate submission (grammar / vocabulary / coherence) |
| DELETE | `/:id` | Delete entry |

### Speaking (`/api/speaking`) — Auth + Tools Access
| Method | Path | Description |
|---|---|---|
| POST | `/chat` | Continue AI speaking-tutor conversation |

## ⚙ Environment Variables Guide

**Zero real values are stored in this repo** — copy `.env.example` and fill in your own. Required variables throw at boot.

| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URI` | **Required** | MongoDB connection string |
| `CLIENT_URL` | **Required** | Frontend origin (CORS + cookie redirects) |
| `JWT_SECRET` | **Required** | Signs/verifies auth JWTs |
| `PORT` | Optional (5000) | HTTP listen port |
| `NODE_ENV` | Optional (`development`) | `production` enables secure-cookie behavior & silences request logging |
| `JWT_EXPIRES_IN` | Optional (`7d`) | Auth token lifetime |
| `GOOGLE_CLIENT_ID` | Optional | Verifies Google Login tokens |
| `RESEND_API_KEY` | Optional | Sends verification emails (Resend) |
| `FROM_EMAIL` | Optional (`onboarding@resend.dev`) | Email sender address |
| `CLOUDINARY_CLOUD_NAME` | Optional | Image hosting for photo OCR uploads |
| `CLOUDINARY_API_KEY` | Optional | Cloudinary credentials |
| `CLOUDINARY_API_SECRET` | Optional | Cloudinary credentials |
| `SERVER_URL` | Optional (`http://localhost:5000`) | Public API base used for payment gateway callbacks |
| `STRIPE_SECRET_KEY` | Optional | Stripe USD Checkout sessions |
| `SSLCZ_STORE_ID` | Optional | SSLCommerz BDT sandbox store |
| `SSLCZ_STORE_PASS` | Optional | SSLCommerz store password |
| `SSLCZ_IS_LIVE` | Optional (`false`) | Toggle sandbox vs live gateway |
| `TOOLS_PASS_PRICE_BDT` | Optional (499) | Tools-Only Pass price in BDT |
| `TOOLS_PASS_PRICE_USD` | Optional (5) | Tools-Only Pass price in USD |
| `GEMINI_API_KEY` | Required for AI tools | Gemini API key (flashcard OCR, stories, writing, speaking) |
| `GEMINI_MODEL` | Optional (`gemini-3.5-flash-lite`) | Gemini model override |

## 🌱 Database Seeding & Local Setup

```bash
# 1. Clone
git clone https://github.com/sohan3n/SpeakWip-Valley-Server.git
cd SpeakWip-Valley-Server

# 2. Install
npm install

# 3. Environment — create a .env file (see .env.example for the template;
#    fill in your own values, never commit .env)
#    Minimum required: MONGO_URI, CLIENT_URL, JWT_SECRET
#    Add GEMINI_API_KEY to use the AI Practice Studio

# 4. Seed verified reviewer accounts, demo courses & resources (idempotent — safe to re-run)
node src/scripts/seed.js

# 5. Run
npm run dev      # development (nodemon)
npm start        # production (node src/server.js)
```

**Render deployment notes:**
- Build command: `npm install` (no compile step) · Start command: `npm start`
- Set all environment variables above in the Render dashboard (never commit them)
- `trust proxy` is already enabled in `src/app.js`, so `Secure` cookies work behind Render's reverse proxy
- Point the client's `NEXT_PUBLIC_API_URL` at the Render URL, and set `CLIENT_URL` to the Vercel URL

## 🧪 Seeded Test Accounts

All three accounts are seeded with `isVerified: true` and ready to log in immediately:

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@speakwipvalley.com` | `Admin@123` |
| **Instructor** | `instructor@speakwipvalley.com` | `Instructor@123` |
| **Student** (tools unlocked) | `student@speakwipvalley.com` | `Student@123` |
