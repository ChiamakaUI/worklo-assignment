# Worklo — Full-Stack Assignment

## How to Run

```bash
# 1. Clone and install
git clone https://github.com/ChiamakaUI/worklo-assignment.git
cd worklo-assignment
npm install

# 2. Set up environment variables
cp .env.local.template .env.local
# Fill in your Supabase URL and keys

# 3. Run the database schema
# → Supabase dashboard → SQL Editor → paste and run supabase/schema.sql
# → (Optional) Run supabase/seed-roles.sql for demo roles

# 4. Start the dev server
npm run dev   # Next.js on http://localhost:3000
```

Navigate to `/admin` to see the admin panel.

## What I Built

### Admin Panel (`/admin`) — Users & Roles Tabs

The existing admin hub page at `app/(main)/admin/page.tsx` was replaced with a
tabbed admin panel containing **Users** and **Roles** tabs.

### Users Tab

- **Table view** displaying each user's avatar, name, email, and assigned role(s).
- **Search** — a debounced search input (300ms) filters users by name or email
  (case-insensitive, server-side `ilike`).
- **Remove user** — a "more" icon (`⋯`) button on each row opens a dropdown with
  a "Remove from organization" action. Clicking it shows a confirmation dialog
  before deleting the user's profile and role assignments.
  - Prevents self-deletion and superadmin removal.
  - Cascades through foreign keys (account_members, project_assignments, etc.).
- **Cursor-based pagination** (bonus) — the API returns a `nextCursor` value
  (based on `created_at`). The frontend renders a "Load more" button when a next
  page exists. Each page fetches 20 users.

### Roles Tab

- **Table view** showing role name, department, hierarchy level, and member
  count — pulled from the existing `GET /api/roles` endpoint.
- **Inline rename** — clicking a role name (non-system roles only) activates an
  inline input. Press Enter to save, Escape to cancel. Uses the existing
  `PATCH /api/roles/[roleId]` endpoint.

### API Routes Added

| Route                           | Method | Purpose                                      |
| ------------------------------- | ------ | -------------------------------------------- |
| `/api/admin/users`              | GET    | Paginated user list with search & cursor      |
| `/api/admin/users/[userId]`     | DELETE | Remove a user from the organization           |

Both routes follow the existing codebase patterns:
- `requireAuthAndPermission` with `Permission.MANAGE_USERS`
- `createApiSupabaseClient` (respects RLS) for reads, `createAdminSupabaseClient`
  (bypasses RLS) for destructive writes
- `handleGuardError` for consistent error responses
- CommonJS exports (`.js` files) matching the existing API route convention

## Decisions & Trade-offs

**Cursor-based pagination over offset pagination.** The assignment specifically
called for cursor-based. I used `created_at` as the cursor column since it's
indexed and monotonically increasing. For a production system I'd use a composite
cursor (`created_at` + `id`) to handle ties — the current implementation adds `id`
as a secondary sort to keep ordering deterministic.

**Server-side search over client-side filtering.** Search happens at the database
level via `ilike`. This is correct for large user bases but means each keystroke
triggers a request. The 300ms debounce keeps this reasonable.

**Soft vs hard delete.** The `user_roles` table has a `removed_at` column for
soft deletes, but the existing remove-user routes use hard deletes. I followed
the existing convention (hard delete on `user_profiles`, which cascades).

**CommonJS `.js` files for API routes.** The existing codebase uses `.js` with
CommonJS `exports` for all API routes (not `.ts`). I matched this to stay
consistent, even though TypeScript would be preferable.

### Starter Code Fixes

The assignment repo was missing several files and columns that the existing
code references. I created stubs/migrations to get the app running:

- `lib/animation-variants.ts` — framer-motion variants used by dashboard widgets
- `lib/role-management-service.ts` — service used by `PATCH /api/roles/[roleId]`
- `lib/api-demo-guard.ts` — demo mode guard referenced by several routes
- `ALTER TABLE` for `display_order`, `has_completed_onboarding`, `bio`, `skills`,
  `tutorial_completed`, `tutorial_step` — columns the code expects but `schema.sql`
  doesn't create
- Login page fix — swapped `RoleSelectLogin` for `LoginForm` when demo mode is off

## What I'd Improve With More Time

- **Optimistic UI for user removal** — remove the row from the table immediately
  and roll back on error, rather than refetching.
- **Role assignment from the Users tab** — an "Assign role" action in the dropdown
  menu with a role picker dialog.
- **URL-synced tab state** — persist the active tab and search query in the URL
  via `searchParams` so refreshing preserves context.
- **Skeleton loading states** — use the existing `Skeleton` component from
  `components/ui/skeleton.tsx` for table rows during loading.
- **E2E tests** — the project has Vitest configured; I'd add integration tests for
  the API routes (auth, search, pagination edge cases, removal guard rails).
- **Accessibility** — audit keyboard navigation through the inline-rename flow
  and dropdown menus.