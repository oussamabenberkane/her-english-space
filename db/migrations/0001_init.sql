-- Her English Space core schema for Neon Postgres.
-- Authorization lives in the API layer (src/server); there is no row-level security.
-- `users` follows the Auth.js adapter column names so Task 7 can attach accounts/sessions to it.

create type app_role as enum ('student','teacher','admin');
create type offering_type as enum ('course','workshop','club');
create type offering_status as enum ('draft','submitted','changes_requested','published','archived');
create type booking_status as enum ('awaiting_payment','confirmed','expired','cancelled');
create type payment_status as enum ('pending','confirmed','rejected');

create table users (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text unique,
  "emailVerified" timestamptz,
  image text
);

create table profiles (
  id uuid primary key references users(id) on delete cascade,
  google_identity_id text unique,
  display_name text not null,
  avatar_url text,
  role app_role not null default 'student',
  status text not null default 'active' check (status in ('active','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table staff_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role app_role not null check (role in ('teacher','admin')),
  token_digest text not null unique,
  expires_at timestamptz not null,
  inviter_id uuid not null references profiles(id),
  accepted_by uuid references profiles(id),
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  check ((accepted_by is null) = (accepted_at is null))
);

create table teacher_profiles (
  user_id uuid primary key references profiles(id) on delete cascade,
  bio text not null default '',
  specialties text[] not null default '{}',
  approved_at timestamptz
);

create table offerings (
  id uuid primary key default gen_random_uuid(),
  type offering_type not null,
  title text not null check (length(trim(title)) between 1 and 180),
  description text not null default '',
  teacher_id uuid not null references profiles(id),
  status offering_status not null default 'draft',
  image_url text,
  source_url text,
  verification_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index offerings_teacher on offerings(teacher_id, created_at desc);
create index offerings_status on offerings(status, created_at);

-- Named class_sessions (not "sessions") so Auth.js's own "sessions" table can exist unchanged.
create table class_sessions (
  id uuid primary key default gen_random_uuid(),
  offering_id uuid not null references offerings(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  timezone text not null,
  capacity integer not null check (capacity > 0),
  location_or_method text,
  status text not null default 'scheduled' check (status in ('scheduled','cancelled')),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index class_sessions_offering on class_sessions(offering_id, starts_at);

create table bookings (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id),
  session_id uuid not null references class_sessions(id),
  status booking_status not null default 'awaiting_payment',
  reserved_at timestamptz not null default now(),
  expires_at timestamptz,
  confirmed_at timestamptz,
  updated_at timestamptz not null default now()
);
create unique index one_active_booking_per_student_session on bookings(student_id, session_id)
  where status in ('awaiting_payment','confirmed');
create index bookings_active_session on bookings(session_id, status, expires_at);
create index bookings_student on bookings(student_id, reserved_at desc);

create table payment_records (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings(id),
  status payment_status not null,
  amount_minor bigint check (amount_minor >= 0),
  currency text check (currency ~ '^[A-Z]{3}$'),
  method text,
  reference text,
  verified_by uuid references profiles(id),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index one_confirmed_payment_per_booking on payment_records(booking_id) where status = 'confirmed';
create unique index unique_payment_reference on payment_records(reference) where reference is not null and status = 'confirmed';

create table conversations (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references bookings(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender_id uuid not null references profiles(id),
  body text not null check (length(trim(body)) between 1 and 4000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index messages_thread_time on messages(conversation_id, created_at);
create index messages_sender_time on messages(sender_id, created_at);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references profiles(id),
  event_type text not null,
  linked_id uuid,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index notifications_recipient on notifications(recipient_id, created_at desc);

create table audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid not null,
  summary jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- A new user always starts as a student. Privileged roles come only from invitations or the bootstrap script.
create function new_user_profile() returns trigger language plpgsql as $$
begin
  insert into profiles(id, display_name, avatar_url)
  values (new.id, coalesce(nullif(trim(new.name), ''), new.email, 'Student'), new.image);
  return new;
end $$;
create trigger on_user_created after insert on users for each row execute function new_user_profile();

-- Booking created -> notify the teacher who owns the session's offering.
create function booking_created_notify_teacher() returns trigger language plpgsql as $$
begin
  insert into notifications(recipient_id, event_type, linked_id)
    select o.teacher_id, 'booking_reserved', new.id
    from class_sessions s join offerings o on o.id = s.offering_id where s.id = new.session_id;
  return new;
end $$;
create trigger booking_created_notification after insert on bookings for each row execute function booking_created_notify_teacher();

-- Booking status -> expired (student + teacher) / confirmed (teacher).
create function booking_status_notify() returns trigger language plpgsql as $$
declare v_teacher uuid;
begin
  if old.status = new.status then return new; end if;
  select o.teacher_id into v_teacher
    from class_sessions s join offerings o on o.id = s.offering_id where s.id = new.session_id;
  if new.status = 'expired' then
    insert into notifications(recipient_id, event_type, linked_id)
      values (new.student_id, 'booking_expired', new.id), (v_teacher, 'booking_expired', new.id);
  elsif new.status = 'confirmed' then
    insert into notifications(recipient_id, event_type, linked_id) values (v_teacher, 'payment_confirmed', new.id);
  end if;
  return new;
end $$;
create trigger booking_status_notification after update of status on bookings for each row execute function booking_status_notify();

-- Invitation accepted -> notify the inviter.
create function invitation_accepted_notify() returns trigger language plpgsql as $$
begin
  if old.accepted_at is null and new.accepted_at is not null then
    insert into notifications(recipient_id, event_type, linked_id) values (new.inviter_id, 'staff_invitation_accepted', new.id);
  end if;
  return new;
end $$;
create trigger invitation_accepted_notification after update of accepted_at on staff_invitations for each row execute function invitation_accepted_notify();
