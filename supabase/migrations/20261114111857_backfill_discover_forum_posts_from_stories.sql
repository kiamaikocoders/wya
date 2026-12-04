-- Discover reads forum_posts with media only (stories stay on Home).
-- After Discover stopped querying stories, the feed looked empty because
-- forum_posts had almost no rows while stories still held event UGC.
-- Backfill durable Discover posts from stories that have media, without
-- duplicating media_url rows that already exist.

INSERT INTO public.forum_posts (
  user_id,
  event_id,
  title,
  content,
  media_url,
  likes_count,
  comments_count,
  views_count,
  created_at,
  updated_at,
  category,
  location,
  tags,
  is_pinned,
  is_featured,
  moderation_status
)
SELECT
  s.user_id,
  s.event_id,
  COALESCE(
    NULLIF(BTRIM(s.caption), ''),
    CASE
      WHEN e.title IS NOT NULL AND BTRIM(e.title) <> '' THEN 'At ' || LEFT(BTRIM(e.title), 72)
      ELSE 'Post on WYA'
    END
  ) AS title,
  COALESCE(s.caption, '') AS content,
  s.media_url,
  COALESCE(s.likes_count, 0),
  COALESCE(s.comments_count, 0),
  COALESCE(s.views_count, 0),
  s.created_at,
  s.created_at,
  e.category,
  e.location,
  CASE
    WHEN s.event_id IS NOT NULL THEN ARRAY['event:' || s.event_id::text, 'backfill:story:' || s.id::text]
    ELSE ARRAY['backfill:story:' || s.id::text]
  END,
  false,
  false,
  CASE
    WHEN s.moderation_status IN ('pending', 'verified', 'archived') THEN s.moderation_status
    ELSE 'verified'
  END
FROM public.stories s
LEFT JOIN public.events e ON e.id = s.event_id
WHERE s.media_url IS NOT NULL
  AND LENGTH(BTRIM(s.media_url)) > 12
  AND NOT EXISTS (
    SELECT 1
    FROM public.forum_posts fp
    WHERE fp.media_url IS NOT NULL
      AND fp.media_url = s.media_url
  );

-- Ghosts / already-consented legal users need media_consent for UGC INSERT RLS.
UPDATE public.profiles p
SET
  media_consent = true,
  media_consent_version = '2026-03-26',
  media_consent_at = COALESCE(p.media_consent_at, now())
WHERE p.account_status = 'active'
  AND (
    COALESCE(p.is_ghost, false) = true
    OR p.terms_accepted_at IS NOT NULL
    OR p.privacy_accepted_at IS NOT NULL
  )
  AND (
    p.media_consent IS DISTINCT FROM true
    OR p.media_consent_version IS DISTINCT FROM '2026-03-26'
  );
