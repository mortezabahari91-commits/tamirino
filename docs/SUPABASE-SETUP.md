# Tamirino Supabase Setup Guide (Phase 2)

This guide covers manual provisioning of the Supabase PostgreSQL schema, demo Auth users, demo workshop datasets, and authorization verification.

> **Phase 2 Boundary**: Frontend code remains connected to the Phase 1 mock services during Phase 2. Environment variables documented at the end will be consumed in Phase 3.

---

## 1. Create a Supabase Project

1. Sign in to [https://supabase.com/dashboard](https://supabase.com/dashboard) and select **New Project**.
2. Choose your organization, name the project (for example, `tamirino-dev`), set a strong database password, and select your preferred region.
3. Wait for the database and Auth services to finish provisioning.

---

## 2. Run the Schema & RLS Migration

### Option A — Supabase Dashboard SQL Editor
1. Open **SQL Editor** in your Supabase project dashboard.
2. Copy the complete contents of:
   `supabase/migrations/20261229000100_init_tamirino_schema_and_rls.sql`
3. Paste into a new query and click **Run**.
4. Confirm the query completes with no errors. You should now see `workshops`, `profiles`, and `orders` under **Table Editor** with **RLS enabled** on all three tables.

### Option B — Supabase CLI
If you are using the Supabase CLI linked to your project:

```bash
supabase db push
```

---

## 3. Create Two Demo Auth Users

Do **not** manually insert rows or passwords into `auth.users` via SQL. Create both demo accounts using Supabase Auth:

1. In the Supabase Dashboard, go to **Authentication → Users**.
2. Click **Add user → Create new user**.
3. Create **Workshop A user** (`مرکز تخصصی تعمیرات موبایل پردیس — تهران`):
   - Recommended demo email: `workshop-a@tamirino.example`
   - Password: choose any strong demo password (store it locally in your password manager, never commit it to git).
   - Enable **Auto Confirm User**.
4. Create **Workshop B user** (`تعمیرات موبایل همراه سرویس — کرج`):
   - Recommended demo email: `workshop-b@tamirino.example`
   - Password: choose any strong demo password.
   - Enable **Auto Confirm User**.
5. Copy the **User UID** (UUID) of each newly created user if you used custom email addresses.

---

## 4. Associate Auth User UUIDs & Run the Seed Script

1. Open `supabase/seed.sql`.
2. Check Section 4 (`PROFILE ASSOCIATIONS`):
   - **If you used the recommended demo emails** (`workshop-a@tamirino.example` and `workshop-b@tamirino.example`), `supabase/seed.sql` resolves both `auth.users.id` UUIDs automatically—no edits required.
   - **If you used different email addresses**, paste the two User UIDs from Step 3 into `v_workshop_a_user_id` and `v_workshop_b_user_id` in `supabase/seed.sql` (do not commit personal emails or credentials).
3. Copy and run `supabase/seed.sql` in the **Supabase SQL Editor** (or via `psql`).
4. Confirm the output notices report that both Workshop A and Workshop B profiles were linked.
5. Verify counts in **Table Editor**:
   - `public.workshops`: `2` rows
   - `public.profiles`: `2` rows
   - `public.orders`: `27` rows (`15` for Workshop A, `12` for Workshop B)

`supabase/seed.sql` uses deterministic UUIDs and `ON CONFLICT (id) DO UPDATE`, so it is safe to rerun without duplicating records.

---

## 5. Verify Workshop Isolation & RLS Policies

1. Open `supabase/tests/rls_authorization.sql`.
2. Copy the entire script into the **Supabase SQL Editor** and click **Run** (or run it via `psql`).
3. Confirm all 12 checks emit `PASS` notices and the transaction finishes with `ROLLBACK`:
   - Anonymous (`anon`) access is denied on `workshops`, `profiles`, and `orders`.
   - Workshop A user reads exactly 15 orders; Workshop B user reads exactly 12 orders.
   - Both users can read their own order details and update their own order `status`.
   - Neither user can read or update the other workshop's orders, workshop record, or profile.
   - Users cannot modify `profiles.workshop_id`.
   - Users cannot modify non-status columns on `public.orders`.
   - Invalid status strings are rejected by the `CHECK` constraint.
   - Authenticated users cannot `INSERT` or `DELETE` orders.
   - An authenticated user with no row in `public.profiles` sees zero rows.
4. Because the verification script wraps all operations in `BEGIN ... ROLLBACK`, demo data remains completely unchanged after the run.

---

## 6. Environment Variables for Phase 3

When frontend integration begins in Phase 3, create a local `.env.local` file (already excluded by `.gitignore`) based on `.env.example`:

```dotenv
VITE_SUPABASE_URL="https://YOUR-PROJECT-REF.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="YOUR-SUPABASE-PUBLISHABLE-KEY"
```

Where to find these values in Supabase Dashboard:
- Go to **Project Settings → API** (or **API Keys**).
- Copy the **Project URL** into `VITE_SUPABASE_URL`.
- Copy the **Publishable key** (or legacy `anon` public key if your project has not migrated to publishable keys yet) into `VITE_SUPABASE_PUBLISHABLE_KEY`.

> **Security Reminder**: Never place the Supabase `service_role` / secret key in `.env.local`, `VITE_*` variables, or frontend source code. Only the publishable key is safe for browser exposure because all authorization is enforced by PostgreSQL privileges and RLS.
