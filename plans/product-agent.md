# Product agent plan

## Goal and scope

Build a mobile-first HerEnglishSpace platform for students, teachers, and admins in this workspace. The Darso repository is a read-only architecture reference. HerEnglishSpace must have its own repository, credentials, database, storage, and deployment.

## First-release features

- Public home, program catalog, program details, teacher profiles, sign-in, help, and contact pages.
- Courses, workshops, and clubs as distinct offering types.
- Google sign-in. New users enter as students; admins invite teachers and assign staff roles.
- Teachers create and manage offerings, schedules, capacity, and profiles. Admin approval is required before publication.
- Students choose an available time and reserve a place instantly if capacity remains. Booking enters `awaiting_payment`; an admin records manual payment confirmation before it becomes `confirmed`.
- Student and teacher dashboards for schedules, bookings, and in-platform messages. Admin dashboard for approvals, users, bookings, and payments.
- Notifications for booking, payment, approval, and message events.

## Core rules

- A booking operation checks capacity atomically and prevents double booking. A reserved place has an explicit expiry policy to be decided before implementation.
- Cancellation, refund, and reschedule policy must be provided by the owner before public launch; the interface must not invent one.
- Teacher and admin access is invitation based. Public users cannot self-assign privileged roles.
- Real conference listings may remain as launch content. Publish only details supported by verified HerEnglishSpace public posts or owner approval. Missing dates, prices, or availability stay unset until supplied.

## Pages and journeys

1. Visitor explores offerings and teachers, selects an available session, signs in with Google, and reserves.
2. Student sees pending payment instructions and status, messages the teacher, and later sees admin-confirmed booking.
3. Teacher prepares an offering and availability, submits it, then manages approved bookings and conversations.
4. Admin invites staff, approves listings, confirms manual payments, and handles exceptions.

## Acceptance criteria

- All three roles can complete their main journeys on a narrow phone viewport.
- Unapproved offerings and private messages are inaccessible to unrelated users.
- Capacity cannot be exceeded under simultaneous reservation attempts.
- Booking and payment status are visible and auditable.
