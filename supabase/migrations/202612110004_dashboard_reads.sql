create function public.teacher_sessions() returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_active() or not exists(select 1 from public.profiles where id=auth.uid() and role='teacher') then raise exception 'FORBIDDEN'; end if;
  return query select jsonb_build_object('id',s.id,'offeringId',s.offering_id,'startsAt',s.starts_at,'endsAt',s.ends_at,'timezone',s.timezone,'capacity',s.capacity,'locationOrMethod',s.location_or_method,'status',s.status,'offeringTitle',o.title,
    'availableSeats',greatest(0,s.capacity-(select count(*)::integer from public.bookings b where b.session_id=s.id and (b.status='confirmed' or (b.status='awaiting_payment' and b.expires_at>now())))))
  from public.sessions s join public.offerings o on o.id=s.offering_id where o.teacher_id=auth.uid() order by s.starts_at;
end $$;
create function public.teacher_bookings() returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_active() or not exists(select 1 from public.profiles where id=auth.uid() and role='teacher') then raise exception 'FORBIDDEN'; end if;
  return query select jsonb_build_object('id',b.id,'studentId',b.student_id,'sessionId',b.session_id,'status',b.status,'reservedAt',b.reserved_at,'expiresAt',b.expires_at,'confirmedAt',b.confirmed_at,'offeringTitle',o.title,'startsAt',s.starts_at,'conversationId',c.id)
  from public.bookings b join public.sessions s on s.id=b.session_id join public.offerings o on o.id=s.offering_id left join public.conversations c on c.booking_id=b.id
  where o.teacher_id=auth.uid() order by b.reserved_at desc;
end $$;
create function public.admin_payment_review() returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  return query select jsonb_build_object('id',b.id,'studentId',b.student_id,'studentName',p.display_name,'sessionId',b.session_id,'offeringTitle',o.title,'status',b.status,'reservedAt',b.reserved_at,'expiresAt',b.expires_at,'confirmedAt',b.confirmed_at,'paymentReference',pr.reference,'verifiedAt',pr.verified_at)
  from public.bookings b join public.profiles p on p.id=b.student_id join public.sessions s on s.id=b.session_id join public.offerings o on o.id=s.offering_id
    left join lateral (select reference,verified_at from public.payment_records where booking_id=b.id and status='confirmed' order by verified_at desc limit 1) pr on true
  where b.status in ('awaiting_payment','confirmed') order by b.reserved_at desc limit 200;
end $$;
create function public.my_conversations() returns setof jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_active() then raise exception 'FORBIDDEN'; end if;
  return query select jsonb_build_object('id',c.id,'bookingId',b.id,'bookingStatus',b.status,'offeringTitle',o.title,'studentId',b.student_id,'teacherId',o.teacher_id,'lastMessageAt',(select max(m.created_at) from public.messages m where m.conversation_id=c.id))
  from public.conversations c join public.bookings b on b.id=c.booking_id join public.sessions s on s.id=b.session_id join public.offerings o on o.id=s.offering_id
  where b.student_id=auth.uid() or o.teacher_id=auth.uid() or public.is_admin() order by c.created_at desc limit 200;
end $$;
revoke all on function public.teacher_sessions(),public.teacher_bookings(),public.admin_payment_review(),public.my_conversations() from public,anon;
grant execute on function public.teacher_sessions(),public.teacher_bookings(),public.admin_payment_review(),public.my_conversations() to authenticated;
