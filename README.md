# Anamil (أنامل): Crafts Connect People

Anamil is a web platform that connects people who want to learn a craft or creative hobby with the teachers who practise it. Teachers get a professional profile, a shop and an organized lesson booking system. Beginners get an AI assistant that turns a plain description of their interests into matching hobbies, connects them with local teachers, and gives them a starter list of what to buy before their first lesson.

This repository contains the **React front-end** (Phase 4) and the **Node.js + Express + MongoDB back-end** in `server/` (Phases 5 and 6).

> **Live site:** https://anamil.onrender.com
> **Live API:** https://anamil-api.onrender.com (health check: `/api/health`)

## Features

- **Home**: hero slideshow, AI search, hobby categories and featured teachers
- **AI hobby finder**: describe what you enjoy and get up to 3 matching hobbies, chosen by Google Gemini from Anamil's crafts list
- **Browse**: filter teachers by craft, city and price, with a no-results state
- **Teacher profile**: lessons, shop and reviews tabs, and a "log in to book" modal
- **Accounts**: sign up, log in and password reset forms with validation
- **Craftsperson dashboard**: profile setup, lessons, booking requests, products and orders
- **Learner flow**: lesson booking, starter checklist, my bookings, cart and checkout
- **Shared bookings**: learners and craftspeople see the same booking data, so a cancellation or an accepted request shows on both sides
- **Admin panel**: overview statistics, verification requests, reported content and the crafts list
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
| `AI_API_KEY` | from [Google AI Studio](https://aistudio.google.com) | Gemini API key for the AI features (without it, AI endpoints answer 503) |
| `AI_MODEL` | `gemini-3.5-flash-lite` _(optional)_ | Gemini model to try first; leave empty for the default (backups are tried automatically) |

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
| Admin panel | `/admin` (overview), `/admin/verification`, `/admin/reports`, `/admin/crafts` |

**Try these:**
- On a lesson page, pick a December date and time, then continue to payment to finish a booking.
- On Home, type *"something calm and quiet for my weekends"* in the search and press **Find**.
- **AI finder error state:** stop the API server (or remove `AI_API_KEY`) and search; the page shows a friendly error.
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

#### AI hobby finder

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/ai/match` | Public | Up to 3 crafts that fit a plain-language description, chosen by Google Gemini |

How it works: the server sends the description and Anamil's list of active crafts that at least one approved teacher teaches (so every suggestion leads to real teachers) to Gemini and asks for JSON in a fixed shape, where the craft can only be one of our slugs. The answer is then checked again on the server (unknown crafts and duplicates removed, at most 3), and each match gets the number of approved teachers for that craft. The API key stays on the server and is never sent to the browser. Free Gemini models are sometimes overloaded, so if a model is busy, times out or gives an unusable answer, the server tries the next one: `AI_MODEL` (default `gemini-3.5-flash-lite`, which usually answers in 1 to 2 seconds), then `gemini-flash-lite-latest`, then `gemini-flash-latest`. To check the key and the models, run `node scripts/check-ai.js` in `server/`.

**Example:** `POST /api/ai/match`
```json
{ "description": "something calm I can do with my hands on weekends" }
```
Response `200 OK`:
```json
{
  "success": true,
  "data": {
    "matches": [
      { "slug": "pottery", "name": "Pottery", "image": "/images/pottery.png",
        "reason": "Shaping clay is slow and calming, perfect for relaxed weekends.", "teacherCount": 1 },
      { "slug": "calligraphy", "name": "Calligraphy", "image": "/images/calligraphy.png",
        "reason": "Quiet, focused and only needs pens, ink and paper.", "teacherCount": 1 }
    ]
  }
}
```

| Situation | Status | Message |
|-----------|--------|---------|
| Description missing, or not 10 to 500 characters | 400 | `Validation failed` |
| Gemini rejects the request, or no model gives a usable answer | 502 | `The AI assistant is not available right now. Please try again.` |
| Every model takes more than 12 seconds | 502 | `The AI assistant took too long to answer. Please try again.` |
| Every model is overloaded or over the free quota (503 / 429) | 503 | `The AI assistant is busy right now. Please try again in a minute.` |
| `AI_API_KEY` not set | 503 | `The AI assistant is not set up yet. Please try again later.` |

#### AI bio drafting

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/ai/profile-draft` | Craftsperson | Drafts a short first-person bio from the craftsperson's notes (used by **✦ Draft my bio with AI** on Profile Setup) |

The prompt tells Gemini to use only the facts given (no invented awards or numbers) and to answer in the language of the notes. The craftsperson can edit the draft before saving.

**Example:** `POST /api/ai/profile-draft`
```json
{ "craft": "Pottery", "city": "Riyadh", "experience": "8 years at my own studio",
  "style": "earthy glazes and simple shapes", "teaching": "beginner wheel classes" }
```
Response `200 OK`:
```json
{ "success": true, "data": { "bio": "I'm a potter based in Riyadh with eight years of experience in my own studio..." } }
```

| Situation | Status | Message |
|-----------|--------|---------|
| A note missing or not 2 to 300 characters | 400 | `Validation failed` |
| Not logged in / not a craftsperson | 401 / 403 | `Not logged in` / `You do not have permission to do this` |
| Gemini answers with an empty bio | 502 | `The AI assistant could not draft a bio. Please try again.` |
| Gemini busy, slow or not set up | 503 / 502 | same messages as the hobby finder |

#### Reports

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/reports` | Logged in | Report a profile, lesson, product or review (the **Report** links on a teacher's profile) |

**Example:** `POST /api/reports`
```json
{ "targetType": "Product", "targetId": "6750...", "reason": "Price looks misleading" }
```
Response `201 Created` with the saved report (`status: "open"`). The server finds the owner of the reported item (`targetUser`) itself.

| Situation | Status | Message |
|-----------|--------|---------|
| Wrong `targetType`, bad id, reason not 5 to 500 characters | 400 | `Validation failed` |
| Reporting your own content | 400 | `You cannot report your own content` |
| Not logged in | 401 | `Not logged in` |
| Item does not exist | 404 | `Product not found` (or Lesson, Review, Profile) |
| Same user already has an open report on it | 409 | `You already reported this. An admin will review it soon.` |

#### Admin

All admin endpoints need an admin login (`401` if not logged in, `403` for other roles).

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/verifications` | Craftspeople waiting for approval |
| PATCH | `/api/admin/verifications/:userId` | `{ "status": "approved" }` or `{ "status": "rejected", "reason": "..." }` |
| GET | `/api/admin/reports?status=open` | Reports with the reported item, its owner and the reporter (`open`, `resolved` or `dismissed`) |
| PATCH | `/api/admin/reports/:id` | `{ "status": "dismissed" }` or `{ "status": "resolved", "suspendUser": true, "adminNote": "..." }` |
| PATCH | `/api/admin/users/:id/status` | `{ "status": "suspended" }` or `{ "status": "active" }` |
| GET | `/api/admin/crafts` | All crafts, including hidden ones, with how many teachers and lessons use each |

Approved craftspeople appear on Browse and in the AI finder; suspended users disappear from both.

**Example:** `PATCH /api/admin/reports/:id`
```json
{ "status": "resolved", "suspendUser": true, "adminNote": "Repeated misleading prices" }
```
Response `200 OK`:
```json
{ "success": true, "data": { "id": "6751...", "status": "resolved", "userSuspended": true } }
```

| Situation | Status | Message |
|-----------|--------|---------|
| Rejecting without a reason (5 to 500 characters) | 400 | `A reason is required when rejecting` |
| Suspending while dismissing a report | 400 | `A report must be resolved to suspend the user` |
| Changing your own account status | 400 | `You cannot change your own account status` |
| Suspending an admin | 403 | `Admin accounts cannot be suspended` |
| Profile not waiting for verification | 409 | `This profile is not waiting for verification (status: approved)` |
| Report already handled | 409 | `This report is already dismissed` |

#### Admin dashboard

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/dashboard/admin` | Admin | Numbers for the admin **Overview** page (`/admin`) |

All numbers are counted from the existing collections; nothing extra is stored.

**Example response** `200 OK`:
```json
{
  "success": true,
  "data": {
    "users": { "learners": 2, "craftspeople": 6, "admins": 1, "suspended": 0 },
    "pendingVerifications": 1,
    "openReports": 3,
    "crafts": { "active": 13, "hidden": 0 },
    "thisMonth": { "month": "2026-12", "bookings": 4, "orders": 3, "sales": 1155 },
    "latestReports": [ { "id": "6751...", "targetType": "Product", "userName": "Khalid Alghamdi", "reason": "Price looks misleading" } ]
  }
}
```
`sales` is paid lessons plus paid orders this month, in SAR (cancelled and declined ones are not counted).

| Situation | Status | Message |
|-----------|--------|---------|
| Not logged in / not an admin | 401 / 403 | `Not logged in` / `You do not have permission to do this` |


### Authentication API (Walaa)

The authentication endpoints handle user registration, login,
JWT authentication, current-user information, and password reset.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | /api/auth/register | Public | Create a learner or craftsperson account |
| POST | /api/auth/login | Public | Verify credentials and return a JWT |
| GET | /api/auth/me | Authenticated | Retrieve the current user's profile |
| POST | /api/auth/forgot-password | Public | Request a password reset email |
| POST | /api/auth/reset-password | Public, reset token required | Set a new password |

#### Registration example

POST /api/auth/register

Request:
```json
{
  "name": "Example User",
  "email": "example@example.com",
  "password": "Example12345",
  "phone": "0500000000",
  "city": "Dammam",
  "role": "learner"
}
```

Success: 201 Created, returning the user profile without
the password.

#### Login example

POST /api/auth/login

Request:
```json
{
  "email": "example@example.com",
  "password": "Example12345"
}
```

Success response:
```json
{
  "success": true,
  "data": {
    "token": "<JWT_TOKEN>",
    "user": {
      "id": "<USER_ID>",
      "name": "Example User",
      "email": "example@example.com",
      "role": "learner",
      "status": "active"
    }
  }
}
```

#### Protected requests

Send the JWT using the Authorization header:

Authorization: Bearer <JWT_TOKEN>

JWT authentication is required for protected endpoints.
Development-only test headers are disabled in production.

#### Password reset

POST /api/auth/forgot-password

Request:
```json
{
  "email": "example@example.com"
}
```

A generic response is returned regardless of whether the
account exists. If registered, a reset email is attempted
using the configured SMTP service.

POST /api/auth/reset-password

Request:
```json
{
  "token": "<RESET_TOKEN>",
  "newPassword": "NewExample12345"
}
```

Reset tokens expire and must not be shared or logged.
Password reset email delivery requires SMTP configuration.

#### Security

- Passwords are hashed using bcrypt.
- JWTs are verified on protected routes.
- Access is restricted by user role and resource ownership.
- Inactive or suspended users cannot authenticate.
- Secrets are stored in environment variables, not Git.
- ChatGPT assisted with implementation and documentation.


### Lessons Management API (Walaa)

These endpoints allow authenticated craftspeople to manage
their own lessons. Ownership checks prevent one craftsperson
from modifying another craftsperson's lessons.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | /api/lessons/mine | Craftsperson | List the current craftsperson's lessons |
| POST | /api/lessons | Craftsperson | Create a new lesson |
| PATCH | /api/lessons/:id | Lesson owner | Update permitted lesson fields |
| DELETE | /api/lessons/:id | Lesson owner | Soft-delete a lesson (isActive = false) |
| GET | /api/lessons/:id/stats | Lesson owner | View booking counts and earnings |

#### Create lesson example

POST /api/lessons

Authorization: Bearer <JWT_TOKEN>

Request:
{
"craft": "<CRAFT_OBJECT_ID>",
"title": "Beginner Pottery Workshop",
"description": "Learn basic pottery techniques.",
"level": "Beginner",
"duration": "2 hours",
"price": 150,
"maxLearners": 6,
"location": "Dammam",
"slots": [
{
"date": "2026-12-19",
"time": "4:00 - 6:00 PM",
"seatsLeft": 6
}
]
}

#### Update lesson example

PATCH /api/lessons/<LESSON_ID>

Request:
{
"title": "Introduction to Pottery",
"price": 175
}

Only permitted fields can be updated.
The craftsperson must own the lesson.

#### Delete lesson

DELETE /api/lessons/<LESSON_ID>

Deletion is implemented as a soft delete to preserve
booking history.

#### Lesson statistics

GET /api/lessons/<LESSON_ID>/stats

Statistics include active bookings, completed bookings,
and earnings from completed, paid bookings.

### Booking Requests API (Walaa)

Craftspeople can view incoming bookings and manage their
status through protected endpoints.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | /api/booking-requests | Craftsperson | View incoming bookings |
| GET | /api/booking-requests?status=Pending | Craftsperson | Filter bookings by status |
| PATCH | /api/booking-requests/:id/accept | Booking owner | Pending → Confirmed |
| PATCH | /api/booking-requests/:id/decline | Booking owner | Pending → Declined |
| PATCH | /api/booking-requests/:id/complete | Booking owner | Confirmed → Completed |

#### Accept booking

PATCH /api/booking-requests/<BOOKING_ID>/accept

Authorization: Bearer <JWT_TOKEN>

Accepts a pending booking belonging to the current craftsperson.

#### Decline booking

PATCH /api/booking-requests/<BOOKING_ID>/decline

Request:
{
"reason": "The workshop is unavailable on this date."
}

The reason is optional and limited to 500 characters.

#### Complete booking

PATCH /api/booking-requests/<BOOKING_ID>/complete

Marks a confirmed booking as completed.

#### Access control and validation

- JWT authentication is required.
- Only craftspeople can access management endpoints.
- Craftsperson ownership is checked in database queries.
- Invalid MongoDB IDs return HTTP 400.
- Missing bookings or lessons return HTTP 404.
- Status transitions are validated before updates.
- ChatGPT assisted with implementation and documentation.

Note: Endpoint functionality and response consistency must
be verified through integration tests before final submission.



### Bookings and shop (Hawra)
All routes below except the public ones need a logged-in user (see Authentication). Payments are simulated: no real money moves.

**Payment simulation.** Bookings and checkout take `paymentMethod` (`"Card"` or `"Apple Pay"`). For `"Card"`, send `card: { name, number, expiry, cvv }`. The card needs 16 digits, an `MM/YY` expiry in the future and a 3 or 4 digit CVV. A card number ending in `0000` is declined with **402 Payment declined**, so the failure screen can be tested.

#### Lessons (public)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/lessons` | Active lessons. Optional `?craft=pottery` (slug or id) |
| GET | `/api/lessons/:id` | One lesson with its slots and "what to buy" checklist |

#### Bookings (learner)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/bookings` | Book a slot and pay. 409 if the slot is full or already booked |
| GET | `/api/bookings/mine` | My bookings. Optional `?status=Confirmed` |
| GET | `/api/bookings/:id` | One booking (the learner, the craftsperson or an admin) |
| PATCH | `/api/bookings/:id/cancel` | Cancel more than 24 hours before the lesson. The seat is given back and the payment is marked refunded |
| POST | `/api/bookings/:id/pay` | Pay a booking that is still unpaid |

Example: `POST /api/bookings`
```json
{
  "lessonId": "6b12a65...",
  "date": "2026-12-19",
  "time": "10:00 AM - 12:00 PM",
  "note": "First time on the wheel",
  "paymentMethod": "Card",
  "card": { "name": "Sara Ahmed", "number": "4111 1111 1111 1111", "expiry": "12/28", "cvv": "123" }
}
```
Response `201`:
```json
{ "success": true, "data": { "id": "...", "status": "Pending", "paymentStatus": "paid", "price": 150, "slot": { "date": "2026-12-19", "time": "10:00 AM - 12:00 PM" } } }
```
Errors: `400` bad date or past slot, `402` payment declined, `404` lesson or slot not found, `409` slot full or already booked.

#### Reviews
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/reviews` | Learner reviews a Completed booking: `{ bookingId, rating (1-5), comment }`. One review per booking (409) |
| GET | `/api/reviews/lesson/:lessonId` | Public: reviews for a lesson |
| GET | `/api/reviews/craftsperson/:id` | Public: reviews for a craftsperson |

The lesson's `rating` and `reviewCount` are updated after each review.

#### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products` | Public: active products. Optional `?craftsperson=<id>` |
| GET | `/api/products/mine` | Craftsperson: her products, including inactive ones |
| GET | `/api/products/:id` | Public: one product |
| POST | `/api/products` | Craftsperson: `{ name, description, price, stock, craft, images }` |
| PATCH | `/api/products/:id` | Owner only: update the fields sent |
| DELETE | `/api/products/:id` | Owner only |

Example error (`POST /api/products` without a name), `400`:
```json
{ "success": false, "message": "Validation failed", "details": [ { "field": "name", "message": "Product name is required" } ] }
```

#### Cart (learner, saved on the user)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/cart` | My cart with product details and `subtotal` |
| POST | `/api/cart/items` | Add `{ productId, quantity }`. Adds to the quantity if already in the cart |
| PATCH | `/api/cart/items/:productId` | Set `{ quantity }` |
| DELETE | `/api/cart/items/:productId` | Remove one product |
| DELETE | `/api/cart` | Empty the cart |

Errors: `400` quantity is not a whole number of 1 or more, `404` product not found or not in the cart, `409` more than the stock.

#### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/orders/checkout` | Learner: turns the cart into one order per craftsperson, takes the payment, lowers the stock and empties the cart |
| GET | `/api/orders/mine` | Learner: my orders |
| GET | `/api/orders/incoming` | Craftsperson: orders for her products. Optional `?status=new` |
| GET | `/api/orders/:id` | The learner, the craftsperson or an admin |
| POST | `/api/orders/:id/pay` | Learner: pay an unpaid order |
| PATCH | `/api/orders/:id/status` | Craftsperson: `new → preparing → shipped` (delivery) or `ready` (pickup) `→ delivered` |

Example: `POST /api/orders/checkout`
```json
{
  "method": "delivery",
  "address": { "city": "Dammam", "district": "Al Faisaliyah", "street": "King Saud St", "building": "2207" },
  "paymentMethod": "Card",
  "card": { "name": "Sara Ahmed", "number": "4111 1111 1111 1111", "expiry": "12/28", "cvv": "123" }
}
```
Response `201`: `{ "success": true, "count": 1, "data": [ { "subtotal": 150, "shipping": 25, "total": 175, "status": "new", "paymentStatus": "paid" } ] }`

Delivery costs 25 SAR per order, pickup is free. Errors: `400` empty cart, missing address or wrong status step, `402` payment declined, `409` not enough stock or order already paid.

#### Learner dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard/learner` | Upcoming bookings, completed count, orders in progress, total spent and reviews to write |

### Postman

Collections are in `server/postman/`. Import them in Postman (**Import → File**) and run them with the **Collection Runner**, in order.

| Collection | Owner | Requests | Covers |
|------------|-------|----------|--------|
| `Anamil-Maryam.postman_collection.json` | Maryam | 50 (150 checks) | Health, crafts, craftspeople, AI, reports, admin, admin dashboard, including error cases (400, 401, 403, 404, 409) |

**Before running Maryam's collection**
1. In `server/`, run `npm run seed` (fresh demo data, so Huda is pending again) and `npm run dev`.
2. In the collection's **Variables** tab, set `adminId` and `learnerId` to the `_id` of `admin@anamil.test` and `sara@anamil.test` (MongoDB Atlas → `anamil` → `users`).
3. Keep `baseUrl` as `http://localhost:4000`. The `x-user-id` / `x-user-role` login stub only works in development, so protected requests fail on the live API until real login is merged.

The AI requests accept `503` as well as `200`, because Google's free Gemini models are sometimes busy.
Bookings and shop collection: [`server/postman/Anamil-Bookings-Shop.postman_collection.json`](server/postman/Anamil-Bookings-Shop.postman_collection.json). Import it in Postman, create an environment with `baseUrl` (`http://localhost:4000/api`), `learnerId`, `craftspersonId` and `productId` from the seed data, then run the requests. Each folder has the success case and the error cases (400, 401, 403, 404, 409, 402).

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

**Testing**

Lighthouse on the live home page (https://anamil.onrender.com, Chrome, Incognito):

| Run | Performance | Accessibility | Best Practices | SEO | Largest Contentful Paint |
|-----|-------------|---------------|----------------|-----|--------------------------|
| Mobile, before image compression | 77 | 93 | 100 | 91 | 5.7 s |
| Desktop, before image compression | 89 | 93 | 100 | 91 | |
| Mobile, after image compression | _to be added after deploy_ | | | | |

Lighthouse's main suggestion was "Improve image delivery": the images in `public/images` were about 8 MB in total (the hero images about 800 KB each). They were compressed in place (same names, smaller files) to about 2.1 MB, so no code had to change.

Learner flow tested on localhost against the API as a seeded learner: open a lesson, pick a slot, pay (and a declined card ending in `0000`), see the checklist, add to cart, change the quantity, check out with delivery, and open the order details.

### Known issues
- Render's free plan puts the API to sleep after about 15 minutes without visitors; the first request after that can take 30 to 60 seconds.
- MongoDB Atlas network access is open to all IPs (`0.0.0.0/0`) because Render's free plan has no fixed IP; access still requires the database user's password.
- Development and production use the same database, so running `npm run seed` resets the live data too.
- **Learner login on the live site:** cart, bookings and orders need a logged-in learner. Until the real JWT login is merged, these pages show "Please log in" on the live site (the test headers only work in development). Fix: merge the auth branch and send the token from the API client.
- **My bookings, booking details, cancel and review pages** still read from the shared `BookingContext`. Fix: load them from `GET /api/bookings/mine` and use `PATCH /api/bookings/:id/cancel` and `POST /api/reviews`, which are ready and tested.
- **Reviews:** the "create review" success case could only be tested on the seeded completed booking, because a booking becomes `Completed` through the craftsperson's booking-requests route. Fix: test again once that route is merged.
- **Delivery fee:** checkout makes one order per craftsperson, so a cart from two craftspeople pays 25 SAR delivery twice. The cart page shows this, but it may surprise users. Fix: one delivery fee per checkout, split across the orders.
- **Images:** compressed as PNG to keep the same file names. Converting them to WebP would cut them from about 2.1 MB to about 340 KB. Fix: convert to `.webp` and update the image paths in the components.
- **Order number** shows the full database id. Fix: add a short order code to the Order model.
- **Payments are simulated.** No real card is charged; a card number ending in `0000` is declined on purpose for testing.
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
