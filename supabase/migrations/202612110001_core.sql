create extension if not exists pgcrypto;

create type public.app_role as enum ('student','teacher','admin');
create type public.offering_type as enum ('course','workshop','club');
create type public.offering_status as enum ('draft','submitted','changes_requested','published','archived');
create type public.booking_status as enum ('awaiting_payment','confirmed','expired','cancelled');
create type public.payment_status as enum ('pending','confirmed','rejected');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  google_identity_id text unique,
  display_name text not null,
  avatar_url text,
  role public.app_role not null default 'student',
  status text not null default 'active' check (status in ('active','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.staff_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role public.app_role not null check (role in ('teacher','admin')),
  token_digest text not null unique,
  expires_at timestamptz not null,
  inviter_id uuid not null references public.profiles(id),
  accepted_by uuid references public.profiles(id),
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  check ((accepted_by is null) = (accepted_at is null))
);
create table public.teacher_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  bio text not null default '',
  specialties text[] not null default '{}',
  approved_at timestamptz
);
create table public.offerings (
  id uuid primary key default gen_random_uuid(),
  type public.offering_type not null,
  title text not null check (length(trim(title)) between 1 and 180),
  description text not null default '',
  teacher_id uuid not null references public.profiles(id),
  status public.offering_status not null default 'draft',
  image_url text,
  source_url text,
  verification_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  offering_id uuid not null references public.offerings(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null,
  capacity integer not null check (capacity > 0),
  location_or_method text,
  status text not null default 'scheduled' check (status in ('scheduled','cancelled')),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id),
  session_id uuid not null references public.sessions(id),
  status public.booking_status not null default 'awaiting_payment',
  reserved_at timestamptz not null default now(),
  expires_at timestamptz,
  confirmed_at timestamptz,
  updated_at timestamptz not null default now()
);
create unique index one_active_booking_per_student_session on public.bookings(student_id,session_id)
  where status in ('awaiting_payment','confirmed');
create index bookings_active_session on public.bookings(session_id,status,expires_at);
create table public.payment_records (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id),
  status public.payment_status not null,
  amount_minor bigint check (amount_minor >= 0),
  currency text check (currency ~ '^[A-Z]{3}$'),
  method text,
  reference text,
  verified_by uuid references public.profiles(id),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index one_confirmed_payment_per_booking on public.payment_records(booking_id) where status = 'confirmed';
create unique index unique_payment_reference on public.payment_records(reference) where reference is not null and status = 'confirmed';
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  body text not null check (length(trim(body)) between 1 and 4000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index messages_thread_time on public.messages(conversation_id,created_at);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id),
  event_type text not null,
  linked_id uuid,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid not null,
  summary jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create function public.new_user_profile() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id,display_name,avatar_url)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',new.email,'Student'),new.raw_user_meta_data->>'avatar_url');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.new_user_profile();

create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='admin' and status='active')
$$;
create function public.is_active() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id=auth.uid() and status='active')
$$;

alter table public.profiles enable row level security;
alter table public.staff_invitations enable row level security;
alter table public.teacher_profiles enable row level security;
alter table public.offerings enable row level security;
alter table public.sessions enable row level security;
alter table public.bookings enable row level security;
alter table public.payment_records enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_events enable row level security;
create policy profiles_read on public.profiles for select using (id=auth.uid() or public.is_admin());
create policy teacher_profiles_read on public.teacher_profiles for select using (user_id=auth.uid() or public.is_admin() or approved_at is not null);
create policy offerings_read on public.offerings for select using (status='published' or teacher_id=auth.uid() or public.is_admin());
create policy sessions_read on public.sessions for select using (exists(select 1 from public.offerings o where o.id=offering_id and (o.status='published' or o.teacher_id=auth.uid() or public.is_admin())));
create policy bookings_read on public.bookings for select using (student_id=auth.uid() or public.is_admin() or exists(select 1 from public.sessions s join public.offerings o on o.id=s.offering_id where s.id=session_id and o.teacher_id=auth.uid()));
create policy payments_read on public.payment_records for select using (public.is_admin() or exists(select 1 from public.bookings b where b.id=booking_id and b.student_id=auth.uid()));
create policy conversations_read on public.conversations for select using (public.is_admin() or exists(select 1 from public.bookings b join public.sessions s on s.id=b.session_id join public.offerings o on o.id=s.offering_id where b.id=booking_id and (b.student_id=auth.uid() or o.teacher_id=auth.uid())));
create policy messages_read on public.messages for select using (exists(select 1 from public.conversations c where c.id=conversation_id));
create policy notifications_read on public.notifications for select using (recipient_id=auth.uid());
create policy invitations_admin_read on public.staff_invitations for select using (public.is_admin());
create policy audit_admin_read on public.audit_events for select using (public.is_admin());

create function public.reserve_session(p_session_id uuid, p_hold_minutes integer default 60)
returns public.bookings language plpgsql security definer set search_path = '' as $$
declare v_session public.sessions; v_booking public.bookings; v_count integer;
begin
  if not public.is_active() or not exists(select 1 from public.profiles where id=auth.uid() and role='student') then raise exception 'FORBIDDEN'; end if;
  if p_hold_minutes < 1 or p_hold_minutes > 1440 then raise exception 'VALIDATION'; end if;
  select s.* into v_session from public.sessions s join public.offerings o on o.id=s.offering_id
    where s.id=p_session_id and s.status='scheduled' and s.starts_at>now() and o.status='published' for update of s;
  if not found then raise exception 'NOT_FOUND'; end if;
  update public.bookings set status='expired',updated_at=now() where session_id=p_session_id and status='awaiting_payment' and expires_at<=now();
  if exists(select 1 from public.bookings where session_id=p_session_id and student_id=auth.uid() and status in ('awaiting_payment','confirmed')) then raise exception 'CONFLICT'; end if;
  select count(*) into v_count from public.bookings where session_id=p_session_id and status in ('awaiting_payment','confirmed');
  if v_count>=v_session.capacity then raise exception 'CAPACITY_FULL'; end if;
  insert into public.bookings(student_id,session_id,expires_at) values(auth.uid(),p_session_id,now()+make_interval(mins=>p_hold_minutes)) returning * into v_booking;
  insert into public.conversations(booking_id) values(v_booking.id);
  insert into public.notifications(recipient_id,event_type,linked_id) values(auth.uid(),'booking_reserved',v_booking.id);
  return v_booking;
end $$;

create function public.confirm_payment(p_booking_id uuid,p_reference text,p_amount_minor bigint default null,p_currency text default null,p_method text default null)
returns public.bookings language plpgsql security definer set search_path = '' as $$
declare v_booking public.bookings; v_payment public.payment_records;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if length(trim(coalesce(p_reference,'')))=0 then raise exception 'VALIDATION'; end if;
  select * into v_booking from public.bookings where id=p_booking_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if v_booking.status='confirmed' then
    if exists(select 1 from public.payment_records where booking_id=p_booking_id and reference=p_reference and status='confirmed') then return v_booking; end if;
    raise exception 'CONFLICT';
  end if;
  if v_booking.status<>'awaiting_payment' or v_booking.expires_at<=now() then raise exception 'CONFLICT'; end if;
  insert into public.payment_records(booking_id,status,amount_minor,currency,method,reference,verified_by,verified_at)
    values(p_booking_id,'confirmed',p_amount_minor,p_currency,p_method,trim(p_reference),auth.uid(),now()) returning * into v_payment;
  update public.bookings set status='confirmed',confirmed_at=now(),expires_at=null,updated_at=now() where id=p_booking_id returning * into v_booking;
  insert into public.audit_events(actor_id,action,entity_type,entity_id,summary) values(auth.uid(),'payment_confirmed','booking',p_booking_id,jsonb_build_object('payment_id',v_payment.id,'reference',p_reference));
  insert into public.notifications(recipient_id,event_type,linked_id) values(v_booking.student_id,'payment_confirmed',p_booking_id);
  return v_booking;
end $$;

create function public.send_booking_message(p_conversation_id uuid,p_body text)
returns public.messages language plpgsql security definer set search_path = '' as $$
declare v_message public.messages; v_student uuid; v_teacher uuid;
begin
  if not public.is_active() or length(trim(coalesce(p_body,''))) not between 1 and 4000 then raise exception 'VALIDATION'; end if;
  select b.student_id,o.teacher_id into v_student,v_teacher from public.conversations c join public.bookings b on b.id=c.booking_id join public.sessions s on s.id=b.session_id join public.offerings o on o.id=s.offering_id where c.id=p_conversation_id;
  if not found then raise exception 'NOT_FOUND'; end if;
  if auth.uid()<>v_student and auth.uid()<>v_teacher and not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if (select count(*) from public.messages where sender_id=auth.uid() and created_at>now()-interval '1 minute')>=10 then raise exception 'VALIDATION'; end if;
  insert into public.messages(conversation_id,sender_id,body) values(p_conversation_id,auth.uid(),trim(p_body)) returning * into v_message;
  if auth.uid()=v_student then insert into public.notifications(recipient_id,event_type,linked_id) values(v_teacher,'message',p_conversation_id);
  elsif auth.uid()=v_teacher then insert into public.notifications(recipient_id,event_type,linked_id) values(v_student,'message',p_conversation_id); end if;
  return v_message;
end $$;

create function public.accept_staff_invitation(p_token text) returns public.profiles language plpgsql security definer set search_path = '' as $$
declare v_invitation public.staff_invitations; v_profile public.profiles; v_email text;
begin
  if auth.uid() is null or length(p_token)<32 then raise exception 'FORBIDDEN'; end if;
  select lower(email) into v_email from auth.users where id=auth.uid() and email_confirmed_at is not null;
  select * into v_invitation from public.staff_invitations where token_digest=encode(digest(p_token,'sha256'),'hex') and accepted_at is null and expires_at>now() for update;
  if not found or v_email is null or lower(v_invitation.email)<>v_email then raise exception 'FORBIDDEN'; end if;
  update public.profiles set role=v_invitation.role,updated_at=now() where id=auth.uid() returning * into v_profile;
  update public.staff_invitations set accepted_at=now(),accepted_by=auth.uid() where id=v_invitation.id;
  if v_invitation.role='teacher' then insert into public.teacher_profiles(user_id) values(auth.uid()) on conflict do nothing; end if;
  insert into public.audit_events(actor_id,action,entity_type,entity_id) values(auth.uid(),'invitation_accepted','staff_invitation',v_invitation.id);
  return v_profile;
end $$;

revoke all on function public.reserve_session(uuid,integer),public.confirm_payment(uuid,text,bigint,text,text),public.send_booking_message(uuid,text),public.accept_staff_invitation(text) from public,anon;
grant execute on function public.reserve_session(uuid,integer),public.confirm_payment(uuid,text,bigint,text,text),public.send_booking_message(uuid,text),public.accept_staff_invitation(text) to authenticated;
