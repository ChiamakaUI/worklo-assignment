# Worklo — Professional Services Automation Platform

Worklo is a full-stack PSA (Professional Services Automation) platform for managing projects, tasks, time tracking, workflows, and client relationships. Built with Next.js 15, React 19, TypeScript, and Supabase.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15.5 (App Router) |
| Language | TypeScript 5 / React 19 |
| Database & Auth | Supabase (PostgreSQL + JWT) |
| Styling | Tailwind CSS 3 (dark mode) |
| Components | Radix UI primitives |
| Data Fetching | SWR |
| Validation | Zod 4 |
| Charts | Recharts |
| Animations | Framer Motion |
| Email | Nodemailer (SMTP) |
| Rate Limiting | Upstash Redis (optional) |
| Testing | Vitest + Playwright |
| Deployment | Vercel / standalone Docker |

---

## Features

- **Dashboard** — personalized overview of projects, tasks, collaborators, and deadlines
- **Project management** — full project lifecycle with assignments, updates, issues, and stakeholders
- **Task management** — task tracking with week allocations and time entries
- **Time tracking** — clock in/out sessions and time entry logs
- **Accounts** — client account management with member roles and invitations
- **Client portal** — dedicated portal for external clients to review and approve project work
- **Admin panel** — user management, role management, and pending user approvals
- **Workflow engine** — configurable workflow templates with nodes, connections, approvals, and history
- **Analytics** — dashboards for accounts, projects, team, time, and workflow metrics
- **Capacity planning** — resource availability and capacity tracking by user, department, and organization
- **RBAC** — dynamic role-based access control with granular permissions, departments, and a superadmin system role
- **Onboarding** — superadmin setup flow for new installations

---

## Getting Started

### Prerequisites

- Node.js 18+
- A free [Supabase](https://supabase.com) project

### Setup

```bash
# 1. Clone the repo
git clone <your-fork-url>
cd worklo

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.local.template .env.local
# Edit .env.local and fill in your Supabase credentials (see below)

# 4. Run the database schema
# Go to Supabase dashboard → SQL Editor → paste and run supabase/schema.sql

# 5. Start the development server
npm run dev
# App runs at http://localhost:3000
```

---

## Environment Variables

Copy `.env.local.template` to `.env.local` and fill in the values.

### Required

| Variable | Description | Where to find |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Dashboard → Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` | Supabase anon/publishable key | Dashboard → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key for server-side ops | Dashboard → Settings → API |

### Optional

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_APP_URL` | Frontend URL (default: `http://localhost:3000`) |
| `NEXT_PUBLIC_DEMO_MODE` | Set `true` to enable quick-login demo buttons |
| `SETUP_SECRET` | Secret for first superadmin setup at `/admin/superadmin-setup` |
| `CRON_SECRET` | Secret for scheduled cron jobs |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | SMTP config for invitation emails |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis for API rate limiting |
| `ENABLE_RATE_LIMIT` | Set `true` to enable rate limiting |
| `LOG_LEVEL` | Logging verbosity: `debug`, `info`, `warn`, `error` |

---

## Scripts

```bash
npm run dev          # Start development server (http://localhost:3000)
npm run build        # Production build
npm start            # Start production server
npm run lint         # Run ESLint
npm run lint:fix     # Auto-fix lint issues
npm run format       # Prettier formatting
npm run format:check # Check formatting without writing
npm run test         # Run Vitest unit tests
```

---

## Project Structure

```
worklo/
├── app/
│   ├── (main)/              # Authenticated routes with shared layout
│   ├── admin/               # Admin panel (users, roles, setup)
│   ├── api/                 # API route handlers (24+ categories)
│   │   ├── accounts/
│   │   ├── admin/
│   │   ├── analytics/
│   │   ├── projects/
│   │   ├── tasks/
│   │   ├── time-entries/
│   │   ├── workflows/
│   │   └── ...
│   ├── accounts/            # Client account pages
│   ├── dashboard/           # Main dashboard
│   ├── login/               # Authentication
│   ├── onboarding/          # Initial setup flow
│   ├── layout.tsx           # Root layout with providers
│   └── globals.css
├── components/              # Reusable UI components
│   ├── ui/                  # Radix UI wrappers (button, dialog, etc.)
│   ├── dashboard/           # Dashboard widgets
│   └── onboarding/          # Invitation and setup components
├── lib/
│   ├── auth.ts              # Supabase auth helpers
│   ├── rbac.ts              # RBAC module
│   ├── permission-checker.ts # Hybrid permission validation
│   ├── permissions.ts       # Permission definitions
│   ├── supabase.ts          # Supabase client setup
│   ├── hooks/               # Custom React hooks (useAuth, etc.)
│   ├── services/            # Business logic services
│   ├── email/               # Email templates
│   └── contexts/            # React context providers
├── supabase/
│   ├── schema.sql           # Full database schema
│   └── seed-roles.sql       # Default roles and departments
├── .env.local.template      # Environment variable template
├── next.config.ts           # Next.js config (security headers, optimizations)
├── tailwind.config.js       # Tailwind config
└── tsconfig.json
```

---

## Architecture Notes

### Authentication

Supabase Auth handles JWT-based authentication with automatic session refresh. Server-side routes use the service role key via `@supabase/ssr`.

### RBAC (Role-Based Access Control)

Permissions are fully dynamic — roles are created and managed through the admin dashboard rather than being hardcoded. The system supports:

- **Superadmin** — detected via `is_system_role` flag, bypasses all permission checks
- **Unassigned** — users pending role assignment are redirected to `/welcome`
- **Custom roles** — scoped to departments with configurable permission sets
- **Permission context** — checks can be scoped to a specific project, account, or department

Key files: `lib/rbac.ts`, `lib/permission-checker.ts`, `lib/permissions.ts`

### Database

All tables use Row-Level Security (RLS). Service role key bypasses RLS for server-side operations. Soft deletes use `removed_at` timestamps for audit trails. UUID primary keys throughout.

### API Patterns

All API routes live under `app/api/` using the Next.js App Router convention. Responses follow a consistent JSON structure. Rate limiting is optionally backed by Upstash Redis.

### Performance

- Dynamic imports with `Suspense` boundaries for code splitting
- SWR for client-side caching and revalidation
- Standalone Next.js output for optimized deployments
- Optimized package imports for Lucide, Radix UI, and Recharts

---

## Deployment

The app is configured for standalone output (`output: 'standalone'` in `next.config.ts`), making it suitable for Docker or Vercel deployments.

```bash
npm run build
npm start
```

For Vercel, connect the repo and set the environment variables in the project settings.
