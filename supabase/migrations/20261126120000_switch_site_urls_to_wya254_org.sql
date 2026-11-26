-- Point live platform settings at the new .org domain.
UPDATE public.system_settings
SET value = '"https://www.wya254.org"'::jsonb,
    updated_at = now()
WHERE key = 'platform.site_url';

UPDATE public.system_settings
SET value = '"team@wya254.org"'::jsonb,
    updated_at = now()
WHERE key = 'email.from_email';
