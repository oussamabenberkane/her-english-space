# Frontend and design agent plan

## Direction

Use a mobile-first interface informed by the verified HerEnglishSpace public posts: pale pink backgrounds, deep plum accents, expressive serif text, and bold sans-serif headings. Develop a distinct visual system rather than copying Darso's blue and lime palette. Use the `frontend-design` skill during implementation. English leads the interface.

## Page plan

| Area | Screens |
| --- | --- |
| Public | Home, offerings index, offering detail, teacher profile, about, help/contact |
| Student | Dashboard, availability selection, booking status, messages, notifications, profile |
| Teacher | Dashboard, listing editor, session/availability manager, bookings, messages, profile |
| Admin | Dashboard, listing review, invitations/users, booking and payment review, content management |

## Interaction details

- Show offering type, verified description, teacher, schedule, capacity, and payment status in clear language.
- Availability selection must reflect live capacity and show a clear result if a slot fills during booking.
- Empty, loading, error, and pending-approval states are designed for every key screen.
- Dashboard navigation is practical on small screens and usable by keyboard.
- Message threads identify the associated booking or offering.
- Manual payment instructions and prices appear only when owner-approved details exist.

## Accessibility and quality

- Meet WCAG 2.2 AA targets for contrast, focus, labels, touch targets, and status messages.
- Use responsive layouts, optimized imagery, and restrained motion that respects reduced-motion settings.
- Check key journeys at mobile and desktop widths, then run build and meaningful automated tests.
