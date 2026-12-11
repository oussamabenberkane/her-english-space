# Data and backend agent plan

## Architecture

Create an independent HerEnglishSpace application, using Darso's Next.js and Django structure only as a reference. Backend decision: Next.js route handlers and `src/server` on Vercel with Neon Postgres and Auth.js (Google). Select the remaining split during implementation based on the smallest reliable design for role permissions, bookings, messaging, and admin operations. Keep environment files and credentials out of Git.

## Data model

| Entity | Required fields and relationships |
| --- | --- |
| User/profile | Google identity ID, name, avatar, role, status, timestamps |
| Staff invitation | Email, intended role, token digest, expiry, inviter, acceptance |
| Teacher profile | User, public bio, specialties, approval status |
| Offering | Type (course/workshop/club), title, description, teacher, publication status, source references, image |
| Session | Offering, start/end time, timezone, capacity, location or meeting method, status |
| Booking | Student, session, status, reserved/expiry timestamps, unique constraints |
| Payment record | Booking, amount/currency if verified, payment method, reference, admin verifier, status, timestamps |
| Conversation/message | Participants tied to booking or inquiry, sender, body, read timestamps |
| Notification | Recipient, event type, linked record, read timestamp |
| Audit event | Actor, action, entity, before/after summary, timestamp |

## State and permission design

- Offering: draft -> submitted -> approved/published or changes requested; later archived.
- Booking: awaiting_payment -> confirmed, expired, or cancelled. Payment confirmation requires an admin action and audit record.
- Student reads and changes only their own bookings and conversations. Teacher reads bookings and conversations for their own offerings. Admin has explicit oversight permissions.
- Enforce access at the database or API layer, never only in the interface.
- Reservation and capacity decrement happen transactionally. Define expiry duration and cleanup job before release.

## Integration and security

- Configure a new Google OAuth app and authorized redirect URLs for HerEnglishSpace.
- Provision separate database, storage, and deployment. Never copy Darso secrets, user data, or storage objects.
- Validate inputs and uploads; rate-limit sign-in-adjacent and messaging operations; log administrative changes.
- Store source URLs and verification notes alongside imported public listing content.

## Verification

- Exercise role access, invitation acceptance, approval, concurrent booking, reservation expiry, payment confirmation, and message privacy.
- Run schema migrations from a clean database and a production build before release.
