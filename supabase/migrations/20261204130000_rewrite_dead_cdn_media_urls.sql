-- cdn.wya254.com and cdn.wya254.org have no DNS. The same object keys
-- are publicly readable on the R2 dev hostname.
UPDATE public.events
SET image_url = replace(image_url, 'https://cdn.wya254.com/', 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/')
WHERE image_url LIKE 'https://cdn.wya254.com/%';

UPDATE public.events
SET image_url = replace(image_url, 'https://cdn.wya254.org/', 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/')
WHERE image_url LIKE 'https://cdn.wya254.org/%';

UPDATE public.proposals
SET image_url = replace(image_url, 'https://cdn.wya254.com/', 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/')
WHERE image_url LIKE 'https://cdn.wya254.com/%';

UPDATE public.proposals
SET image_url = replace(image_url, 'https://cdn.wya254.org/', 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/')
WHERE image_url LIKE 'https://cdn.wya254.org/%';

UPDATE public.stories
SET media_url = replace(media_url, 'https://cdn.wya254.com/', 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/')
WHERE media_url LIKE 'https://cdn.wya254.com/%';

UPDATE public.stories
SET media_url = replace(media_url, 'https://cdn.wya254.org/', 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/')
WHERE media_url LIKE 'https://cdn.wya254.org/%';

UPDATE public.forum_posts
SET media_url = replace(media_url, 'https://cdn.wya254.com/', 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/')
WHERE media_url LIKE 'https://cdn.wya254.com/%';

UPDATE public.forum_posts
SET media_url = replace(media_url, 'https://cdn.wya254.org/', 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/')
WHERE media_url LIKE 'https://cdn.wya254.org/%';

UPDATE public.profiles
SET avatar_url = replace(avatar_url, 'https://cdn.wya254.com/', 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/')
WHERE avatar_url LIKE 'https://cdn.wya254.com/%';

UPDATE public.profiles
SET avatar_url = replace(avatar_url, 'https://cdn.wya254.org/', 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/')
WHERE avatar_url LIKE 'https://cdn.wya254.org/%';

UPDATE public.messages
SET attachment_url = replace(attachment_url, 'https://cdn.wya254.com/', 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/')
WHERE attachment_url LIKE 'https://cdn.wya254.com/%';

UPDATE public.messages
SET attachment_url = replace(attachment_url, 'https://cdn.wya254.org/', 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/')
WHERE attachment_url LIKE 'https://cdn.wya254.org/%';

UPDATE public.sponsors
SET logo_url = replace(logo_url, 'https://cdn.wya254.com/', 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/')
WHERE logo_url LIKE 'https://cdn.wya254.com/%';

UPDATE public.sponsors
SET logo_url = replace(logo_url, 'https://cdn.wya254.org/', 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/')
WHERE logo_url LIKE 'https://cdn.wya254.org/%';
