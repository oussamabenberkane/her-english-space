-- Privileged roles are issued only through invitations or this one-time service-role bootstrap.
create function public.bootstrap_first_admin(p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.role() <> 'service_role' then raise exception 'FORBIDDEN'; end if;
  if exists(select 1 from public.profiles where role='admin') then raise exception 'CONFLICT'; end if;
  if not exists(select 1 from auth.users where id=p_user_id and email_confirmed_at is not null) then raise exception 'VALIDATION'; end if;
  update public.profiles set role='admin',updated_at=now() where id=p_user_id;
  if not found then raise exception 'NOT_FOUND'; end if;
  insert into public.audit_events(actor_id,action,entity_type,entity_id) values(p_user_id,'first_admin_bootstrapped','profile',p_user_id);
end $$;
revoke all on function public.bootstrap_first_admin(uuid) from public,anon,authenticated;
grant execute on function public.bootstrap_first_admin(uuid) to service_role;

create function public.update_offering(p_offering_id uuid,p_title text,p_description text,p_source_url text,p_verification_notes text)
returns public.offerings language plpgsql security definer set search_path = '' as $$
declare v_offering public.offerings;
begin
  if not public.is_active() then raise exception 'FORBIDDEN'; end if;
  if length(trim(coalesce(p_title,''))) not between 1 and 180 or length(coalesce(p_description,''))>10000 then raise exception 'VALIDATION'; end if;
  select * into v_offering from public.offerings where id=p_offering_id and teacher_id=auth.uid() for update;
  if not found then raise exception 'FORBIDDEN'; end if;
  if v_offering.status not in ('draft','changes_requested','published') then raise exception 'CONFLICT'; end if;
  if v_offering.status='published' and exists(select 1 from public.sessions s join public.bookings b on b.session_id=s.id where s.offering_id=p_offering_id and b.status in ('awaiting_payment','confirmed')) then raise exception 'CONFLICT'; end if;
  update public.offerings set title=trim(p_title),description=coalesce(p_description,''),source_url=p_source_url,verification_notes=p_verification_notes,
    status='draft',updated_at=now() where id=p_offering_id returning * into v_offering;
  insert into public.audit_events(actor_id,action,entity_type,entity_id) values(auth.uid(),'offering_edited','offering',p_offering_id);
  return v_offering;
end $$;

create function public.update_session(p_session_id uuid,p_starts_at timestamptz,p_ends_at timestamptz,p_timezone text,p_capacity integer,p_location_or_method text,p_cancel boolean default false)
returns public.sessions language plpgsql security definer set search_path = '' as $$
declare v_session public.sessions; v_offering public.offerings;
begin
  if not public.is_active() then raise exception 'FORBIDDEN'; end if;
  select * into v_session from public.sessions where id=p_session_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  select * into v_offering from public.offerings where id=v_session.offering_id and teacher_id=auth.uid() for update;
  if not found then raise exception 'FORBIDDEN'; end if;
  if v_offering.status not in ('draft','changes_requested') then raise exception 'CONFLICT'; end if;
  if exists(select 1 from public.bookings where session_id=p_session_id and status in ('awaiting_payment','confirmed')) then raise exception 'CONFLICT'; end if;
  if not p_cancel and (p_starts_at<=now() or p_ends_at<=p_starts_at or p_capacity<1 or p_capacity>10000 or length(trim(p_timezone))<3) then raise exception 'VALIDATION'; end if;
  update public.sessions set starts_at=case when p_cancel then starts_at else p_starts_at end,
    ends_at=case when p_cancel then ends_at else p_ends_at end,timezone=case when p_cancel then timezone else trim(p_timezone) end,
    capacity=case when p_cancel then capacity else p_capacity end,location_or_method=case when p_cancel then location_or_method else p_location_or_method end,
    status=case when p_cancel then 'cancelled' else 'scheduled' end where id=p_session_id returning * into v_session;
  insert into public.audit_events(actor_id,action,entity_type,entity_id) values(auth.uid(),case when p_cancel then 'session_cancelled' else 'session_edited' end,'session',p_session_id);
  return v_session;
end $$;

create function public.booking_created_notify_teacher() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications(recipient_id,event_type,linked_id)
    select o.teacher_id,'booking_reserved',new.id from public.sessions s join public.offerings o on o.id=s.offering_id where s.id=new.session_id;
  return new;
end $$;
create trigger booking_created_notification after insert on public.bookings for each row execute function public.booking_created_notify_teacher();

create function public.booking_status_notify() returns trigger language plpgsql security definer set search_path = '' as $$
declare v_teacher uuid;
begin
  if old.status=new.status then return new; end if;
  select o.teacher_id into v_teacher from public.sessions s join public.offerings o on o.id=s.offering_id where s.id=new.session_id;
  if new.status='expired' then
    insert into public.notifications(recipient_id,event_type,linked_id) values(new.student_id,'booking_expired',new.id),(v_teacher,'booking_expired',new.id);
  elsif new.status='confirmed' then
    insert into public.notifications(recipient_id,event_type,linked_id) values(v_teacher,'payment_confirmed',new.id);
  end if;
  return new;
end $$;
create trigger booking_status_notification after update of status on public.bookings for each row execute function public.booking_status_notify();

create function public.invitation_accepted_notify() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.accepted_at is null and new.accepted_at is not null then
    insert into public.notifications(recipient_id,event_type,linked_id) values(new.inviter_id,'staff_invitation_accepted',new.id);
  end if;
  return new;
end $$;
create trigger invitation_accepted_notification after update of accepted_at on public.staff_invitations for each row execute function public.invitation_accepted_notify();

create function public.admin_submissions() returns setof public.offerings language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  return query select * from public.offerings where status='submitted' order by created_at;
end $$;
create function public.mark_notification_read(p_notification_id uuid) returns public.notifications language plpgsql security definer set search_path = '' as $$
declare v_notification public.notifications;
begin
  update public.notifications set read_at=coalesce(read_at,now()) where id=p_notification_id and recipient_id=auth.uid() returning * into v_notification;
  if not found then raise exception 'NOT_FOUND'; end if;
  return v_notification;
end $$;

revoke all on function public.update_offering(uuid,text,text,text,text),public.update_session(uuid,timestamptz,timestamptz,text,integer,text,boolean),public.admin_submissions(),public.mark_notification_read(uuid) from public,anon;
grant execute on function public.update_offering(uuid,text,text,text,text),public.update_session(uuid,timestamptz,timestamptz,text,integer,text,boolean),public.admin_submissions(),public.mark_notification_read(uuid) to authenticated;
