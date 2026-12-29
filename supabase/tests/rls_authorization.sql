-- ============================================================================
-- Tamirino (تعمیرینو) — Phase 2 RLS & Authorization Verification Suite
--
-- Prerequisites:
--   1. Migration supabase/migrations/20261229000100_init_tamirino_schema_and_rls.sql
--      has been applied.
--   2. Two demo Auth users have been created in Supabase Auth and linked via
--      supabase/seed.sql.
--
-- Safety & Isolation:
--   - Executes inside BEGIN ... ROLLBACK so all mutations are undone and
--     demo data is completely restored upon completion.
--   - Switches into real PostgreSQL roles (`anon` and `authenticated`) with
--     simulated Supabase JWT claims rather than testing as database owner.
--   - Raises an exception immediately if any authorization check fails.
-- ============================================================================

BEGIN;

DO $$
DECLARE
  v_workshop_a_id constant uuid := '11111111-1111-4111-8111-111111111101';
  v_workshop_b_id constant uuid := '22222222-2222-4222-8222-222222222202';
  v_order_a1_id   constant uuid := 'a0000000-0000-4000-8000-000000000001';
  v_order_b1_id   constant uuid := 'b0000000-0000-4000-8000-000000000001';
  v_orphan_uid    constant uuid := '99999999-9999-4999-8999-999999999999';

  v_user_a_id uuid;
  v_user_b_id uuid;
  v_count integer;
  v_row_count integer;
  v_order_number text;
  v_prev_updated_at timestamptz;
  v_new_updated_at timestamptz;
  v_new_status text;
  v_denied boolean;
BEGIN
  -- --------------------------------------------------------------------------
  -- Pre-flight: Look up linked demo user UUIDs (owner context, read-only)
  -- --------------------------------------------------------------------------
  SELECT id INTO v_user_a_id
  FROM public.profiles
  WHERE workshop_id = v_workshop_a_id
  ORDER BY created_at ASC
  LIMIT 1;

  SELECT id INTO v_user_b_id
  FROM public.profiles
  WHERE workshop_id = v_workshop_b_id
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_user_a_id IS NULL OR v_user_b_id IS NULL THEN
    RAISE EXCEPTION
      'Pre-flight failed: Demo profiles for Workshop A (%) and Workshop B (%) must exist in public.profiles. Create both demo Auth users and run supabase/seed.sql first.',
      v_workshop_a_id,
      v_workshop_b_id;
  END IF;

  IF v_user_a_id = v_user_b_id THEN
    RAISE EXCEPTION 'Pre-flight failed: Workshop A and Workshop B must be linked to two distinct Auth users.';
  END IF;

  -- ==========================================================================
  -- TEST 1: Anonymous access returns no application data
  -- ==========================================================================
  SET LOCAL ROLE anon;
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claim.role', 'anon', true);
  PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);

  v_denied := false;
  BEGIN
    PERFORM count(*) FROM public.orders;
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'FAIL [1a]: anon role was allowed to SELECT from public.orders.';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM count(*) FROM public.workshops;
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'FAIL [1b]: anon role was allowed to SELECT from public.workshops.';
  END IF;

  v_denied := false;
  BEGIN
    PERFORM count(*) FROM public.profiles;
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'FAIL [1c]: anon role was allowed to SELECT from public.profiles.';
  END IF;

  RAISE NOTICE 'PASS [1]: Anonymous role has zero access to orders, workshops, and profiles.';

  RESET ROLE;

  -- ==========================================================================
  -- CONTEXT: Workshop A Authenticated User
  -- ==========================================================================
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_user_a_id::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_user_a_id::text, 'role', 'authenticated')::text,
    true
  );

  IF auth.uid() IS DISTINCT FROM v_user_a_id THEN
    RAISE EXCEPTION 'Setup error: auth.uid() (%) did not resolve to Workshop A user (%).', auth.uid(), v_user_a_id;
  END IF;

  -- TEST 2: Workshop A user accesses exactly 15 orders (and 1 workshop, 1 profile)
  SELECT count(*) INTO v_count FROM public.orders;
  IF v_count <> 15 THEN
    RAISE EXCEPTION 'FAIL [2a]: Workshop A user expected 15 orders, got %.', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.workshops;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [2b]: Workshop A user expected 1 workshop, got %.', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.profiles;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [2c]: Workshop A user expected 1 profile, got %.', v_count;
  END IF;

  RAISE NOTICE 'PASS [2]: Workshop A user accesses exactly 15 orders, 1 workshop, and 1 own profile.';

  -- TEST 4 (Workshop A): Can read own workshop order details
  SELECT order_number, updated_at
  INTO v_order_number, v_prev_updated_at
  FROM public.orders
  WHERE id = v_order_a1_id;

  IF v_order_number IS DISTINCT FROM 'TMR-1405-1042' THEN
    RAISE EXCEPTION 'FAIL [4a]: Workshop A user could not read own order details for %.', v_order_a1_id;
  END IF;

  RAISE NOTICE 'PASS [4a]: Workshop A user read own order details (%).', v_order_number;

  -- TEST 5 (Workshop A): Can update own order status and trigger refreshes updated_at
  UPDATE public.orders
  SET status = 'آماده تحویل'
  WHERE id = v_order_a1_id;

  GET DIAGNOSTICS v_row_count = ROW_COUNT;
  IF v_row_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [5a]: Workshop A user expected 1 updated row, got %.', v_row_count;
  END IF;

  SELECT status, updated_at
  INTO v_new_status, v_new_updated_at
  FROM public.orders
  WHERE id = v_order_a1_id;

  IF v_new_status IS DISTINCT FROM 'آماده تحویل' OR v_new_updated_at < v_prev_updated_at THEN
    RAISE EXCEPTION 'FAIL [5a]: Workshop A status update or updated_at trigger did not behave as expected.';
  END IF;

  RAISE NOTICE 'PASS [5a]: Workshop A user updated own order status to "%" and updated_at refreshed.', v_new_status;

  -- TEST 6 (Workshop A): Cannot read Workshop B's orders, workshop, or profile
  SELECT count(*) INTO v_count
  FROM public.orders
  WHERE id = v_order_b1_id OR workshop_id = v_workshop_b_id;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [6a]: Workshop A user could read % order(s) belonging to Workshop B.', v_count;
  END IF;

  SELECT count(*) INTO v_count
  FROM public.workshops
  WHERE id = v_workshop_b_id;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [6b]: Workshop A user could read Workshop B record.';
  END IF;

  SELECT count(*) INTO v_count
  FROM public.profiles
  WHERE id = v_user_b_id;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [6c]: Workshop A user could read Workshop B user profile.';
  END IF;

  RAISE NOTICE 'PASS [6a]: Workshop A user cannot read Workshop B orders, workshop, or profile.';

  -- TEST 7 (Workshop A): Cannot update Workshop B's orders
  UPDATE public.orders
  SET status = 'تحویل شده'
  WHERE id = v_order_b1_id;

  GET DIAGNOSTICS v_row_count = ROW_COUNT;
  IF v_row_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [7a]: Workshop A user updated % row(s) belonging to Workshop B.', v_row_count;
  END IF;

  RAISE NOTICE 'PASS [7a]: Workshop A user cannot update Workshop B orders (0 rows affected).';

  -- TEST 8: Users cannot modify their workshop assignment
  v_denied := false;
  BEGIN
    UPDATE public.profiles
    SET workshop_id = v_workshop_b_id
    WHERE id = v_user_a_id;
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'FAIL [8]: Workshop A user was not blocked from modifying profiles.workshop_id.';
  END IF;

  RAISE NOTICE 'PASS [8]: Users are blocked from modifying their workshop membership in public.profiles.';

  -- TEST 9: Users cannot change non-status order fields
  v_denied := false;
  BEGIN
    UPDATE public.orders
    SET estimated_cost_toman = 100
    WHERE id = v_order_a1_id;
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'FAIL [9a]: User was allowed to update estimated_cost_toman.';
  END IF;

  v_denied := false;
  BEGIN
    UPDATE public.orders
    SET workshop_id = v_workshop_b_id
    WHERE id = v_order_a1_id;
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'FAIL [9b]: User was allowed to update orders.workshop_id.';
  END IF;

  v_denied := false;
  BEGIN
    UPDATE public.orders
    SET customer_name = 'تغییر غیرمجاز'
    WHERE id = v_order_a1_id;
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'FAIL [9c]: User was allowed to update orders.customer_name.';
  END IF;

  v_denied := false;
  BEGIN
    UPDATE public.orders
    SET updated_at = '2020-01-01T00:00:00Z'
    WHERE id = v_order_a1_id;
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'FAIL [9d]: User was allowed to directly update orders.updated_at.';
  END IF;

  RAISE NOTICE 'PASS [9]: Users are blocked from updating non-status order columns (cost, workshop_id, customer_name, updated_at).';

  -- TEST 10: Invalid status values are rejected by CHECK constraint
  v_denied := false;
  BEGIN
    UPDATE public.orders
    SET status = 'وضعیت نامعتبر'
    WHERE id = v_order_a1_id;
  EXCEPTION WHEN check_violation THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'FAIL [10]: Invalid status value was not rejected by CHECK constraint.';
  END IF;

  RAISE NOTICE 'PASS [10]: Invalid order status values are rejected.';

  -- TEST 11: Users cannot insert or delete orders
  v_denied := false;
  BEGIN
    INSERT INTO public.orders (
      workshop_id,
      order_number,
      customer_name,
      customer_phone,
      device_brand,
      device_model,
      device_color,
      reported_issue,
      estimated_cost_toman,
      status
    )
    VALUES (
      v_workshop_a_id,
      'TMR-UNAUTHORIZED-9999',
      'مشتری آزمایشی',
      '09120000000',
      'Apple',
      'iPhone 15',
      'مشکی',
      'تست درج غیرمجاز',
      1000000,
      'پذیرش شده'
    );
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'FAIL [11a]: Authenticated user was allowed to INSERT into public.orders.';
  END IF;

  v_denied := false;
  BEGIN
    DELETE FROM public.orders
    WHERE id = v_order_a1_id;
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := true;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'FAIL [11b]: Authenticated user was allowed to DELETE from public.orders.';
  END IF;

  RAISE NOTICE 'PASS [11]: Authenticated users are blocked from inserting and deleting orders.';

  RESET ROLE;

  -- ==========================================================================
  -- CONTEXT: Workshop B Authenticated User
  -- ==========================================================================
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_user_b_id::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_user_b_id::text, 'role', 'authenticated')::text,
    true
  );

  IF auth.uid() IS DISTINCT FROM v_user_b_id THEN
    RAISE EXCEPTION 'Setup error: auth.uid() (%) did not resolve to Workshop B user (%).', auth.uid(), v_user_b_id;
  END IF;

  -- TEST 3: Workshop B user accesses exactly 12 orders (and 1 workshop, 1 profile)
  SELECT count(*) INTO v_count FROM public.orders;
  IF v_count <> 12 THEN
    RAISE EXCEPTION 'FAIL [3a]: Workshop B user expected 12 orders, got %.', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.workshops;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [3b]: Workshop B user expected 1 workshop, got %.', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.profiles;
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [3c]: Workshop B user expected 1 profile, got %.', v_count;
  END IF;

  RAISE NOTICE 'PASS [3]: Workshop B user accesses exactly 12 orders, 1 workshop, and 1 own profile.';

  -- TEST 4 (Workshop B): Can read own workshop order details
  SELECT order_number INTO v_order_number
  FROM public.orders
  WHERE id = v_order_b1_id;

  IF v_order_number IS DISTINCT FROM 'HSR-1405-2012' THEN
    RAISE EXCEPTION 'FAIL [4b]: Workshop B user could not read own order details for %.', v_order_b1_id;
  END IF;

  RAISE NOTICE 'PASS [4b]: Workshop B user read own order details (%).', v_order_number;

  -- TEST 5 (Workshop B): Can update own order status
  UPDATE public.orders
  SET status = 'آماده تحویل'
  WHERE id = v_order_b1_id;

  GET DIAGNOSTICS v_row_count = ROW_COUNT;
  IF v_row_count <> 1 THEN
    RAISE EXCEPTION 'FAIL [5b]: Workshop B user expected 1 updated row, got %.', v_row_count;
  END IF;

  RAISE NOTICE 'PASS [5b]: Workshop B user updated own order status successfully.';

  -- TEST 6 (Workshop B): Cannot read Workshop A's orders, workshop, or profile
  SELECT count(*) INTO v_count
  FROM public.orders
  WHERE id = v_order_a1_id OR workshop_id = v_workshop_a_id;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [6d]: Workshop B user could read % order(s) belonging to Workshop A.', v_count;
  END IF;

  SELECT count(*) INTO v_count
  FROM public.workshops
  WHERE id = v_workshop_a_id;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [6e]: Workshop B user could read Workshop A record.';
  END IF;

  RAISE NOTICE 'PASS [6b]: Workshop B user cannot read Workshop A orders or workshop.';

  -- TEST 7 (Workshop B): Cannot update Workshop A's orders
  UPDATE public.orders
  SET status = 'تحویل شده'
  WHERE id = v_order_a1_id;

  GET DIAGNOSTICS v_row_count = ROW_COUNT;
  IF v_row_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [7b]: Workshop B user updated % row(s) belonging to Workshop A.', v_row_count;
  END IF;

  RAISE NOTICE 'PASS [7b]: Workshop B user cannot update Workshop A orders (0 rows affected).';

  RESET ROLE;

  -- ==========================================================================
  -- BONUS TEST 12: Authenticated user with NO assigned profile receives zero data
  -- ==========================================================================
  SET LOCAL ROLE authenticated;
  PERFORM set_config('request.jwt.claim.sub', v_orphan_uid::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_orphan_uid::text, 'role', 'authenticated')::text,
    true
  );

  SELECT count(*) INTO v_count FROM public.profiles;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [12a]: Unassigned user received % profile(s).', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.workshops;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [12b]: Unassigned user received % workshop(s).', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.orders;
  IF v_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [12c]: Unassigned user received % order(s).', v_count;
  END IF;

  UPDATE public.orders SET status = 'تحویل شده' WHERE id = v_order_a1_id;
  GET DIAGNOSTICS v_row_count = ROW_COUNT;
  IF v_row_count <> 0 THEN
    RAISE EXCEPTION 'FAIL [12d]: Unassigned user updated % order(s).', v_row_count;
  END IF;

  RAISE NOTICE 'PASS [12]: Authenticated user with no assigned profile receives zero application data.';

  RESET ROLE;
  RAISE NOTICE 'ALL AUTHORIZATION CHECKS PASSED. Rolling back transaction to restore demo data.';
END;
$$;

ROLLBACK;
