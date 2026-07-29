-- Candidate recordings are uploaded and read exclusively by authenticated
-- server actions through the service-role client. Removing direct client
-- policies prevents a signed-in user from bypassing the action's 10 MB limit
-- and AI quota while preserving all application behavior.

drop policy if exists "speaking_rec_owner_read" on storage.objects;
drop policy if exists "speaking_rec_owner_insert" on storage.objects;
drop policy if exists "speaking_rec_owner_delete" on storage.objects;
