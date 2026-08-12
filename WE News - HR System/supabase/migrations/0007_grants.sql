-- ═══════════════════════════════════════════════════════════════════════════
-- 0007_grants.sql
-- Explicit EXECUTE grants for the RPC functions. Supabase's default
-- per-project privilege setup already grants these to `authenticated`, but
-- stating it explicitly here means this schema is self-contained and
-- doesn't silently depend on that default surviving unchanged.
-- ═══════════════════════════════════════════════════════════════════════════

grant execute on function public.rpc_check_in(double precision, double precision, public.attendance_method) to authenticated;
grant execute on function public.rpc_check_out(double precision, double precision, public.attendance_method) to authenticated;
grant execute on function public.rpc_verify_device(text, jsonb) to authenticated;
grant execute on function public.rpc_review_device_bind(uuid, boolean) to authenticated;
grant execute on function public.rpc_review_manual_check(uuid, boolean, text) to authenticated;
grant execute on function public.rpc_review_leave(uuid, boolean, text) to authenticated;
grant execute on function public.rpc_update_live_location(double precision, double precision, numeric) to authenticated;
grant execute on function public.distance_to_office(double precision, double precision, uuid) to authenticated;
grant execute on function public.is_admin() to authenticated;
