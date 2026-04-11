# 🏋️ GymPro — Multi-Tenant Gym Management SaaS

A full-stack SaaS platform for gym management with **multi-tenancy**, **role-based access control (RBAC)**, **automated email & push notifications**, and a **live demo protection system**.

> **Live Demo:** [gym-management-system-gules-eight.vercel.app](https://gym-management-system-gules-eight.vercel.app)

### Demo Credentials

**Gym ID (Slug):** `iron-fitness-gym` · **Password for all:** `Password@123`

| Role | Email | Login Route |
|---|---|---|
| Super Admin | `superadmin@gymmanager.com` | `/platform/login` |
| Admin | `admin@ironfitness.com` | `/login` |
| Trainer 1–5 | `trainer1@ironfitness.com` ... `trainer5@ironfitness.com` | `/login` |
| Member 1–50 | `member1@ironfitness.com` ... `member50@ironfitness.com` | `/login` |

---

## Tech Stack

**Backend:** Node.js · Express 4 · MongoDB Atlas · Mongoose 8 · JWT · bcryptjs · Nodemailer · OneSignal · node-cron · Helmet · express-rate-limit

**Frontend:** React 19 · Vite 7 · Tailwind CSS 4 · React Router 7 · Axios · Recharts · Lucide React

**Deployment:** Vercel (frontend) · AWS / Render (backend) · MongoDB Atlas (database)

---

## Features by Role

### Super Admin (Platform-Level)
- Separate login & auth system (isolated `SuperAdmin` model)
- View, activate, and deactivate all gym organizations

### Admin (Gym Owner)
- **Dashboard** — Live KPIs: members, trainers, attendance, revenue projections, activity feed
- **Member Management** — CRUD, membership types (monthly/quarterly/yearly), trainer assignment, biometrics
- **Trainer Management** — CRUD, specializations, capacity tracking, certifications
- **Attendance** — Code-based check-in/out, today's live view, historical records
- **Kiosk Mode** — Full-screen reception interface for rapid 4-digit code check-ins
- **Workout Plans** — Create/assign multi-day workout plans
- **Diet Plans** — Create/assign meal-by-meal nutrition plans (veg/non-veg)
- **Progress Tracking** — Log weight + 6-point body measurements, view trends
- **Announcements** — Org-wide broadcasts with priority levels (auto email + push)
- **Organization Settings** — Edit gym info, address, business hours

### Trainer
- View assigned members and capacity utilization
- Create workout & diet plans for assigned members
- Log member progress and view measurement trends
- View attendance records

### Member
- Personalized dashboard — workout plan, diet plan, progress charts, attendance
- Self-log weight and body measurements
- View assigned plans (read-only)
- View gym announcements

---

## Architecture

```
Frontend (React + Vite)
  │
  │  Axios w/ interceptor-based silent token refresh
  │
  ▼
Backend (Express + Node.js)
  │
  │  Middleware: Helmet → CORS → Rate Limiter → authenticate → seedProtection → authorize
  │
  │  12 Route Modules → 12 Controllers → 12 Mongoose Models
  │
  │  Services: Email (Nodemailer) · Push (OneSignal) · Demo Cleanup (node-cron)
  │
  ▼
MongoDB Atlas (12 collections, tenant-isolated by orgId)
```

---

## Authentication & Security

- **JWT dual-token strategy** — short-lived access token (15 min, stored in localStorage) + long-lived refresh token (7 days, HTTP-only Secure cookie)
- **Automatic silent refresh** — Axios interceptor catches 401, refreshes the token, and retries the original request
- **Tenant isolation** — `orgId` is embedded in every JWT and validated against request body/params on every request
- **Tiered rate limiting** — Login: 20/15min · API: 500/15min · Read: 1000/15min (production)
- **Password security** — bcrypt (12 rounds), `select: false` on password fields
- **HTTP security** — Helmet headers, CORS whitelist, 10KB request size limit
- **Soft deletes** — `isActive` flag instead of hard deletes; cascade delete on org deletion

---

## Multi-Tenancy Model

Each gym is an **Organization** (tenant). Every document in the database carries an `orgId` field. Tenant isolation is enforced at three levels:

1. **JWT** — `orgId` is baked into the access token payload
2. **Middleware** — The `authenticate` middleware rejects any request where `body.orgId` or `params.orgId` doesn't match the token's `orgId`
3. **Database** — All queries are scoped by `orgId`. Compound unique indexes (e.g., `{ orgId, email }`) allow the same email across different gyms.

Users log in with a human-readable **slug** (e.g., `iron-fitness-gym`) instead of an opaque ID.

---

## Demo Protection System

The live demo uses a **two-layer protection system** so visitors can explore freely without corrupting seed data:

| Layer | Middleware | Behavior |
|---|---|---|
| **Seed Protection** | `seedProtection(Model)` | Checks if the target record has `isSeeded: true`. Blocks edits/deletes on seeded records but allows visitors to create, edit, and delete their own records. |
| **Demo Protection** | `demoProtection` | Checks if the user has `isDemo: true`. Blocks all destructive operations for demo accounts on protected routes. |
| **Auto Cleanup** | `demoCleanup` (cron) | Runs every hour. Deletes visitor-created records older than 24h. Handles edge cases: decrements trainer capacity, clears orphaned assignments, cascades to child records. |

---

## Notification System

Every critical event triggers **both** email and push notifications:

| Event | Email (Nodemailer) | Push (OneSignal) |
|---|---|---|
| Gym registration OTP | ✅ | — |
| Workout plan assigned | ✅ Member | ✅ Member |
| Diet plan assigned | ✅ Member | ✅ Member |
| Progress logged | ✅ Trainer | ✅ Trainer |
| Trainer assigned to member | ✅ Both | ✅ Both |
| Announcement created | ✅ All members (BCC) | ✅ All non-admins (tag filter) |

---

## Database Models

| Model | Collection | Key Fields |
|---|---|---|
| `Organization` | `organizations` | gymName, slug (unique), ownerName, email, address, settings, isDemo |
| `User` | `users` | name, email, password, role (admin/trainer/member), orgId, isDemo |
| `SuperAdmin` | `superadmins` | name, email, password (isolated from User) |
| `Member` | `members` | userId, orgId, membershipStatus/Type, subscriptionEnd, assignedTrainerId, biometrics, memberCode |
| `Trainer` | `trainers` | userId, orgId, specialization[], certifications[], maxMembers, currentMembers, trainerCode |
| `Attendance` | `attendances` | memberId, orgId, date, checkInTime, checkOutTime (unique: memberId+date) |
| `TrainerAttendance` | `trainerattendances` | trainerId, orgId, date, checkInTime, checkOutTime |
| `WorkoutPlan` | `workoutplans` | memberId, trainerId, orgId, planName, days[{dayName, workout}], isSeeded |
| `DietPlan` | `dietplans` | memberId, trainerId, orgId, planName, dietType (veg/nonveg), days[{dayName, meals}] |
| `ProgressLog` | `progresslogs` | memberId, orgId, weight, measurements{chest,waist,hips,biceps,thighs,calves} |
| `Announcement` | `announcements` | orgId, title, content, priority (low/medium/high), createdBy |
| `Otp` | `otps` | email, otp, expiresAt |

**Key design decisions:**
- Identity (User) and profile (Member/Trainer) are separate models
- Mongoose virtuals for computed values (`daysUntilExpiry`, `sessionDuration`, `isAtCapacity`)
- Organization pre-deleteOne hook cascades to all 9 child collections
- Compound indexes optimize tenant-scoped queries

---

## API Endpoints

### Auth
```
POST   /api/auth/register       Public      Register member
POST   /api/auth/login          Public      Login (email + password + slug)
POST   /api/auth/refresh        Public      Refresh access token
POST   /api/auth/logout         Private     Clear refresh token
GET    /api/auth/me             Private     Get current user
```

### Members
```
GET    /api/members             Admin,Trainer   List members
GET    /api/members/:id         Admin,Trainer   Get member details
POST   /api/members             Admin           Create member
PATCH  /api/members/:id         Admin           Update member
DELETE /api/members/:id         Admin           Delete member
PATCH  /api/members/:id/assign  Admin           Assign trainer
```

### Trainers
```
GET    /api/trainers            Admin       List trainers
POST   /api/trainers            Admin       Create trainer
PATCH  /api/trainers/:id        Admin       Update trainer
DELETE /api/trainers/:id        Admin       Delete trainer
```

### Attendance
```
GET    /api/attendance/today    Admin,Trainer   Today's attendance
POST   /api/attendance/check-in Admin           Check in member
PATCH  /api/attendance/check-out/:id  Admin     Check out member
POST   /api/attendance/kiosk    Admin           Kiosk code check-in
GET    /api/attendance/history  Admin,Trainer   Historical records
```

### Workout Plans · Diet Plans · Progress
```
GET    /api/workout-plans       All         List plans
POST   /api/workout-plans       Admin,Trainer   Create plan
PATCH  /api/workout-plans/:id   Admin,Trainer   Update plan
DELETE /api/workout-plans/:id   Admin,Trainer   Delete plan

GET    /api/diet-plans          All         List plans
POST   /api/diet-plans          Admin,Trainer   Create plan
PATCH  /api/diet-plans/:id      Admin,Trainer   Update plan
DELETE /api/diet-plans/:id      Admin,Trainer   Delete plan

GET    /api/progress            All         List logs
POST   /api/progress            All         Log progress
PATCH  /api/progress/:id        Admin,Trainer   Update log
```

### Analytics · Announcements · Platform
```
GET    /api/analytics/dashboard       Admin       Dashboard KPIs
GET    /api/analytics/attendance      Admin       Attendance stats
GET    /api/analytics/members         Admin       Member analytics
GET    /api/analytics/trainers        Admin       Trainer analytics
GET    /api/analytics/revenue         Admin       Revenue projections
GET    /api/analytics/activity-feed   Admin       Recent activity

POST   /api/announcements             Admin       Create (triggers email+push)
GET    /api/announcements             All         List announcements
DELETE /api/announcements/:id         Admin       Delete

POST   /api/platform/login            Public      Super admin login
GET    /api/platform/organizations    SuperAdmin  List all orgs
PATCH  /api/platform/organizations/:id/toggle  SuperAdmin  Toggle org status
```

---

## Project Structure

```
gym-backend/src/
├── config/database.js              # MongoDB connection
├── controllers/                    # 12 controllers (auth, member, trainer, attendance, etc.)
├── middleware/
│   ├── auth.js                     # authenticate + authorize + checkTenant
│   ├── demoProtection.js           # Blocks destructive ops for demo users
│   ├── seedProtection.js           # Protects seeded records, allows visitor creates
│   └── errorHandler.js             # Centralized error formatting
├── models/                         # 12 Mongoose models
├── routes/                         # 12 route files
├── utils/
│   ├── tokenUtils.js               # JWT generate/verify (access + refresh)
│   ├── emailService.js             # 7 email templates (Nodemailer)
│   ├── pushService.js              # 6 push notification types (OneSignal)
│   ├── demoCleanup.js              # Hourly cron cleanup of stale demo data
│   ├── seedData.js                 # Seed constants
│   └── assignCodes.js              # Auto-assign 4-digit member/trainer codes
├── seed.js                         # Full DB population (50 members, 5 trainers, 30 days)
└── server.js                       # Express app entry point

gym-frontend/src/
├── api/
│   ├── axios.js                    # Axios + interceptor (silent token refresh)
│   └── platformAxios.js            # Separate instance for super admin
├── context/                        # AuthContext, PlatformAuthContext, SidebarContext, ThemeContext
├── components/
│   ├── layout/                     # DashboardLayout, Sidebar, Navbar, PushNotificationBanner
│   └── ui/                         # Reusable primitives (Card, Button, Badge, Modal, Pagination)
├── pages/
│   ├── Login.jsx                   # Slug-based multi-tenant login
│   ├── OrganizationSignup.jsx      # Multi-step gym registration with OTP
│   ├── dashboard/                  # Admin dashboard + org settings
│   ├── member/                     # Member dashboard + profile edit
│   ├── trainer/                    # Trainer dashboard
│   ├── members/                    # Member list, detail, form
│   ├── trainers/                   # Trainer list, detail, form
│   ├── attendance/                 # Today + history views
│   ├── kiosk/                      # Full-screen reception kiosk
│   ├── progress/                   # Progress log, form, charts (Recharts)
│   ├── workout/                    # Workout plan list + form
│   ├── diet/                       # Diet plan list + form
│   ├── announcements/              # Admin announcement CRUD
│   └── platform/                   # Super admin login + org manager
├── router/AppRouter.jsx            # All routes with role-based guards
└── App.jsx                         # Root (OneSignal init)
```

---

## Getting Started

### Prerequisites
- Node.js ≥ 18
- MongoDB (local or [Atlas](https://www.mongodb.com/atlas) free tier)

### Setup

```bash
# Clone
git clone https://github.com/Giritharan788/gym-management-system.git
cd gym-management-system

# Backend
cd gym-backend
npm install
cp .env.example .env   # Configure your env vars (see below)
node src/seed.js       # Optional: populate demo data
npm run dev            # Starts on :5000

# Frontend (new terminal)
cd gym-frontend
npm install
npm run dev            # Starts on :5173
```

### Environment Variables (`gym-backend/.env`)

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/gym-management-saas

JWT_ACCESS_SECRET=<64-char-hex>
JWT_REFRESH_SECRET=<64-char-hex>
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# Optional: Email notifications
EMAIL_USER=your@gmail.com
EMAIL_PASS="xxxx xxxx xxxx xxxx"
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587

# Optional: Push notifications
ONESIGNAL_APP_ID=your-app-id
ONESIGNAL_REST_API_KEY=your-key
```

### Frontend env (`gym-frontend/.env`)
```env
VITE_API_URL=http://localhost:5000/api
```

---

## Seed Script

```bash
node src/seed.js
```

Creates: 1 super admin · 1 org · 1 admin · 5 trainers · 50 members · ~1000 attendance records · ~300 progress logs · 50 workout plans · 100 diet plans · 5 announcements — all with 30 days of realistic data.

---

<p align="center"><strong>Built with the MERN Stack</strong></p>
