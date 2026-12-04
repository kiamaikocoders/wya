-- cdn.wya254.org is connected to the wya-media bucket and serving objects.
UPDATE public.events
SET image_url = replace(image_url, 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/', 'https://cdn.wya254.org/')
WHERE image_url LIKE 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/%';

UPDATE public.events
SET image_url = replace(image_url, 'https://cdn.wya254.com/', 'https://cdn.wya254.org/')
WHERE image_url LIKE 'https://cdn.wya254.com/%';

UPDATE public.proposals
SET image_url = replace(image_url, 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/', 'https://cdn.wya254.org/')
WHERE image_url LIKE 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/%';

UPDATE public.proposals
SET image_url = replace(image_url, 'https://cdn.wya254.com/', 'https://cdn.wya254.org/')
WHERE image_url LIKE 'https://cdn.wya254.com/%';

UPDATE public.stories
SET media_url = replace(media_url, 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/', 'https://cdn.wya254.org/')
WHERE media_url LIKE 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/%';

UPDATE public.stories
SET media_url = replace(media_url, 'https://cdn.wya254.com/', 'https://cdn.wya254.org/')
WHERE media_url LIKE 'https://cdn.wya254.com/%';

UPDATE public.forum_posts
SET media_url = replace(media_url, 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/', 'https://cdn.wya254.org/')
WHERE media_url LIKE 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/%';

UPDATE public.forum_posts
SET media_url = replace(media_url, 'https://cdn.wya254.com/', 'https://cdn.wya254.org/')
WHERE media_url LIKE 'https://cdn.wya254.com/%';

UPDATE public.profiles
SET avatar_url = replace(avatar_url, 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/', 'https://cdn.wya254.org/')
WHERE avatar_url LIKE 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/%';

UPDATE public.profiles
SET avatar_url = replace(avatar_url, 'https://cdn.wya254.com/', 'https://cdn.wya254.org/')
WHERE avatar_url LIKE 'https://cdn.wya254.com/%';

UPDATE public.messages
SET attachment_url = replace(attachment_url, 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/', 'https://cdn.wya254.org/')
WHERE attachment_url LIKE 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/%';

UPDATE public.messages
SET attachment_url = replace(attachment_url, 'https://cdn.wya254.com/', 'https://cdn.wya254.org/')
WHERE attachment_url LIKE 'https://cdn.wya254.com/%';

UPDATE public.sponsors
SET logo_url = replace(logo_url, 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/', 'https://cdn.wya254.org/')
WHERE logo_url LIKE 'https://pub-877c858c39d64af79922f2d0de7096b3.r2.dev/%';

UPDATE public.sponsors
SET logo_url = replace(logo_url, 'https://cdn.wya254.com/', 'https://cdn.wya254.org/')
WHERE logo_url LIKE 'https://cdn.wya254.com/%';
