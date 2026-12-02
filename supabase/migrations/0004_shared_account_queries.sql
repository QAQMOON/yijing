-- Keep account balance and AI rate checks accurate across large ledgers and serverless instances.
-- Forward-only migration. Apply after 0003_ai_report_idempotency.sql.

create or replace function public.get_credit_balance(target_user_id uuid)
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(sum(amount), 0)
    from public.credit_ledger
    where user_id = target_user_id;
$$;

revoke all on function public.get_credit_balance(uuid) from public;
revoke all on function public.get_credit_balance(uuid) from anon;
revoke all on function public.get_credit_balance(uuid) from authenticated;
grant execute on function public.get_credit_balance(uuid) to service_role;

create or replace function public.consume_ai_rate_limit(
  target_user_id uuid,
  target_route text,
  short_window_seconds integer,
  short_limit integer,
  daily_window_seconds integer,
  daily_limit integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  now_at timestamptz := clock_timestamp();
  short_count bigint;
  daily_count bigint;
  short_first timestamptz;
  daily_first timestamptz;
  retry_after integer := 0;
begin
  if target_user_id is null then
    raise exception 'missing_user_id';
  end if;
  if coalesce(target_route, '') = ''
    or short_window_seconds is null or short_window_seconds <= 0
    or daily_window_seconds is null or daily_window_seconds <= 0
    or short_limit is null or short_limit <= 0
    or daily_limit is null or daily_limit <= 0 then
    raise exception 'invalid_rate_limit_config';
  end if;

  -- Serialize checks for one user and route so simultaneous requests cannot all pass the same limit.
  perform pg_advisory_xact_lock(hashtext(target_user_id::text), hashtext(target_route));

  delete from public.rate_limit_events
    where user_id = target_user_id
      and route = target_route
      and created_at < now_at - make_interval(secs => daily_window_seconds);

  select count(*), min(created_at)
    into short_count, short_first
    from public.rate_limit_events
    where user_id = target_user_id
      and route = target_route
      and created_at >= now_at - make_interval(secs => short_window_seconds);

  select count(*), min(created_at)
    into daily_count, daily_first
    from public.rate_limit_events
    where user_id = target_user_id
      and route = target_route
      and created_at >= now_at - make_interval(secs => daily_window_seconds);

  if short_count >= short_limit or daily_count >= daily_limit then
    if short_count >= short_limit then
      retry_after := greatest(retry_after, ceil(extract(epoch from short_first + make_interval(secs => short_window_seconds) - now_at))::integer);
    end if;
    if daily_count >= daily_limit then
      retry_after := greatest(retry_after, ceil(extract(epoch from daily_first + make_interval(secs => daily_window_seconds) - now_at))::integer);
    end if;
    return jsonb_build_object(
      'allowed', false,
      'retryAfter', greatest(retry_after, 1),
      'limit', short_limit,
      'remaining', 0,
      'resetAt', ceil(extract(epoch from now_at))::bigint + greatest(retry_after, 1)
    );
  end if;

  insert into public.rate_limit_events (user_id, route, event_key, created_at)
  values (target_user_id, target_route, 'request', now_at);

  return jsonb_build_object(
    'allowed', true,
    'retryAfter', 0,
    'limit', short_limit,
    'remaining', least(short_limit - short_count - 1, daily_limit - daily_count - 1),
    'resetAt', ceil(extract(epoch from now_at + make_interval(secs => short_window_seconds)))::bigint
  );
end;
$$;

revoke all on function public.consume_ai_rate_limit(uuid, text, integer, integer, integer, integer) from public;
revoke all on function public.consume_ai_rate_limit(uuid, text, integer, integer, integer, integer) from anon;
revoke all on function public.consume_ai_rate_limit(uuid, text, integer, integer, integer, integer) from authenticated;
grant execute on function public.consume_ai_rate_limit(uuid, text, integer, integer, integer, integer) to service_role;

create index if not exists ai_reports_user_created_id_idx
  on public.ai_reports (user_id, created_at desc, id desc);

create index if not exists rate_limit_events_user_route_created_idx
  on public.rate_limit_events (user_id, route, created_at desc);
