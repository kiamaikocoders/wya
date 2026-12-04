-- Discover needs durable forum_posts to scroll. Home Stories stay in public.stories.
-- Seed Discover ONLY from ghost-authored UGC (demo/event content), never from
-- real-user Home story uploads (those remain ephemeral on Home only).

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
  ARRAY[
    'channel:discover',
    'seed:ghost',
    CASE
      WHEN s.event_id IS NOT NULL THEN 'event:' || s.event_id::text
      ELSE 'event:none'
    END
  ],
  false,
  false,
  'verified'
FROM public.stories s
JOIN public.profiles p ON p.id = s.user_id
LEFT JOIN public.events e ON e.id = s.event_id
WHERE COALESCE(p.is_ghost, false) = true
  AND s.media_url IS NOT NULL
  AND LENGTH(BTRIM(s.media_url)) > 12
  AND NOT EXISTS (
    SELECT 1
    FROM public.forum_posts fp
    WHERE fp.media_url IS NOT NULL
      AND fp.media_url = s.media_url
  );
