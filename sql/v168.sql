-- v168: lean read of vehicles for Watheeq (no damage/accident photos) - cuts the 23MB pull that overloaded the database
create or replace view public.vehicles_lite with (security_invoker = true) as
select v.id, v.plate_no, (v.data - 'damages' - 'accidents') as data, v.edited_at, v.updated_at, v.deleted_at
from public.vehicles v;
revoke all on public.vehicles_lite from public, anon, authenticated;
grant select on public.vehicles_lite to authenticated;
notify pgrst, 'reload schema';
-- rollback: drop view public.vehicles_lite;  (Watheeq must first go back to reading vehicles)
