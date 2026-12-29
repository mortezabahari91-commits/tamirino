# Tamirino Database Architecture (`public` Schema)

This document describes the Supabase PostgreSQL schema, constraints, indexes, triggers, privilege grants, and Row Level Security (RLS) policies defined in `supabase/migrations/20261229000100_init_tamirino_schema_and_rls.sql`.

---

## 1. Entity Relationship Overview

```text
auth.users (Supabase Auth)
   │ 1
   │
   │ 0..1  (profiles.id -> auth.users.id ON DELETE CASCADE)
public.profiles
   │ N
   │
   │ 1     (profiles.workshop_id -> workshops.id ON DELETE RESTRICT)
public.workshops
   │ 1
   │
   │ N     (orders.workshop_id -> workshops.id ON DELETE RESTRICT)
public.orders
```

- Each authenticated user has at most one row in `public.profiles`, belonging to **exactly one** workshop (`workshop_id NOT NULL`).
- A workshop can have **multiple** users in `public.profiles`.
- An authenticated user with **no row** in `public.profiles` has zero visibility into `profiles`, `workshops`, or `orders`.

---

## 2. Tables & Columns

### `public.workshops`

| Column | Type | Nullable | Default | Constraints / Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | No | `gen_random_uuid()` | Primary Key |
| `name` | `text` | No | — | Non-blank (`char_length(btrim(name)) > 0`) |
| `city` | `text` | No | — | Non-blank (`char_length(btrim(city)) > 0`) |
| `address` | `text` | Yes | `NULL` | Optional workshop street address (non-blank if set) |
| `phone` | `text` | Yes | `NULL` | Optional workshop phone preserved as text |
| `created_at` | `timestamptz` | No | `now()` | UTC timestamp; formatted to Jalali in frontend |

### `public.profiles`

| Column | Type | Nullable | Default | Constraints / Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | No | — | Primary Key, FK -> `auth.users(id) ON DELETE CASCADE` |
| `full_name` | `text` | No | — | Non-blank |
| `workshop_id` | `uuid` | No | — | FK -> `public.workshops(id) ON DELETE RESTRICT` |
| `created_at` | `timestamptz` | No | `now()` | UTC timestamp |

> Note: User email continues to live authoritatively in `auth.users` and is exposed in the authenticated session, avoiding duplicate email drift in `public.profiles`.

### `public.orders`

Matches `RepairOrder` in `src/types/models.ts`:

| Column | Type | Nullable | Default | Constraints / Notes |
| --- | --- | --- | --- | --- |
| `id` | `uuid` | No | `gen_random_uuid()` | Primary Key |
| `workshop_id` | `uuid` | No | — | FK -> `public.workshops(id) ON DELETE RESTRICT` |
| `order_number` | `text` | No | — | Non-blank; unique per workshop via `UNIQUE (workshop_id, order_number)` |
| `customer_name` | `text` | No | — | Non-blank |
| `customer_phone` | `text` | No | — | Non-blank; stored as `text` to preserve leading zeros |
| `device_brand` | `text` | No | — | Non-blank |
| `device_model` | `text` | No | — | Non-blank |
| `device_color` | `text` | No | — | Non-blank |
| `device_imei` | `text` | Yes | `NULL` | Preserved as `text` (non-blank if set) |
| `reported_issue` | `text` | No | — | Non-blank |
| `technician_note` | `text` | Yes | `NULL` | Optional internal workshop note |
| `estimated_cost_toman` | `integer` | No | — | Non-negative (`>= 0`), stored in Iranian Toman |
| `status` | `text` | No | `'پذیرش شده'` | `CHECK` restricted to the 5 valid Persian statuses |
| `registered_at` | `timestamptz` | No | `now()` | Stored in UTC; formatted to Jalali in UI |
| `updated_at` | `timestamptz` | No | `now()` | Automatically refreshed by `trg_orders_set_updated_at` on `UPDATE` |

#### Allowed `orders.status` Values
1. `پذیرش شده`
2. `در حال بررسی`
3. `در حال تعمیر`
4. `آماده تحویل`
5. `تحویل شده`

---

## 3. Indexes & Triggers

- `idx_profiles_workshop_id` on `public.profiles (workshop_id)` — fast FK/membership lookup.
- `idx_orders_workshop_registered_at` on `public.orders (workshop_id, registered_at DESC)` — optimizes the default workshop order list sorted newest first.
- `idx_orders_workshop_status` on `public.orders (workshop_id, status)` — optimizes status filter tabs.
- `idx_orders_workshop_customer_phone` on `public.orders (workshop_id, customer_phone)` — speeds up phone searches per workshop.
- `trg_orders_set_updated_at` (`BEFORE UPDATE ON public.orders FOR EACH ROW`) executes `public.set_orders_updated_at()` (`SECURITY INVOKER`, `SET search_path = ''`) and sets `NEW.updated_at := pg_catalog.now()`.

---

## 4. Authorization Model & Privilege Matrix

Workshop isolation is enforced strictly inside PostgreSQL using two independent layers:

1. **SQL Privileges (Least Privilege)**: All privileges on `workshops`, `profiles`, and `orders` are explicitly revoked from `PUBLIC`, `anon`, and `authenticated` before granting the exact minimum permissions.
2. **Row Level Security (RLS)**: Enabled on all three tables. Policies derive workshop membership strictly from `auth.uid()` joined against `public.profiles`—never from client-provided `workshop_id` values or user-editable JWT metadata.

### Table & Column Permission Matrix

| Table | `anon` | `authenticated` | `service_role` / DB Owner |
| --- | --- | --- | --- |
| `public.workshops` | None (all revoked) | `SELECT` only (own workshop via RLS) | Full administrative access |
| `public.profiles` | None (all revoked) | `SELECT` only (own row via RLS) | Full administrative access |
| `public.orders` | None (all revoked) | `SELECT` (own workshop via RLS), `UPDATE (status)` **only** (own workshop via RLS) | Full administrative access |

- **No table-level `UPDATE` on `public.orders`**: Only column-level `GRANT UPDATE (status)` is granted to `authenticated`. Any attempt to update `workshop_id`, `estimated_cost_toman`, `customer_name`, `updated_at`, or any other column fails immediately with `insufficient_privilege` (`42501`).
- **Trigger compatibility**: Because `trg_orders_set_updated_at` mutates `NEW.updated_at` inside a `BEFORE UPDATE` trigger, `updated_at` refreshes automatically when a user updates `status`, without granting direct `UPDATE` privilege on `updated_at`.
- **No `INSERT` or `DELETE` for `authenticated`**: Creating or deleting orders, workshops, or profiles is blocked at both privilege and RLS layers.

### RLS Policies Summary

| Table | Policy Name | Command | Role | Rule |
| --- | --- | --- | --- | --- |
| `public.profiles` | `profiles_select_own` | `SELECT` | `authenticated` | `USING (id = (SELECT auth.uid()))` |
| `public.workshops` | `workshops_select_own` | `SELECT` | `authenticated` | `USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.workshop_id = workshops.id))` |
| `public.orders` | `orders_select_own_workshop` | `SELECT` | `authenticated` | `USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.workshop_id = orders.workshop_id))` |
| `public.orders` | `orders_update_own_workshop_status` | `UPDATE` | `authenticated` | `USING` and `WITH CHECK` both verify `EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.workshop_id = orders.workshop_id)` |

All policies are **non-recursive** (`workshops` and `orders` read `profiles`, while `profiles` checks only `auth.uid()`) and require **no `SECURITY DEFINER` helper functions**.
