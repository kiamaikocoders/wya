-- Allow admins to set account_status = deactivated (matches profiles check constraint).

CREATE OR REPLACE FUNCTION public.admin_set_account_status(
  p_target uuid,
  p_status text,
  p_reason text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_username text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  IF p_target IS NULL OR p_target = auth.uid() THEN
    RAISE EXCEPTION 'invalid target';
  END IF;

  IF p_status NOT IN ('active', 'deactivated', 'suspended', 'banned', 'deleted') THEN
    RAISE EXCEPTION 'invalid status';
  END IF;

  SELECT username INTO target_username FROM public.profiles WHERE id = p_target;
  IF target_username IS NULL THEN
    RAISE EXCEPTION 'user not found';
  END IF;

  IF target_username = 'admin' THEN
    RAISE EXCEPTION 'cannot change primary admin account this way';
  END IF;

  UPDATE public.profiles SET
    account_status = p_status,
    account_status_reason = p_reason,
    account_status_changed_at = now(),
    account_status_changed_by = auth.uid()
  WHERE id = p_target;
END;
$$;
