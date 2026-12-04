-- Product split (do not mix these surfaces):
--   Home  → public.stories     (ephemeral, expires_at = created + 7 days)
--   Discover → public.forum_posts (durable event posts / reels)
-- Create-story writes ONLY to stories. Create-post writes ONLY to forum_posts.
-- Discover must never query stories; Home must never query forum_posts.

COMMENT ON TABLE public.stories IS
  'Home Stories only. Ephemeral UGC with expires_at. Never shown on Discover.';

COMMENT ON TABLE public.forum_posts IS
  'Discover feed only. Durable posts with media. Never shown in Home Stories.';

-- Undo accidental story→Discover backfill (Home uploads must not appear on Discover).
DELETE FROM public.forum_posts fp
WHERE EXISTS (
  SELECT 1
  FROM unnest(COALESCE(fp.tags, ARRAY[]::text[])) AS t(tag)
  WHERE t.tag LIKE 'backfill:story:%'
);
