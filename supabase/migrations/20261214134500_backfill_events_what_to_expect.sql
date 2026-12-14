-- One-off backfill: copy legacy bullets into what_to_expect (performing_artists first, then tags).

UPDATE public.events
SET what_to_expect = (
  SELECT string_agg('• ' || btrim(x), E'\n' ORDER BY n)
  FROM unnest(performing_artists) WITH ORDINALITY AS u(x, n)
  WHERE btrim(x) <> ''
)
WHERE (what_to_expect IS NULL OR btrim(what_to_expect) = '')
  AND performing_artists IS NOT NULL
  AND cardinality(performing_artists) > 0;

UPDATE public.events
SET what_to_expect = (
  SELECT string_agg('• ' || btrim(x), E'\n' ORDER BY n)
  FROM unnest(tags) WITH ORDINALITY AS u(x, n)
  WHERE btrim(x) <> ''
)
WHERE (what_to_expect IS NULL OR btrim(what_to_expect) = '')
  AND tags IS NOT NULL
  AND cardinality(tags) > 0;