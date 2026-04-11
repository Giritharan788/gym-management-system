<![CDATA[<div align="center">

# 🏋️ GymPro — Multi-Tenant Gym Management SaaS

**A full-stack, multi-tenant SaaS platform for gym management with role-based access control, real-time notifications, and comprehensive analytics.**

[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Express](https://img.shields.io/badge/Express-4.x-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

[Live Demo](https://gym-management-system-gules-eight.vercel.app) · [Report Bug](https://github.com/Giritharan788/gym-management-system/issues) · [Request Feature](https://github.com/Giritharan788/gym-management-system/issues)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Architecture](#-architecture)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Database Schema](#-database-schema)
- [API Reference](#-api-reference)
- [Authentication & Authorization](#-authentication--authorization)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Seeding Demo Data](#-seeding-demo-data)
- [Demo Credentials](#-demo-credentials)
- [Deployment](#-deployment)
- [Security Features](#-security-features)

---

## 🌟 Overview

GymPro is a production-grade, multi-tenant SaaS platform designed for gym owners to manage their entire operations from a single dashboard. The platform supports **four distinct user roles** — Super Admin, Admin (Gym Owner), Trainer, and Member — each with a dedicated dashboard and tailored permissions enforced through a layered RBAC system.

### What Makes It Different

- **True Multi-Tenancy** — Each gym is an isolated tenant with its own data, users, and settings. A single database serves all tenants with row-level isolation via `orgId` embedded in every document and JWT token.
- **Slug-Based Authentication** — Users log in with a human-readable Gym ID (e.g., `iron-fitness-gym`) instead of opaque org IDs, making the login flow intuitive.
- **Demo Protection System** — A two-layer protection system (seed protection + demo protection middleware) enables a live demo where visitors can explore freely without corrupting the seed data, while an hourly cron job automatically cleans up visitor-created records.
- **Dual Notification Pipeline** — Every critical event (plan assignment, announcements, progress logs) triggers both email notifications via Nodemailer/SMTP and browser push notifications via OneSignal.

---

## 🚀 Key Features

### 🏢 Platform Management (Super Admin)
- Manage all gym organizations from a centralized dashboard
- View platform-wide statistics and analytics
- Activate/deactivate tenant organizations
- Completely isolated authentication — separate `SuperAdmin` model, not part of the `User` collection

### 👑 Gym Administration (Admin)
| Feature | Description |
|---|---|
| **Dashboard & Analytics** | Real-time KPIs — total members, trainers, today's attendance, currently in gym, expiring memberships, revenue projections, activity feed |
| **Member Management** | Full CRUD with member codes, membership types (monthly/quarterly/yearly), subscription tracking, trainer assignment, biometrics, emergency contacts |
| **Trainer Management** | Full CRUD with specializations, certifications, capacity management, employment type tracking, 4-digit trainer codes |
| **Attendance Tracking** | Check-in/check-out via member/trainer code, today's live view, historical records, session duration tracking |
| **Kiosk Mode** | A full-screen reception interface for rapid code-based check-ins — designed for reception desk tablets |
| **Announcements** | Create org-wide announcements with priority levels (low/medium/high), auto-distributed via email + push notification |
| **Organization Settings** | Edit gym name, address, business hours, and contact information |

### 🏋️ Trainer Features
| Feature | Description |
|---|---|
| **Trainer Dashboard** | View assigned members, capacity utilization, quick-access links |
| **Workout Plans** | Create flexible multi-day workout plans with free-form exercise descriptions (up to 7 days per plan) |
| **Diet Plans** | Build meal-by-meal nutrition plans (breakfast, mid-morning, lunch, evening, dinner) with veg/non-veg classification |
| **Progress Tracking** | Log member progress — weight, 6-point body measurements (chest, waist, hips, biceps, thighs, calves), trainer/member notes |
| **Attendance** | View and manage member attendance for assigned members |

### 💪 Member Features
| Feature | Description |
|---|---|
| **Member Dashboard** | Personalized dashboard with workout plan, diet plan, progress charts, attendance streak, announcements |
| **Progress Logging** | Self-log weight and measurements; view trends over time with interactive charts (Recharts) |
| **Plan Viewing** | Read-only access to assigned workout and diet plans |
| **Announcements** | View gym announcements with priority badges |
| **Profile Editing** | Update personal information and biometrics |

---

## 🏗️ Architecture

```
┌────────────────────────────────────────────────────────────┐
│                 FRONTEND (React + Vite)                     │
│  ┌────────┐ ┌─────────┐ ┌──────────┐ ┌──────────────────┐ │
│  │ Login  │ │Dashboard│ │  Kiosk   │ │ Platform (Super  │ │
│  │ Signup │ │ (RBAC)  │ │  Mode    │ │ Admin Dashboard) │ │
│  └───┬────┘ └────┬────┘ └────┬─────┘ └────────┬─────────┘ │
│      │           │           │                 │           │
│  ┌───┴───────────┴───────────┴─────────────────┴──────┐    │
│  │        Axios Interceptors (Auto Token Refresh)     │    │
│  └────────────────────────┬───────────────────────────┘    │
└───────────────────────────┼────────────────────────────────┘
                            │ HTTPS (JWT Bearer)
┌───────────────────────────┼────────────────────────────────┐
│              BACKEND (Express + Node.js)                    │
│  ┌────────────────────────┴───────────────────────────┐    │
│  │              Express Middleware Stack               │    │
│  │  Helmet → CORS → Rate Limiter → JSON Parser        │    │
│  └────────────────────────┬───────────────────────────┘    │
│  ┌────────────────────────┴───────────────────────────┐    │
│  │           Auth Middleware Pipeline                  │    │
│  │  authenticate → seedProtection → authorize(roles)  │    │
│  │               ↓ Tenant isolation check              │    │
│  └────────────────────────┬───────────────────────────┘    │
│  ┌────────────────────────┴───────────────────────────┐    │
│  │                Route Controllers                    │    │
│  │  Auth │ Members │ Trainers │ Attendance │ Progress  │    │
│  │  Workout │ Diet │ Analytics │ Announcements │ OTP   │    │
│  └────────────────────────┬───────────────────────────┘    │
│  ┌────────────────────────┴───────────────────────────┐    │
│  │          Services & Utilities                       │    │
│  │  Email (Nodemailer) │ Push (OneSignal) │ Demo Cron  │    │
│  └────────────────────────┬───────────────────────────┘    │
└───────────────────────────┼────────────────────────────────┘
                            │ Mongoose ODM
┌───────────────────────────┼────────────────────────────────┐
│               DATABASE (MongoDB Atlas)                      │
│  ┌──────────────────────────────────────────────────┐      │
│  │ organizations │ users │ members │ trainers       │      │
│  │ attendances │ trainerattendances │ progresslogs  │      │
│  │ workoutplans │ dietplans │ announcements │ otps  │      │
│  │ superadmins                                      │      │
│  └──────────────────────────────────────────────────┘      │
└────────────────────────────────────────────────────────────┘
```

---

## 🧰 Tech Stack

### Backend
| Technology | Purpose |
|---|---|
| **Node.js** | Runtime environment |
| **Express.js 4** | REST API framework |
| **MongoDB Atlas** | Cloud database (multi-tenant) |
| **Mongoose 8** | ODM with schema validation, hooks, virtuals, statics, query helpers |
| **JWT (jsonwebtoken)** | Access + refresh token authentication |
| **bcryptjs** | Password hashing (12 salt rounds) |
| **Helmet** | HTTP security headers |
| **express-rate-limit** | Tiered rate limiting (login / API / read) |
| **Joi** | Request body validation |
| **Nodemailer** | Transactional email (SMTP/Gmail) |
| **node-cron** | Scheduled demo data cleanup |
| **cookie-parser** | HTTP-only refresh token cookies |

### Frontend
| Technology | Purpose |
|---|---|
| **React 19** | UI framework |
| **Vite 7** | Build tool & dev server |
| **React Router DOM 7** | Client-side routing with protected routes |
| **Tailwind CSS 4** | Utility-first styling |
| **Axios** | HTTP client with interceptor-based token refresh |
| **Recharts** | Interactive data visualization (progress charts) |
| **Lucide React** | Icon library |
| **react-onesignal** | Browser push notification SDK |

### Infrastructure
| Service | Purpose |
|---|---|
| **Vercel** | Frontend deployment (SPA with rewrites) |
| **AWS Amplify / Render** | Backend deployment |
| **MongoDB Atlas** | Managed database cluster |
| **OneSignal** | Push notification delivery |
| **Gmail SMTP** | Email notification delivery |

---

## 📁 Project Structure

```
gym-management-saas/
├── gym-backend/                    # Express.js REST API
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js         # MongoDB connection with event listeners
│   │   ├── controllers/
│   │   │   ├── analytics.controller.js    # Dashboard KPIs, attendance/member/trainer/revenue analytics
│   │   │   ├── announcement.controller.js # CRUD + email/push broadcast
│   │   │   ├── attendance.controller.js   # Check-in/out, history, code-based kiosk check-in
│   │   │   ├── auth.controller.js         # Register, login, refresh, logout, me
│   │   │   ├── dietplan.controller.js     # CRUD for meal-by-meal nutrition plans
│   │   │   ├── member.controller.js       # Full CRUD, trainer assignment, profile updates
│   │   │   ├── organization.controller.js # Gym settings, org registration with OTP verification
│   │   │   ├── otp.controller.js          # OTP generation and verification
│   │   │   ├── platform.controller.js     # Super admin login, org management
│   │   │   ├── progress.controller.js     # Progress logging with measurements & analytics
│   │   │   ├── trainer.controller.js      # Full CRUD, capacity management
│   │   │   └── workout.controller.js      # Flexible multi-day workout plan CRUD
│   │   ├── middleware/
│   │   │   ├── auth.js              # authenticate → authorize → checkTenant pipeline
│   │   │   ├── demoProtection.js    # Blocks all destructive ops for demo users
│   │   │   ├── seedProtection.js    # Blocks edits to seeded data, allows visitor-created records
│   │   │   └── errorHandler.js      # Centralized error response formatting
│   │   ├── models/
│   │   │   ├── Organization.js      # Tenant model — gym info, settings, cascade delete hook
│   │   │   ├── User.js             # Identity layer — email, password, role, orgId
│   │   │   ├── Member.js           # Gym profile — membership, biometrics, trainer assignment
│   │   │   ├── Trainer.js          # Trainer profile — specialization, capacity, certifications
│   │   │   ├── Attendance.js       # Check-in/out records with session duration calculation
│   │   │   ├── TrainerAttendance.js # Separate trainer attendance tracking
│   │   │   ├── WorkoutPlan.js      # Multi-day workout plans with exercises
│   │   │   ├── DietPlan.js         # Meal-by-meal nutrition plans (veg/non-veg)
│   │   │   ├── ProgressLog.js      # Weight + 6-point body measurements
│   │   │   ├── Announcement.js     # Org-wide announcements with priority
│   │   │   ├── SuperAdmin.js       # Platform-level admin (isolated from User model)
│   │   │   └── Otp.js              # OTP storage for email verification
│   │   ├── routes/
│   │   │   ├── analytics.routes.js
│   │   │   ├── announcement.routes.js
│   │   │   ├── attendance.routes.js
│   │   │   ├── auth.routes.js
│   │   │   ├── dietplan.routes.js
│   │   │   ├── member.routes.js
│   │   │   ├── organization.routes.js
│   │   │   ├── otp.routes.js
│   │   │   ├── platform.routes.js
│   │   │   ├── progress.routes.js
│   │   │   ├── trainer.routes.js
│   │   │   └── workout.routes.js
│   │   ├── utils/
│   │   │   ├── tokenUtils.js       # JWT generation/verification for access + refresh tokens
│   │   │   ├── emailService.js     # Nodemailer transactional emails (OTP, plans, assignments)
│   │   │   ├── pushService.js      # OneSignal push notifications (7 notification types)
│   │   │   ├── demoCleanup.js      # Hourly cron job to clean visitor-created data (>24h old)
│   │   │   ├── seedData.js         # Seed data constants
│   │   │   └── assignCodes.js      # Auto-assign 4-digit member/trainer codes
│   │   ├── seed.js                 # Full database population script (50 members, 5 trainers, 30 days data)
│   │   └── server.js               # Express app entry — middleware, routes, rate limiting, health check
│   ├── package.json
│   └── .gitignore
│
├── gym-frontend/                   # React 19 + Vite SPA
│   ├── src/
│   │   ├── api/
│   │   │   ├── axios.js            # Axios instance with interceptor-based silent token refresh
│   │   │   └── platformAxios.js    # Separate Axios instance for super admin routes
│   │   ├── context/
│   │   │   ├── AuthContext.jsx     # Global auth state + OneSignal user linking
│   │   │   ├── PlatformAuthContext.jsx  # Separate auth context for super admin
│   │   │   ├── SidebarContext.jsx  # Sidebar collapsed state
│   │   │   └── ThemeContext.jsx    # Dark/light theme toggle
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── DashboardLayout.jsx       # Sidebar + Navbar shell (Outlet)
│   │   │   │   ├── Sidebar.jsx               # Role-aware navigation sidebar
│   │   │   │   ├── Navbar.jsx                # Top bar with user info + logout
│   │   │   │   └── PushNotificationBanner.jsx # Push notification opt-in banner
│   │   │   ├── ui/
│   │   │   │   ├── index.jsx          # Reusable UI primitives (Card, Button, Badge, Modal, etc.)
│   │   │   │   ├── Pagination.jsx     # Generic pagination component
│   │   │   │   ├── PasswordInput.jsx  # Password field with show/hide toggle
│   │   │   │   └── ThemeToggle.jsx    # Dark/light mode switch
│   │   │   └── AnnouncementFeed.jsx   # Announcement display widget
│   │   ├── pages/
│   │   │   ├── Login.jsx              # Slug-based multi-tenant login
│   │   │   ├── OrganizationSignup.jsx # Multi-step gym registration with OTP email verification
│   │   │   ├── dashboard/
│   │   │   │   ├── DashboardPage.jsx         # Admin analytics dashboard
│   │   │   │   └── OrganizationSettings.jsx  # Gym settings editor
│   │   │   ├── member/
│   │   │   │   ├── MemberDashboard.jsx       # Member personalized dashboard
│   │   │   │   ├── MemberAnnouncements.jsx   # Member announcement feed
│   │   │   │   └── ProfileEditForm.jsx       # Member profile editing
│   │   │   ├── trainer/
│   │   │   │   └── TrainerDashboard.jsx      # Trainer overview dashboard
│   │   │   ├── members/
│   │   │   │   ├── MembersPage.jsx           # Member listing with search/filter
│   │   │   │   ├── MemberDetailPage.jsx      # Member profile + plans + progress
│   │   │   │   └── MemberForm.jsx            # Add/edit member form
│   │   │   ├── trainers/
│   │   │   │   ├── TrainersPage.jsx          # Trainer listing
│   │   │   │   ├── TrainerDetailPage.jsx     # Trainer profile + assigned members
│   │   │   │   └── TrainerForm.jsx           # Add/edit trainer form
│   │   │   ├── attendance/
│   │   │   │   ├── AttendancePage.jsx        # Attendance tab container
│   │   │   │   ├── TodayAttendance.jsx       # Today's live attendance view
│   │   │   │   └── AttendanceHistory.jsx     # Historical attendance with filters
│   │   │   ├── kiosk/
│   │   │   │   └── KioskPage.jsx             # Full-screen reception kiosk (code-based check-in)
│   │   │   ├── progress/
│   │   │   │   ├── ProgressPage.jsx          # Progress management (admin/trainer/member views)
│   │   │   │   ├── ProgressForm.jsx          # Log progress entry form
│   │   │   │   └── ProgressCharts.jsx        # Weight & measurement trend charts (Recharts)
│   │   │   ├── workout/
│   │   │   │   ├── WorkoutPage.jsx           # Workout plan listing + management
│   │   │   │   └── WorkoutPlanForm.jsx       # Create/edit workout plan form
│   │   │   ├── diet/
│   │   │   │   ├── DietPlanPage.jsx          # Diet plan listing + management
│   │   │   │   └── DietPlanForm.jsx          # Create/edit diet plan form
│   │   │   ├── announcements/
│   │   │   │   └── AnnouncementManager.jsx   # Admin announcement CRUD
│   │   │   └── platform/
│   │   │       ├── PlatformLogin.jsx         # Super admin login page
│   │   │       ├── SuperAdminLayout.jsx      # Platform dashboard shell
│   │   │       └── OrganizationManager.jsx   # Manage all gym organizations
│   │   ├── router/
│   │   │   └── AppRouter.jsx          # All routes with role-based ProtectedRoute wrappers
│   │   ├── App.jsx                    # Root component (OneSignal init)
│   │   ├── main.jsx                   # React DOM entry
│   │   ├── index.css                  # Global styles
│   │   └── App.css                    # App-level styles
│   ├── index.html
│   ├── vite.config.js
│   ├── vercel.json                    # SPA rewrite rules for Vercel
│   └── package.json
│
└── README.md
```

---

## 🗄️ Database Schema

### Entity Relationship Diagram

```mermaid
erDiagram
    ORGANIZATION ||--o{ USER : "has many"
    ORGANIZATION ||--o{ MEMBER : "has many"
    ORGANIZATION ||--o{ TRAINER : "has many"
    ORGANIZATION ||--o{ ATTENDANCE : "has many"
    ORGANIZATION ||--o{ TRAINER_ATTENDANCE : "has many"
    ORGANIZATION ||--o{ WORKOUT_PLAN : "has many"
    ORGANIZATION ||--o{ DIET_PLAN : "has many"
    ORGANIZATION ||--o{ PROGRESS_LOG : "has many"
    ORGANIZATION ||--o{ ANNOUNCEMENT : "has many"

    USER ||--o| MEMBER : "has one profile"
    USER ||--o| TRAINER : "has one profile"
    USER ||--o{ WORKOUT_PLAN : "creates (as trainer)"
    USER ||--o{ DIET_PLAN : "creates (as trainer)"

    MEMBER ||--o{ ATTENDANCE : "records"
    MEMBER ||--o{ PROGRESS_LOG : "logs"
    MEMBER ||--o| WORKOUT_PLAN : "assigned"
    MEMBER ||--o{ DIET_PLAN : "assigned"

    TRAINER ||--o{ TRAINER_ATTENDANCE : "records"

    ORGANIZATION {
        string gymName
        string slug UK
        string ownerName
        string email UK
        string phone
        object address
        object settings
        boolean isActive
        boolean isDemo
        number totalMembers
        number totalTrainers
    }

    USER {
        string name
        string email
        string password
        enum role "superadmin|admin|trainer|member"
        ObjectId orgId FK
        boolean isActive
        boolean isDemo
        date lastLogin
    }

    MEMBER {
        ObjectId userId FK-UK
        ObjectId orgId FK
        enum membershipStatus "active|paused|expired"
        enum membershipType "monthly|quarterly|yearly"
        date subscriptionStart
        date subscriptionEnd
        ObjectId assignedTrainerId FK
        number height
        number initialWeight
        string bloodGroup
        number memberCode
        boolean isSeeded
    }

    TRAINER {
        ObjectId userId FK-UK
        ObjectId orgId FK
        array specialization
        array certifications
        number experience
        string bio
        enum employmentType "full-time|part-time|contract"
        number maxMembers
        number currentMembers
        number trainerCode
        boolean isSeeded
    }

    ATTENDANCE {
        ObjectId memberId FK
        ObjectId orgId FK
        string date "YYYY-MM-DD"
        string checkInTime "HH:MM:SS"
        string checkOutTime "HH:MM:SS"
        ObjectId markedBy FK
    }

    WORKOUT_PLAN {
        ObjectId memberId FK
        ObjectId trainerId FK
        ObjectId orgId FK
        string planName
        array days "dayNumber, dayName, workout"
        string generalNotes
        boolean isActive
        boolean isSeeded
    }

    DIET_PLAN {
        ObjectId memberId FK
        ObjectId trainerId FK
        ObjectId orgId FK
        string planName
        enum dietType "veg|nonveg"
        array days "dayNumber, dayName, meals"
        string generalNotes
        boolean isActive
        boolean isSeeded
    }

    PROGRESS_LOG {
        ObjectId memberId FK
        ObjectId orgId FK
        ObjectId trainerId FK
        date date
        number weight
        object measurements "chest, waist, hips, biceps, thighs, calves"
        string trainerNotes
        string memberNotes
        boolean isSeeded
    }

    ANNOUNCEMENT {
        ObjectId orgId FK
        string title
        string content
        ObjectId createdBy FK
        enum priority "low|medium|high"
        boolean isActive
        date expiresAt
        boolean isSeeded
    }

    SUPER_ADMIN {
        string name
        string email
        string password
        date lastLogin
    }
```

### Key Design Decisions

- **Identity / Profile Separation** — `User` stores credentials and role; `Member` and `Trainer` store domain-specific profiles. This separation follows the principle of single responsibility and allows the same identity layer to be extended without bloating domain models.
- **Compound Unique Indexes** — `{ orgId, email }` on User ensures the same email can exist in different gyms (true multi-tenancy). `{ memberId, date }` on Attendance prevents duplicate check-ins.
- **Cascade Delete** — The `Organization` model implements a pre-deleteOne hook that cascades deletes to all 9 child collections.
- **Virtual Properties** — Models use Mongoose virtuals for computed values (`daysUntilExpiry`, `isAtCapacity`, `sessionDuration`) instead of storing derived data.

---

## 📡 API Reference

### Base URL
```
Production: https://your-backend-url.com/api
Local:      http://localhost:5000/api
```

### Authentication

| Endpoint | Method | Access | Description |
|---|---|---|---|
| `/auth/register` | POST | Public | Register new member (member role only) |
| `/auth/login` | POST | Public | Login with email + password + slug |
| `/auth/refresh` | POST | Public | Refresh access token (uses HTTP-only cookie) |
| `/auth/logout` | POST | Private | Clear refresh token |
| `/auth/me` | GET | Private | Get current user profile |

### Members

| Endpoint | Method | Access | Description |
|---|---|---|---|
| `/members` | GET | Admin, Trainer | List all members (org-scoped) |
| `/members/:id` | GET | Admin, Trainer | Get member details |
| `/members` | POST | Admin | Create new member |
| `/members/:id` | PATCH | Admin | Update member |
| `/members/:id` | DELETE | Admin | Soft delete member |
| `/members/:id/assign-trainer` | PATCH | Admin | Assign trainer to member |

### Trainers

| Endpoint | Method | Access | Description |
|---|---|---|---|
| `/trainers` | GET | Admin | List all trainers (org-scoped) |
| `/trainers/:id` | GET | Admin | Get trainer details |
| `/trainers` | POST | Admin | Create new trainer |
| `/trainers/:id` | PATCH | Admin | Update trainer |
| `/trainers/:id` | DELETE | Admin | Soft delete trainer |

### Attendance

| Endpoint | Method | Access | Description |
|---|---|---|---|
| `/attendance/today` | GET | Admin, Trainer | Today's attendance list |
| `/attendance/check-in` | POST | Admin | Mark member check-in |
| `/attendance/check-out/:id` | PATCH | Admin | Mark member check-out |
| `/attendance/kiosk/check-in` | POST | Admin | Code-based kiosk check-in |
| `/attendance/history` | GET | Admin, Trainer | Historical attendance records |

### Workout Plans

| Endpoint | Method | Access | Description |
|---|---|---|---|
| `/workout-plans` | GET | All roles | List workout plans |
| `/workout-plans` | POST | Admin, Trainer | Create workout plan |
| `/workout-plans/:id` | PATCH | Admin, Trainer | Update workout plan |
| `/workout-plans/:id` | DELETE | Admin, Trainer | Delete workout plan |

### Diet Plans

| Endpoint | Method | Access | Description |
|---|---|---|---|
| `/diet-plans` | GET | All roles | List diet plans |
| `/diet-plans` | POST | Admin, Trainer | Create diet plan |
| `/diet-plans/:id` | PATCH | Admin, Trainer | Update diet plan |
| `/diet-plans/:id` | DELETE | Admin, Trainer | Delete diet plan |

### Progress

| Endpoint | Method | Access | Description |
|---|---|---|---|
| `/progress` | GET | All roles | List progress logs |
| `/progress` | POST | All roles | Log new progress entry |
| `/progress/:id` | PATCH | Admin, Trainer | Update progress log |
| `/progress/analytics/:memberId` | GET | Admin, Trainer | Get member progress analytics |

### Analytics

| Endpoint | Method | Access | Description |
|---|---|---|---|
| `/analytics/dashboard` | GET | Admin | Dashboard overview KPIs |
| `/analytics/attendance` | GET | Admin | Attendance analytics |
| `/analytics/members` | GET | Admin | Member analytics |
| `/analytics/trainers` | GET | Admin | Trainer analytics |
| `/analytics/revenue` | GET | Admin | Revenue projections |
| `/analytics/activity-feed` | GET | Admin | Recent activity feed |

### Announcements

| Endpoint | Method | Access | Description |
|---|---|---|---|
| `/announcements` | GET | All roles | List announcements |
| `/announcements` | POST | Admin | Create announcement (triggers email + push) |
| `/announcements/:id` | DELETE | Admin | Delete announcement |

### Organization

| Endpoint | Method | Access | Description |
|---|---|---|---|
| `/organizations/register` | POST | Public | Register new gym organization |
| `/organizations/settings` | GET | Admin | Get org settings |
| `/organizations/settings` | PATCH | Admin | Update org settings |

### Platform (Super Admin)

| Endpoint | Method | Access | Description |
|---|---|---|---|
| `/platform/login` | POST | Public | Super admin login |
| `/platform/organizations` | GET | Super Admin | List all organizations |
| `/platform/organizations/:id/toggle` | PATCH | Super Admin | Activate/deactivate org |

### Health Check

| Endpoint | Method | Description |
|---|---|---|
| `/health` | GET | Server health check |

---

## 🔐 Authentication & Authorization

### Token Strategy

```
┌─────────────────┐                    ┌──────────────────┐
│  Access Token    │                    │  Refresh Token   │
│  (JWT, 15 min)   │                    │  (JWT, 7 days)   │
│                  │                    │                  │
│  Stored in:      │                    │  Stored in:      │
│  localStorage    │                    │  HTTP-only cookie │
│                  │                    │  (Secure, SameSite│
│  Sent via:       │                    │   = Strict)       │
│  Authorization   │                    │                  │
│  Bearer header   │                    │  Auto-sent via   │
│                  │                    │  cookie header   │
└────────┬────────┘                    └────────┬─────────┘
         │                                      │
         │  Expired?                             │
         ├──────────────────────────────────────>│
         │             POST /auth/refresh        │
         │<─────────────────────────────────────-│
         │             New Access Token          │
```

### Access Token Payload

```json
{
  "userId": "ObjectId",
  "role": "admin | trainer | member",
  "orgId": "ObjectId",
  "isDemo": false,
  "iss": "gym-management-saas",
  "aud": "gym-users",
  "exp": 1234567890
}
```

### Authorization Middleware Pipeline

```
Request → authenticate → seedProtection(Model) → authorize(['admin']) → Controller
              │                    │                       │
              │  Verify JWT        │  Check if demo user   │  Check role
              │  Attach req.user   │  Check if target is   │  against
              │  Tenant isolation  │  seeded → block edits │  allowed list
              │  check (orgId)     │  Allow creates always │
```

### Role Hierarchy & Permissions

| Action | Super Admin | Admin | Trainer | Member |
|---|:---:|:---:|:---:|:---:|
| Manage all organizations | ✅ | ❌ | ❌ | ❌ |
| Manage members | ❌ | ✅ | 👁️ (assigned only) | ❌ |
| Manage trainers | ❌ | ✅ | ❌ | ❌ |
| Create workout/diet plans | ❌ | ✅ | ✅ | ❌ |
| Log progress | ❌ | ✅ | ✅ | ✅ (self only) |
| View attendance | ❌ | ✅ | ✅ | ❌ |
| Mark attendance | ❌ | ✅ | ❌ | ❌ |
| Create announcements | ❌ | ✅ | ❌ | ❌ |
| View announcements | ❌ | ✅ | ✅ | ✅ |
| View dashboard analytics | ❌ | ✅ | ❌ | ❌ |

---

## 🛠️ Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **npm** ≥ 9
- **MongoDB** (local or [MongoDB Atlas](https://www.mongodb.com/atlas) free tier)

### Installation

**1. Clone the repository**
```bash
git clone https://github.com/Giritharan788/gym-management-system.git
cd gym-management-system
```

**2. Install backend dependencies**
```bash
cd gym-backend
npm install
```

**3. Install frontend dependencies**
```bash
cd ../gym-frontend
npm install
```

**4. Configure environment variables**

Create `gym-backend/.env` (see [Environment Variables](#-environment-variables) section).

**5. Seed the database (optional but recommended)**
```bash
cd gym-backend
node src/seed.js
```

**6. Start the development servers**

Backend (runs on port 5000):
```bash
cd gym-backend
npm run dev
```

Frontend (runs on port 5173):
```bash
cd gym-frontend
npm run dev
```

**7. Open `http://localhost:5173` in your browser**

---

## ⚙️ Environment Variables

Create a `.env` file in the `gym-backend/` directory:

```env
# Server
PORT=5000
NODE_ENV=development

# Database
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/gym-management-saas

# JWT Secrets (generate your own — use at least 64 random hex chars)
JWT_ACCESS_SECRET=your-access-secret-here
JWT_REFRESH_SECRET=your-refresh-secret-here

# Token Expiry
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

# Email Notifications (Gmail SMTP)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS="xxxx xxxx xxxx xxxx"    # Gmail App Password
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false

# Push Notifications (OneSignal — optional)
ONESIGNAL_APP_ID=your-app-id
ONESIGNAL_REST_API_KEY=your-rest-api-key
```

> **Note:** Email and push notifications are optional — the app works without them. If credentials are missing, notification sends are silently skipped.

For the frontend, create a `.env` file in `gym-frontend/`:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## 🌱 Seeding Demo Data

The seed script (`gym-backend/src/seed.js`) populates the database with realistic demo data:

```bash
cd gym-backend
node src/seed.js
```

### What It Creates

| Entity | Count | Details |
|---|---|---|
| Super Admin | 1 | Platform-level admin |
| Organization | 1 | "Iron Fitness Gym" (isDemo: true) |
| Admin | 1 | Gym owner account |
| Trainers | 5 | With unique specializations (Powerlifting, Yoga, CrossFit, Cardio, Bodybuilding) |
| Members | 50 | With varied membership types, biometrics, and trainer assignments |
| Attendance Records | ~1000+ | 30 days of realistic attendance patterns |
| Trainer Attendance | ~125+ | 30 days (Sundays off) |
| Progress Logs | ~300+ | 30 days of weight/measurement tracking with trends |
| Workout Plans | 50 | Specialized per-trainer templates (7 days each) |
| Diet Plans | 100 | 50 veg + 50 non-veg Indian meal plans |
| Announcements | 5 | Various priority levels |

### Demo Auto-Cleanup

The `demoCleanup` utility runs as an hourly cron job (`node-cron`) that automatically deletes any visitor-created records (where `isSeeded: false`) that are older than 24 hours. This keeps the demo database clean while allowing visitors to explore freely.

Edge cases handled:
- Trainer `currentMembers` count is decremented when assigned members are deleted
- Members assigned to deleted trainers get `assignedTrainerId` cleared
- Orphaned child records (workout plans, diet plans, progress logs) are cascade-deleted

---

## 🔑 Demo Credentials

| Role | Email | Password | Login Route |
|---|---|---|---|
| **Super Admin** | `superadmin@gymmanager.com` | `Password@123` | `/platform/login` |
| **Admin** | `admin@ironfitness.com` | `Password@123` | `/login` (Gym ID: `iron-fitness-gym`) |
| **Trainer 1** | `trainer1@ironfitness.com` | `Password@123` | `/login` |
| **Trainer 2** | `trainer2@ironfitness.com` | `Password@123` | `/login` |
| **Trainer 3** | `trainer3@ironfitness.com` | `Password@123` | `/login` |
| **Trainer 4** | `trainer4@ironfitness.com` | `Password@123` | `/login` |
| **Trainer 5** | `trainer5@ironfitness.com` | `Password@123` | `/login` |
| **Member 1–50** | `member1@ironfitness.com` – `member50@ironfitness.com` | `Password@123` | `/login` |

> **Gym ID (Slug):** `iron-fitness-gym`

---

## 🚀 Deployment

### Frontend (Vercel)

The frontend is configured for Vercel deployment with SPA rewrites in `vercel.json`:

```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

```bash
cd gym-frontend
npx vercel --prod
```

Set the environment variable in Vercel dashboard:
```
VITE_API_URL=https://your-backend-url.com/api
```

### Backend (Cloud)

The backend can be deployed to any Node.js hosting provider (Render, Railway, AWS, etc.):

```bash
cd gym-backend
npm start
```

Key configuration for production:
- Set `NODE_ENV=production` to enable:
  - Strict rate limiting (20 login attempts/15min, 500 API calls/15min)
  - Secure cookies (HTTPS only)
  - Tighter CORS whitelist
- Ensure MongoDB Atlas IP whitelist allows your server's IP
- Set all environment variables via your hosting provider's dashboard

---

## 🔒 Security Features

| Feature | Implementation |
|---|---|
| **Password Hashing** | bcryptjs with 12 salt rounds |
| **JWT Token Strategy** | Short-lived access (15m) + long-lived refresh (7d) |
| **HTTP-Only Cookies** | Refresh tokens stored in HTTP-only, Secure, SameSite=Strict cookies |
| **Helmet** | Sets secure HTTP headers (CSP, X-Frame-Options, etc.) |
| **CORS** | Whitelisted origins only; dynamic Vercel preview URL support |
| **Rate Limiting** | 3 tiers — Login (20/15min), API (500/15min), Read (1000/15min) |
| **Tenant Isolation** | `orgId` checked in JWT + request body/params; automatic mismatch rejection |
| **Input Validation** | Mongoose schema validators + Joi request body validation |
| **Password Field Protection** | `select: false` on password fields — never returned in queries |
| **Demo Protection** | Two-layer middleware to prevent destructive operations on demo data |
| **Request Size Limiting** | JSON body limited to 10KB |
| **Soft Deletes** | `isActive` flag instead of hard deletes |
| **Cascade Deletes** | Organization deletion cascades to all 9 child collections |

---

## 📊 Notification System

The platform implements a dual notification pipeline:

### Email Notifications (Nodemailer)
- **OTP Verification** — Sent during gym registration
- **Workout Plan Assigned** — Notifies member when a trainer assigns a new plan
- **Diet Plan Assigned** — Notifies member when a trainer assigns a nutrition plan
- **Progress Logged** — Notifies trainer when their member logs progress
- **Trainer Assignment** — Notifies both trainer and member on assignment
- **Announcements** — Broadcast to all members via BCC emails

### Push Notifications (OneSignal)
- Browser-based push notifications via OneSignal SDK
- Tag-based targeting using `orgId` and `role`
- Individual targeting via `external_id` (User._id)
- Same 6 notification types as email

---

## 🧪 Rate Limiting Strategy

```
Login/Register Endpoints ─── 20 requests / 15 minutes (production)
General API Endpoints    ─── 500 requests / 15 minutes (production)
Analytics/Read Endpoints ─── 1000 requests / 15 minutes (production)

Development mode: All limits are 50-250x higher to avoid hitting limits during testing.
```

---

<div align="center">

**Built with ❤️ using the MERN Stack**

[⬆ Back to Top](#-gympro--multi-tenant-gym-management-saas)

</div>
]]>
