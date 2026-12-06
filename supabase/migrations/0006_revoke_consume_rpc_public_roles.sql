-- Revoke execute permissions on consume_credit_and_save_ai_report from anon and authenticated.
-- Supabase default privileges grant EXECUTE on public schema functions to anon and authenticated,
-- so REVOKE FROM PUBLIC alone does not block direct client RPC calls.
-- Forward-only migration. Apply after 0005_fix_report_idempotency_column_ambiguity.sql.

revoke all on function public.consume_credit_and_save_ai_report(
  uuid, text, text, text, text, text, text, text, integer, text, jsonb, jsonb, text, text
) from public;

revoke all on function public.consume_credit_and_save_ai_report(
  uuid, text, text, text, text, text, text, text, integer, text, jsonb, jsonb, text, text
) from anon;

revoke all on function public.consume_credit_and_save_ai_report(
  uuid, text, text, text, text, text, text, text, integer, text, jsonb, jsonb, text, text
) from authenticated;

grant execute on function public.consume_credit_and_save_ai_report(
  uuid, text, text, text, text, text, text, text, integer, text, jsonb, jsonb, text, text
) to service_role;
