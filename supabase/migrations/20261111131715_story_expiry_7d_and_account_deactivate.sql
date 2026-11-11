-- Stories: Instagram-style expiry window = 7 days (was 24h default).
-- Account: real self-serve deactivate / reactivate (keep auth + username).

-- ─── Stories: 7-day expiry ───────────────────────────────────────────────────

ALTER TABLE public.stories
  ALTER COLUMN expires_at SET DEFAULT (now() + interval '7 days');

-- Align existing rows to created_at + 7 days so feed policy matches product.
UPDATE public.stories
SET expires_at = created_at + interval '7 days'
WHERE created_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_stories_status_expires_at
  ON public.stories (status, expires_at DESC);

-- ─── Profiles: allow deactivated status ──────────────────────────────────────

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_account_status_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_account_status_check
  CHECK (account_status IN ('active', 'deactivated', 'suspended', 'banned', 'deleted'));

-- Allow self-service active <-> deactivated; admins still control all other transitions.
CREATE OR REPLACE FUNCTION public.prevent_profile_account_status_user_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
    IF auth.uid() IS NOT NULL
       AND auth.uid() = NEW.id
       AND (
         (OLD.account_status = 'active' AND NEW.account_status = 'deactivated')
         OR (OLD.account_status = 'deactivated' AND NEW.account_status = 'active')
       ) THEN
      RETURN NEW;
    END IF;

    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only administrators can change account_status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Self-serve deactivate (bypasses RLS; trigger allows active -> deactivated).
CREATE OR REPLACE FUNCTION public.deactivate_own_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  UPDATE public.profiles
  SET
    account_status = 'deactivated',
    account_status_reason = 'User deactivated their account',
    account_status_changed_at = now(),
    account_status_changed_by = auth.uid()
  WHERE id = auth.uid()
    AND account_status = 'active';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Account cannot be deactivated from its current status';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.deactivate_own_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.deactivate_own_account() TO authenticated;

-- Self-serve reactivate after login.
CREATE OR REPLACE FUNCTION public.reactivate_own_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  UPDATE public.profiles
  SET
    account_status = 'active',
    account_status_reason = 'User reactivated their account',
    account_status_changed_at = now(),
    account_status_changed_by = auth.uid()
  WHERE id = auth.uid()
    AND account_status = 'deactivated';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Account is not deactivated';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.reactivate_own_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reactivate_own_account() TO authenticated;
