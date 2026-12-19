-- Apply after the three initial migrations while writes are drained.
-- Only the lock scopes and rate-event cleanup change. Preserve the AI ledger.
begin;
create or replace function public.reserve_usage(
  p_action text, p_ip_hash text, p_request_id uuid,
  p_recipient_hash text default null, p_model text default null
) returns text
language plpgsql volatile security definer
set search_path = ''
set lock_timeout = '1500ms'
as $$
declare
  stamp timestamptz;
  ip_limit integer;
  spent bigint;
begin
  if p_action='probe' then return 'gate_v2'; end if;
  if p_action is null or p_action not in ('intake','reports','leads')
     or p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' or p_request_id is null
     or (p_action='leads' and (p_recipient_hash is null or p_recipient_hash !~ '^[0-9a-f]{64}$'))
     or (p_action='intake' and p_model is distinct from 'gemini-3.1-flash-lite')
     or current_setting('transaction_isolation') <> 'read committed'
  then return 'invalid'; end if;

  -- AI and leads each have a global limit. Reports have only a per-network limit.
  -- The two-integer key space is separate from delivery locks. Hash collisions
  -- can serialize unrelated reports but never combine their quota counts.
  if p_action='intake' then
    perform pg_catalog.pg_advisory_xact_lock(842716301);
  elsif p_action='leads' then
    perform pg_catalog.pg_advisory_xact_lock(842716302);
  else
    perform pg_catalog.pg_advisory_xact_lock(842716303,pg_catalog.hashtext(p_ip_hash));
  end if;
  stamp := clock_timestamp();
  -- Expire rate events only. Retain request IDs to reject replay, even after timeout.
  -- Bound request work even after an idle period. Counts below ignore expired
  -- rows independently of how many expired rows are left to collect.
  with expired as (
    select ctid from public.quota_buckets where expires_at <= stamp
      order by expires_at limit 64 for update skip locked
  )
  delete from public.quota_buckets q using expired e where q.ctid=e.ctid;
  ip_limit := case when p_action='reports' then 30 else 3 end;
  if (select count(*) from public.quota_buckets where action=p_action
      and subject_hash=p_ip_hash and window_start>stamp-interval '10 minutes') >= ip_limit
  then return 'rate'; end if;

  if p_action='intake' then
    if exists (select 1 from tokentrim_private.ai_reservations where request_id=p_request_id)
    then return 'duplicate'; end if;
    if (select count(*) from public.quota_buckets where action='intake'
        and subject_hash=p_ip_hash and expires_at>stamp) >= 6
    then return 'rate'; end if;
    -- 24h rolling includes every reservation today UTC, plus 5min execution overlap.
    select coalesce(sum(micro_usd),0) into spent
      from tokentrim_private.ai_reservations
      where reserved_at>stamp-interval '24 hours 5 minutes';
    if spent+370000>4500000 then return 'budget'; end if;
    insert into tokentrim_private.ai_reservations values(p_request_id,stamp,p_model,370000);
  elsif p_action='leads' then
    if (select count(*) from public.quota_buckets where action='recipient'
        and subject_hash=p_recipient_hash and expires_at>stamp) >= 3
       or (select count(*) from public.quota_buckets where action='leads' and expires_at>stamp) >= 90
    then return 'rate'; end if;
    insert into public.quota_buckets values('recipient',p_recipient_hash,stamp,stamp+interval '1 hour',1);
  end if;
  insert into public.quota_buckets values(p_action,p_ip_hash,stamp,
    stamp+case when p_action='reports' then interval '10 minutes' else interval '24 hours' end,1);
  return 'allowed';
end;
$$;
revoke execute on function public.reserve_usage(text,text,uuid,text,text) from public, anon, authenticated;
grant execute on function public.reserve_usage(text,text,uuid,text,text) to service_role;
notify pgrst, 'reload schema';
commit;
