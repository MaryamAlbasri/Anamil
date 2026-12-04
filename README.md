# Anamil (أنامل): Crafts Connect People

Anamil is a web platform that connects people who want to learn a craft or creative hobby with the teachers who practise it. Teachers get a professional profile, a shop and an organized lesson booking system. Beginners get an AI assistant that turns a plain description of their interests into matching hobbies, connects them with local teachers, and gives them a starter list of what to buy before their first lesson.

This repository contains the **React front-end** (Phase 4) and the **Node.js + Express + MongoDB back-end** in `server/` (Phases 5 and 6).

> **Live site:** https://anamil.onrender.com
> **Live API:** https://anamil-api.onrender.com (health check: `/api/health`)

## Features

- **Home**: hero slideshow, AI search, hobby categories and featured teachers
- **AI hobby finder**: describe what you enjoy and get 3 matching hobbies (simulated AI with loading and error states)
- **Browse**: filter teachers by craft, city and price, with a no-results state
- **Teacher profile**: lessons, shop and reviews tabs, and a "log in to book" modal
- **Accounts**: sign up, log in and password reset forms with validation
- **Craftsperson dashboard**: profile setup, lessons, booking requests, products and orders
- **Learner flow**: lesson booking, starter checklist, my bookings, cart and checkout
- **Shared bookings**: learners and craftspeople see the same booking data, so a cancellation or an accepted request shows on both sides
- **Admin panel**: verification requests, reported content and the crafts list
- Fully **responsive** for desktop and mobile

## Tech stack

| Tool | Purpose |
|------|---------|
| [React](https://react.dev) | UI components |
| [Vite](https://vitejs.dev) | Development server and build tool |
| [Tailwind CSS v4](https://tailwindcss.com) | Styling and responsive design |
| [React Router](https://reactrouter.com) | Page navigation |
| React Context + localStorage | Shared booking data that survives a page refresh |
| Google Fonts (DM Sans, Instrument Serif) | Typography |
| [Node.js](https://nodejs.org) + [Express 5](https://expressjs.com) | Back-end REST API |
| [MongoDB Atlas](https://www.mongodb.com/atlas) + [Mongoose](https://mongoosejs.com) | Database and data models |
| bcryptjs, jsonwebtoken | Password hashing and login tokens |
| express-validator | Request validation |
| [Render](https://render.com) | Hosting (front-end and back-end) |

## Getting started

### Requirements
- [Node.js](https://nodejs.org) 20 or newer (includes npm)
- Git
- A MongoDB Atlas connection string (ask the team lead; never commit it)

### 1. Clone
```bash
git clone https://github.com/MaryamAlbasri/Anamil.git
cd Anamil
```

### 2. Back-end (`server/`)
```bash
cd server
npm install
cp .env.example .env      # then fill in the values (see below)
npm run seed              # deletes all data and inserts the demo data
npm run dev               # API on http://localhost:4000
```
Check it works: open http://localhost:4000/api/health, it should show `"database": "connected"`.

| Script | What it does |
|--------|--------------|
| `npm run dev` | Starts the API and restarts it when a file changes (nodemon) |
| `npm start` | Starts the API (used by Render) |
| `npm run seed` | Deletes all data and inserts the demo data |
| `npm run seed:check` | Checks the demo data against the models without writing anything |

### 3. Front-end (repo root, in a second terminal)
```bash
npm install
npm run dev
```
Then open http://localhost:5173 in your browser.

To test on a phone on the same Wi-Fi, run `npm run dev -- --host` and open the **Network** address shown in the terminal.

### Build for production
```bash
npm run build
npm run preview
```

### Environment variables (`server/.env`)

| Variable | Example | Purpose |
|----------|---------|---------|
| `MONGO_URI` | `mongodb+srv://<user>:<password>@<cluster-host>/anamil?retryWrites=true&w=majority` | MongoDB Atlas connection string (database `anamil`) |
| `JWT_SECRET` | a long random string | Signs login tokens. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `PORT` | `4000` | API port (Render sets its own) |
| `CLIENT_URL` | `http://localhost:5173` | Front-end address allowed by CORS |
| `AI_API_KEY` | _(empty for now)_ | Key for the AI features |

`.env` is listed in `.gitignore` and must never be committed or pasted into AI tools.

### Demo logins

All demo accounts use the password **`Anamil-demo-2026`** (created by `npm run seed`).

| Role | Email | Notes |
|------|-------|-------|
| Admin | `admin@anamil.test` | Verifications and reports |
| Learner | `sara@anamil.test` | Has bookings and orders |
| Learner | `fatima@anamil.test` | Has a booking and an order |
| Craftsperson | `noura@anamil.test` | Pottery: lessons, products, orders |
| Craftsperson | `lina@anamil.test` | Weaving |
| Craftsperson | `huda@anamil.test` | Verification still pending |

## Usage

| Page | URL |
|------|-----|
| Home | `/` |
| AI hobby finder | `/find-my-hobby` |
| Browse teachers | `/browse` (e.g. `/browse?craft=pottery`) |
| Teacher profile | `/craftspeople/<id>` (open one from Browse) |
| How it works | `/how-it-works` |
| About us | `/about` |
| Sign up / Log in | `/signup`, `/login` |
| Lesson details & booking | `/lessons/1` |
| Lesson payment | `/lessons/1/payment` |
| Starter checklist | `/lessons/1/checklist` |
| My bookings | `/my-bookings` (details: `/my-bookings/4821`) |
| Cart, checkout, confirmation | `/cart`, `/checkout/payment`, `/order-confirmation` |
| Craftsperson dashboard | `/dashboard/profile`, `/dashboard/lessons`, `/dashboard/bookings`, `/dashboard/products`, `/dashboard/orders` |
| Admin panel | `/admin/verification`, `/admin/reports`, `/admin/crafts` |

**Try these:**
- On a lesson page, pick a December date and time, then continue to payment to finish a booking.
- On Home, type *"something calm and quiet for my weekends"* in the search and press **Find**.
- In the AI finder, include the word **error** in your description to see the error state.
- On a teacher profile, click **Book** to see the login-required modal.
- In Browse, pick filters with no match (e.g. Photography + Riyadh) to see the empty state.
- **Payment failed:** use any card number ending in `0000`.
- **Slot taken:** in the browser console run `sessionStorage.setItem("simulateSlotTaken", "true")`, then book.
- **Can't cancel:** in My bookings, click Cancel on Sara Mansour's photography lesson.
- **Booking requests:** in `/dashboard/bookings`, accept or decline Noura's pending request. Cancel a lesson in My bookings and it shows as Cancelled in the craftsperson's booking requests too.

Bookings are saved in the browser (localStorage), so they stay after a reload. To reset the sample data, run `localStorage.clear()` in the browser console and refresh.

## API documentation

Base URL: `http://localhost:4000/api` (live: `https://anamil-api.onrender.com/api`)

**Response format**
- Success: the data, e.g. `{ "success": true, "data": { ... } }`
- Error: `{ "success": false, "message": "...", "details": [ { "field": "...", "message": "..." } ] }`

**Status codes used**

| Code | Meaning |
|------|---------|
| 200 / 201 | OK / created |
| 400 | Invalid data (validation failed, bad id, bad JSON) |
| 401 | Not logged in |
| 403 | Logged in but not allowed (wrong role or not the owner) |
| 404 | Not found |
| 409 | Conflict (e.g. email already registered) |
| 500 | Server error |

**Authentication**
_Walaa: explain login and the `Authorization: Bearer <token>` header here._
Until real login is merged, protected routes accept two test headers in development only: `x-user-id` (a user id from the seed data) and `x-user-role` (`learner`, `craftsperson` or `admin`).

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | API and database status |

### Discovery, AI and admin (Maryam)

#### Crafts

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/crafts` | Public | List active crafts |
| GET | `/api/crafts/:slug` | Public | One craft, e.g. `/api/crafts/pottery` |
| POST | `/api/crafts` | Admin | Add a craft (slug is made from the name) |
| PATCH | `/api/crafts/:id` | Admin | Rename, change description, or hide/show (`isActive`) |
| DELETE | `/api/crafts/:id` | Admin | Delete a craft that no craftsperson or lesson uses |

**Example:** `POST /api/crafts`
```json
{ "name": "Candle Making", "description": "Hand-poured soy candles" }
```
Response `201 Created`:
```json
{ "success": true, "data": { "id": "6750...", "slug": "candle-making", "name": "Candle Making", "description": "Hand-poured soy candles", "image": "", "isActive": true } }
```

| Situation | Status | Message |
|-----------|--------|---------|
| Name missing or shorter than 2 characters | 400 | `Validation failed` (details: `name`) |
| Not logged in / not an admin | 401 / 403 | `Not logged in` / `You do not have permission to do this` |
| Craft with the same name already exists | 409 | `"Pottery" is already in the crafts list` |
| Deleting a craft that is still used | 409 | `"Pottery" is used by 1 craftsperson(s) and 3 lesson(s). Hide it instead (isActive: false).` |
| Unknown slug or id | 404 | `Craft not found` |

#### Craftspeople

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/craftspeople` | Public | Approved craftspeople. Optional filters: `craft` (slug), `city`, `maxPrice`, `limit` (1 to 50) |
| GET | `/api/craftspeople/:id` | Public | Public profile with lessons, products and reviews |

Only approved, active craftspeople are returned; a craftsperson whose verification is pending gets `404`.

**Example:** `GET /api/craftspeople?craft=pottery&maxPrice=200`
```json
{
  "success": true,
  "data": [
    { "id": "6750...", "name": "Noura Alqahtani", "craft": "pottery", "craftName": "Pottery", "city": "Riyadh",
      "rating": 4.8, "reviews": 32, "priceFrom": 150, "img": "/images/pottery.png", "bg": "#F6DCCB", "verified": true }
  ]
}
```

**Example:** `GET /api/craftspeople/:id` returns the same fields plus `bio`, `experience`, `style`, `teaching`, `photos`, `lessons` (`id, title, level, duration, price, image`), `products` (`id, name, description, price, stock, image`) and `reviewList` (`id, rating, comment, learnerName, lessonTitle, createdAt`).

| Situation | Status | Message |
|-----------|--------|---------|
| `maxPrice` not a number, `limit` out of range, bad `craft` slug | 400 | `Validation failed` |
| Id is not a valid id | 400 | `Invalid craftsperson id` |
| Not found or not approved | 404 | `Craftsperson not found` |

_Still to come: AI match and profile drafting, reports, admin verifications and reports, admin dashboard._

### Auth and lessons (Walaa)
_To be completed: register, login, password reset, me, lessons CRUD and stats, booking requests, craftsperson dashboard. Each endpoint with an example request and response._

### Bookings and shop (Hawra)
_To be completed: lesson details and checklist, bookings, payment simulation, reviews, products, cart, orders, learner dashboard. Each endpoint with an example request and response._

### Postman
_To be added: link or export of the Postman collection._

## Deployment (Phase 6)

| Part | Where | Address |
|------|-------|---------|
| Front-end (React) | Render Static Site `anamil` | https://anamil.onrender.com |
| Back-end (Express) | Render Web Service `anamil-api` (Frankfurt) | https://anamil-api.onrender.com |
| Database | MongoDB Atlas, free cluster (AWS Frankfurt), database `anamil` | private |

Both services deploy automatically when a pull request is merged into `main`.

**Back-end (`anamil-api`) settings:** root directory `server`, build `npm install`, start `npm start`, health check path `/api/health`.
Environment variables (set in the Render dashboard, never in the code): `MONGO_URI`, `JWT_SECRET` (different from the development one), `NODE_ENV=production`, `CLIENT_URL=https://anamil.onrender.com`.

**Front-end (`anamil`) settings:** build `npm install && npm run build`, publish directory `dist` (minified by Vite).
Environment variable: `VITE_API_URL=https://anamil-api.onrender.com`.
Rewrite rule `/*` → `/index.html` so React Router pages work when refreshed or opened directly.

**Security**
- HTTPS on both addresses (provided by Render)
- CORS only allows the live front-end address (`CLIENT_URL`)
- Passwords hashed with bcrypt; secrets only in environment variables (`.env` is git-ignored)
- The database user can only read and write data, not change cluster settings
- The development auth stub is switched off in production

**Testing:** _live testing notes and Lighthouse results to be added._

### Known issues
- Render's free plan puts the API to sleep after about 15 minutes without visitors; the first request after that can take 30 to 60 seconds.
- MongoDB Atlas network access is open to all IPs (`0.0.0.0/0`) because Render's free plan has no fixed IP; access still requires the database user's password.
- Development and production use the same database, so running `npm run seed` resets the live data too.
- _More to be added after live testing._

## Project structure

```
src/
├── components/   Reusable UI (Navbar, Footer, Sidebar, Button, Card, Modal, ...)
├── context/      BookingContext: shared bookings saved in localStorage
├── data/         Sample data (craftspeople, lessons, bookings, orders, products, users)
├── pages/
│   ├── discovery/     Home, Browse, AI finder, teacher profile, About, How it works, 404
│   ├── admin/         Verification, reports, crafts list
│   ├── learner/       Lesson booking, payment, checklist, bookings, cart, orders
│   ├── accounts/      Sign up, log in, password reset
│   └── craftsperson/  Profile setup, lessons, booking requests, products, orders
├── App.jsx       Route table
├── index.css     Tailwind import and theme colors (clay, ink, cream, blush, gold, muted)
└── main.jsx      App entry point (BrowserRouter + BookingProvider)
public/images/    Logo, hero images and hobby photos
server/           Back-end (see below)
AI_USAGE.md       AI usage declarations for all phases
```

```
server/
├── src/
│   ├── config/db.js      MongoDB connection
│   ├── models/           Mongoose models (User, Craft, Lesson, Product, Booking, Order, Review, Report)
│   ├── middleware/       errorHandler, auth (protect, requireRole), validate
│   ├── routes/           One router per area (owner written at the top of each file)
│   │   └── dashboard/    Statistics for craftsperson, learner and admin dashboards
│   ├── seed/             Demo data, one file per area
│   ├── utils/            createError helper
│   ├── app.js            Express app: middleware, routers, error handler
│   └── server.js         Entry point: loads .env, connects to MongoDB, starts the API
├── .env.example          Environment variable names (copy to .env)
└── package.json
```

## Team

| Member | Role | Area |
|--------|------|------|
| Maryam Albasri | Team lead, discovery and admin | Home, AI finder, Browse, teacher profile, How it works, About, admin pages, 404. **Back-end:** server skeleton, models, seed data, crafts, craftspeople, AI, reports, admin API, deployment |
| Walaa Almarzooq | Accounts and craftsperson | Sign up, log in, password reset, craftsperson dashboard pages, shared booking context, shared Button/Input/Tag. **Back-end:** auth and JWT, lessons, booking requests, craftsperson dashboard API, security |
| Hawra Alyousif | Learner flow | Lesson details and booking, payment, starter checklist, my bookings, cart, checkout and order pages. **Back-end:** lesson details, bookings, payments, reviews, products, cart, orders, learner dashboard API, live testing |


**Note on commit authors:** the commits authored as `Hawrza` (`s202363970@kfupm.edu.sa`) were made by Hawra Alyousif (GitHub: `Hawraza`). Her Git email was mistyped at the start, so GitHub did not link them to her account; commits from this point on are linked.

## Design

Figma prototype: https://www.figma.com/proto/iJKx4NI93wQk96RQJylJ7n/Anamil?node-id=139-384

## Image credits

Images generated with AI: hobby photos (Figma AI), hero slideshow images p1–p6 (Figma AI and ChatGPT), and the Anamil logo (ChatGPT). See AI_USAGE.md.
