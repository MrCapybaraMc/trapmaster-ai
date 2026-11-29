-- Harden public Data API table grants while preserving the existing RLS policy model.
-- RLS controls rows; these grants remove table-wide privileges that bypass RLS,
-- including TRUNCATE, TRIGGER, REFERENCES and MAINTAIN.

REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

-- Rebuild only ordinary DML privileges that are explicitly represented by RLS policies.
DO $$
DECLARE
  p record;
  target_role text;
BEGIN
  FOR p IN
    SELECT
      pol.schemaname,
      pol.tablename,
      role_item.role_name,
      bool_or(pol.cmd IN ('ALL','SELECT')) AS can_select,
      bool_or(pol.cmd IN ('ALL','INSERT')) AS can_insert,
      bool_or(pol.cmd IN ('ALL','UPDATE')) AS can_update,
      bool_or(pol.cmd IN ('ALL','DELETE')) AS can_delete
    FROM pg_policies pol
    CROSS JOIN LATERAL unnest(pol.roles) AS role_item(role_name)
    WHERE pol.schemaname = 'public'
      AND role_item.role_name IN ('anon','authenticated','public')
    GROUP BY pol.schemaname, pol.tablename, role_item.role_name
  LOOP
    FOR target_role IN
      SELECT unnest(
        CASE WHEN p.role_name = 'public'
          THEN ARRAY['anon','authenticated']::text[]
          ELSE ARRAY[p.role_name]::text[]
        END
      )
    LOOP
      IF p.can_select THEN
        EXECUTE format('GRANT SELECT ON TABLE %I.%I TO %I', p.schemaname, p.tablename, target_role);
      END IF;
      IF p.can_insert THEN
        EXECUTE format('GRANT INSERT ON TABLE %I.%I TO %I', p.schemaname, p.tablename, target_role);
      END IF;
      -- Profile changes are restricted to specific columns below.
      IF p.can_update AND NOT (p.tablename = 'profiles' AND target_role = 'authenticated') THEN
        EXECUTE format('GRANT UPDATE ON TABLE %I.%I TO %I', p.schemaname, p.tablename, target_role);
      END IF;
      IF p.can_delete THEN
        EXECUTE format('GRANT DELETE ON TABLE %I.%I TO %I', p.schemaname, p.tablename, target_role);
      END IF;
    END LOOP;
  END LOOP;
END $$;

-- A user can read their own profile and edit only their display name and avatar.
REVOKE ALL PRIVILEGES ON TABLE public.profiles FROM anon, authenticated;
REVOKE INSERT (user_id,nickname,avatar_url,points,daily_streak,last_daily_claim,created_at,updated_at,last_daily_claim_at),
       UPDATE (user_id,nickname,avatar_url,points,daily_streak,last_daily_claim,created_at,updated_at,last_daily_claim_at),
       REFERENCES (user_id,nickname,avatar_url,points,daily_streak,last_daily_claim,created_at,updated_at,last_daily_claim_at)
ON TABLE public.profiles FROM anon, authenticated;
GRANT SELECT ON TABLE public.profiles TO authenticated;
-- Keep updated_at writable temporarily for compatibility with the currently deployed Beta UI.
GRANT UPDATE (nickname, avatar_url, updated_at) ON TABLE public.profiles TO authenticated;

-- Trigger-only functions are not client RPC endpoints.
REVOKE EXECUTE ON FUNCTION public.tm_enforce_enchant_inventory_limits() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_order_access_period() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.set_order_entitlement_expiry() FROM PUBLIC, anon, authenticated;
