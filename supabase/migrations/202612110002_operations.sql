create function public.create_offering(p_type public.offering_type,p_title text,p_description text default '',p_source_url text default null,p_verification_notes text default null)
returns public.offerings language plpgsql security definer set search_path = '' as $$
declare v_offering public.offerings;
begin
  if not public.is_active() or not exists(select 1 from public.profiles where id=auth.uid() and role='teacher') then raise exception 'FORBIDDEN'; end if;
  if length(trim(coalesce(p_title,''))) not between 1 and 180 then raise exception 'VALIDATION'; end if;
  insert into public.offerings(type,title,description,teacher_id,source_url,verification_notes)
    values(p_type,trim(p_title),coalesce(p_description,''),auth.uid(),p_source_url,p_verification_notes) returning * into v_offering;
  return v_offering;
end $$;
create function public.submit_offering(p_offering_id uuid) returns public.offerings language plpgsql security definer set search_path = '' as $$
declare v_offering public.offerings;
begin
  update public.offerings set status='submitted',updated_at=now() where id=p_offering_id and teacher_id=auth.uid() and status in ('draft','changes_requested') returning * into v_offering;
  if not found then raise exception 'FORBIDDEN'; end if;
  insert into public.audit_events(actor_id,action,entity_type,entity_id) values(auth.uid(),'offering_submitted','offering',p_offering_id);
  return v_offering;
end $$;
create function public.review_offering(p_offering_id uuid,p_approve boolean) returns public.offerings language plpgsql security definer set search_path = '' as $$
declare v_offering public.offerings;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  update public.offerings set status=case when p_approve then 'published'::public.offering_status else 'changes_requested'::public.offering_status end,updated_at=now()
    where id=p_offering_id and status='submitted' returning * into v_offering;
  if not found then raise exception 'CONFLICT'; end if;
  insert into public.audit_events(actor_id,action,entity_type,entity_id) values(auth.uid(),case when p_approve then 'offering_published' else 'offering_changes_requested' end,'offering',p_offering_id);
  insert into public.notifications(recipient_id,event_type,linked_id) values(v_offering.teacher_id,case when p_approve then 'offering_published' else 'offering_changes_requested' end,p_offering_id);
  return v_offering;
end $$;
create function public.create_staff_invitation(p_email text,p_role public.app_role,p_token text,p_expires_at timestamptz)
returns public.staff_invitations language plpgsql security definer set search_path = '' as $$
declare v_invitation public.staff_invitations;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if p_role not in ('teacher','admin') or p_email !~* '^[^@ ]+@[^@ ]+\.[^@ ]+$' or length(p_token)<32 or p_expires_at<=now() or p_expires_at>now()+interval '30 days' then raise exception 'VALIDATION'; end if;
  insert into public.staff_invitations(email,role,token_digest,expires_at,inviter_id)
    values(lower(trim(p_email)),p_role,encode(digest(p_token,'sha256'),'hex'),p_expires_at,auth.uid()) returning * into v_invitation;
  insert into public.audit_events(actor_id,action,entity_type,entity_id) values(auth.uid(),'staff_invited','staff_invitation',v_invitation.id);
  return v_invitation;
end $$;
create function public.expire_reservations() returns integer language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  if auth.role()<>'service_role' and not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  update public.bookings set status='expired',updated_at=now() where status='awaiting_payment' and expires_at<=now();
  get diagnostics v_count = row_count;
  return v_count;
end $$;
create function public.list_public_sessions(p_offering_id uuid) returns table(id uuid,offering_id uuid,starts_at timestamptz,ends_at timestamptz,timezone text,capacity integer,available_seats integer,location_or_method text)
language sql stable security definer set search_path = '' as $$
  select s.id,s.offering_id,s.starts_at,s.ends_at,s.timezone,s.capacity,
    greatest(0,s.capacity-(select count(*)::integer from public.bookings b where b.session_id=s.id and (b.status='confirmed' or (b.status='awaiting_payment' and b.expires_at>now())))),s.location_or_method
  from public.sessions s join public.offerings o on o.id=s.offering_id
  where s.offering_id=p_offering_id and s.status='scheduled' and s.starts_at>now() and o.status='published' order by s.starts_at
$$;
create function public.list_public_offerings() returns setof jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id',o.id,'type',o.type,'title',o.title,'description',o.description,'status',o.status,'imageUrl',o.image_url,
    'teacher',jsonb_build_object('id',p.id,'displayName',p.display_name,'avatarUrl',p.avatar_url,'role',p.role))
  from public.offerings o join public.profiles p on p.id=o.teacher_id where o.status='published' and p.status='active' order by o.created_at desc
$$;
create function public.thread_messages(p_conversation_id uuid) returns setof public.messages language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_active() or not exists(
    select 1 from public.conversations c join public.bookings b on b.id=c.booking_id join public.sessions s on s.id=b.session_id join public.offerings o on o.id=s.offering_id
    where c.id=p_conversation_id and (b.student_id=auth.uid() or o.teacher_id=auth.uid() or public.is_admin())
  ) then raise exception 'FORBIDDEN'; end if;
  return query select * from public.messages where conversation_id=p_conversation_id order by created_at;
end $$;
create function public.current_profile() returns public.profiles language plpgsql stable security definer set search_path = '' as $$
declare v_profile public.profiles;
begin
  select * into v_profile from public.profiles where id=auth.uid();
  if not found then raise exception 'UNAUTHENTICATED'; end if;
  return v_profile;
end $$;
create function public.create_session(p_offering_id uuid,p_starts_at timestamptz,p_ends_at timestamptz,p_timezone text,p_capacity integer,p_location_or_method text default null)
returns public.sessions language plpgsql security definer set search_path = '' as $$
declare v_session public.sessions;
begin
  if not public.is_active() or not exists(select 1 from public.offerings where id=p_offering_id and teacher_id=auth.uid() and status in ('draft','changes_requested')) then raise exception 'FORBIDDEN'; end if;
  if p_starts_at<=now() or p_ends_at<=p_starts_at or p_capacity<1 or p_capacity>10000 or length(trim(p_timezone))<3 then raise exception 'VALIDATION'; end if;
  insert into public.sessions(offering_id,starts_at,ends_at,timezone,capacity,location_or_method)
    values(p_offering_id,p_starts_at,p_ends_at,trim(p_timezone),p_capacity,p_location_or_method) returning * into v_session;
  return v_session;
end $$;
revoke all on function public.create_offering(public.offering_type,text,text,text,text),public.submit_offering(uuid),public.review_offering(uuid,boolean),public.create_staff_invitation(text,public.app_role,text,timestamptz),public.expire_reservations(),public.list_public_sessions(uuid),public.list_public_offerings(),public.thread_messages(uuid) from public,anon;
grant execute on function public.create_offering(public.offering_type,text,text,text,text),public.submit_offering(uuid),public.review_offering(uuid,boolean),public.create_staff_invitation(text,public.app_role,text,timestamptz),public.expire_reservations(),public.thread_messages(uuid) to authenticated;
grant execute on function public.list_public_sessions(uuid) to anon,authenticated;
grant execute on function public.list_public_offerings() to anon,authenticated;
revoke all on function public.current_profile(),public.create_session(uuid,timestamptz,timestamptz,text,integer,text) from public,anon;
grant execute on function public.current_profile(),public.create_session(uuid,timestamptz,timestamptz,text,integer,text) to authenticated;
