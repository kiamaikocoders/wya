-- Persist admin "What to expect" copy on events (separate from performing_artists / tags).
ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS what_to_expect text;

COMMENT ON COLUMN public.events.what_to_expect IS
  'Bullet-style expectations for attendees (admin create-event). Shown on event detail UI.';

-- Snap known Ibiza venue rows to catalog coordinates when location references Ibiza.
UPDATE public.events
SET
  latitude = -1.27993,
  longitude = 36.76991
WHERE location ILIKE '%ibiza%'
  AND (
    latitude IS NULL
    OR longitude IS NULL
    OR latitude NOT BETWEEN -1.29 AND -1.27
    OR longitude NOT BETWEEN 36.75 AND 36.79
  );