-- Allow DM presence labels (Active now / Last seen) for any authenticated reader.
GRANT SELECT (last_seen_at) ON public.profiles TO anon, authenticated;
