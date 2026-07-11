-- 0049: drop the broad SELECT policies that let clients LIST the three public
-- shared-content buckets (leveled-content, listening-audio, speaking-media).
-- Flagged by Supabase security lint `public_bucket_allows_listing` (2026-07-11).
--
-- Why this is safe (verified live before applying):
--  * All three buckets are `public = true`; objects are served via
--    /storage/v1/object/public/<bucket>/<key>, which does NOT consult
--    storage.objects RLS. Dropping the SELECT policy cannot break URL serving
--    (probed: same object URLs return 200 before and after).
--  * The broad SELECT policy only powered the REST list/enumeration API,
--    letting any client enumerate every object key in the bucket.
--  * The app performs NO RLS-gated storage reads on these buckets: zero
--    getPublicUrl / .list() / createSignedUrl calls anywhere in src/; all
--    reads are content-hash public-URL string construction, and all writes
--    go through the service-role admin client (bypasses RLS).
--  * The private speaking-recordings bucket keeps its owner-scoped policies
--    (unchanged by this migration).
--
-- Post-apply probe: `set local role anon|authenticated` →
-- `select count(*) from storage.objects where bucket_id in (...)` = 0 rows.

drop policy if exists "leveled_content_public_read" on storage.objects;
drop policy if exists "listening_audio_public_read" on storage.objects;
drop policy if exists "speaking_media_public_read" on storage.objects;
