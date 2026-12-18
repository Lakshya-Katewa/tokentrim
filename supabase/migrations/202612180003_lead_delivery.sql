begin;
-- Each client submission has a random UUID independent of the public report ID.
-- Only the server can reserve and settle deliveries.
create function public.lead_delivery(p_action text, p_id uuid, p_data jsonb)
returns text language plpgsql security definer
set search_path = ''
set lock_timeout = '1500ms'
as $$
declare
  l public.leads%rowtype;
  d public.deliveries%rowtype;
  purpose text := p_data->>'intent';
  token text := 'tokentrim/report/' || p_id::text;
begin
  if p_action='probe' then return 'leads_v1'; end if;
  if p_id is null or p_action is null then return 'invalid'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(token,42));
  if p_action in ('accepted','retryable','rejected','unknown') then
    if p_action='accepted' and coalesce(length(p_data->>'messageId'),0) not between 1 and 150
      then return 'invalid'; end if;
    update public.deliveries set
      status=case when p_action='accepted' then 'sent' when p_action='unknown' then 'pending' else 'failed' end,
      provider_message_id=case when p_action='accepted' then p_data->>'messageId' end,
      last_error_code=case when p_action<>'accepted' then p_action end
      where idempotency_key=token and status='pending' and last_error_code is null;
    if not found then return 'conflict'; end if;
    return p_action;
  end if;
  if p_action<>'reserve' or purpose is null or purpose not in ('report','callback','price_alert')
     or (purpose<>'report' and (p_data->'consent') is distinct from 'true'::jsonb)
     or (p_data->>'email') is null then return 'invalid'; end if;

  select * into l from public.leads where id=p_id;
  if found then
    if l.report_id is distinct from (p_data->>'reportId')::uuid
      or l.email is distinct from p_data->>'email' or l.intent<>purpose
      or l.company is distinct from p_data->>'company' or l.role is distinct from p_data->>'role'
      or l.spend_band is distinct from p_data->>'spendBand' then return 'conflict'; end if;
    if purpose<>'report' then return 'recorded'; end if;
    select * into strict d from public.deliveries where idempotency_key=token;
    if d.status='sent' then return 'accepted'; end if;
    if d.status='pending' then return 'unknown'; end if;
    if d.last_error_code is distinct from 'retryable' or d.attempts>=3
      or d.created_at<clock_timestamp()-interval '23 hours' then return 'rejected'; end if;
    update public.deliveries set status='pending', attempts=attempts+1,last_error_code=null where id=d.id;
    return 'send';
  end if;

  insert into public.leads(id,report_id,email,company,role,spend_band,intent,consent_at)
    values(p_id,(p_data->>'reportId')::uuid,p_data->>'email',p_data->>'company',
      p_data->>'role',p_data->>'spendBand',purpose,
      case when purpose<>'report' then clock_timestamp() end);
  if purpose<>'report' then return 'recorded'; end if;
  insert into public.deliveries(lead_id,idempotency_key,attempts) values(p_id,token,1);
  return 'send';
end;
$$;
revoke execute on function public.lead_delivery(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.lead_delivery(text,uuid,jsonb) to service_role;
revoke insert on public.leads from service_role;
revoke insert,update on public.deliveries from service_role;
notify pgrst, 'reload schema';
commit;
