import Link from "next/link";
import type { Role } from "@/contracts/domain";
import { Brand, Notice } from "@/components/site";

type Area = { label: string; href: string; description: string; emptyTitle: string; emptyBody: string };
const areas: Record<Role, Area[]> = {
  student: [
    { label: "Overview", href: "/student", description: "Your learning space", emptyTitle: "Your learning starts here", emptyBody: "Published programs and your reservations will appear here once booking is available." },
    { label: "Bookings", href: "/student/bookings", description: "Your reservations and payment status", emptyTitle: "No bookings yet", emptyBody: "After you reserve an available session, its status and next steps will appear here." },
    { label: "Messages", href: "/student/messages", description: "Conversations about your programs", emptyTitle: "No conversations yet", emptyBody: "Messages connected to your bookings will appear here." },
    { label: "Notifications", href: "/student/notifications", description: "Updates that matter to you", emptyTitle: "You are all caught up", emptyBody: "Booking, payment and message updates will appear here." },
    { label: "Profile", href: "/student/profile", description: "Your account", emptyTitle: "Profile not loaded", emptyBody: "Sign in to view your account details." },
  ],
  teacher: [
    { label: "Overview", href: "/teacher", description: "Your teaching space", emptyTitle: "Prepare your first program", emptyBody: "Your drafts, submissions, published programs and upcoming sessions will appear here." },
    { label: "Programs", href: "/teacher/programs", description: "Draft and submitted listings", emptyTitle: "No programs yet", emptyBody: "Program creation will be available after teacher access and listing operations are connected." },
    { label: "Sessions", href: "/teacher/sessions", description: "Times and capacity", emptyTitle: "No sessions yet", emptyBody: "Add dates and capacity to an approved program when session management is available." },
    { label: "Bookings", href: "/teacher/bookings", description: "Students in your sessions", emptyTitle: "No bookings yet", emptyBody: "Reservations for your programs will appear here." },
    { label: "Messages", href: "/teacher/messages", description: "Program conversations", emptyTitle: "No conversations yet", emptyBody: "Messages from students in your programs will appear here." },
    { label: "Profile", href: "/teacher/profile", description: "Your public profile", emptyTitle: "Profile not loaded", emptyBody: "Your approved profile details will appear here." },
  ],
  admin: [
    { label: "Overview", href: "/admin", description: "Keep the space moving", emptyTitle: "No items to review", emptyBody: "Listing approvals, payments and invitations will appear here." },
    { label: "Approvals", href: "/admin/approvals", description: "Review teacher submissions", emptyTitle: "No pending listings", emptyBody: "Submitted programs will appear here for approval or requested changes." },
    { label: "Invitations", href: "/admin/invitations", description: "Teacher and staff access", emptyTitle: "No invitations to show", emptyBody: "Invitation management will appear here when connected." },
    { label: "Bookings", href: "/admin/bookings", description: "Reservations and exceptions", emptyTitle: "No bookings to review", emptyBody: "Booking status and exceptions will appear here." },
    { label: "Payments", href: "/admin/payments", description: "Verify manual payments", emptyTitle: "No payments to verify", emptyBody: "Pending payment records will appear here. Confirmation requires a verified reference." },
    { label: "Content", href: "/admin/content", description: "Public site content", emptyTitle: "Content management is not connected", emptyBody: "Approved content editing will appear here." },
  ],
};

export function PortalPage({ role, section }: { role: Role; section?: string }) {
  const navigation = areas[role];
  const current = navigation.find((area) => area.href === `/${role}${section ? `/${section}` : ""}`) ?? navigation[0];
  return <div className="portal"><a className="skip-link" href="#portal-content">Skip to content</a><aside className="portal-sidebar"><Brand /><p className="portal-role">{role === "student" ? "Student space" : role === "teacher" ? "Teacher space" : "Admin space"}</p><nav aria-label={`${role} navigation`}>{navigation.map((area) => <Link key={area.href} href={area.href} aria-current={area.href === current.href ? "page" : undefined}>{area.label}</Link>)}</nav><Link className="back-link" href="/">Visit public site</Link></aside><div className="portal-main"><header className="portal-top"><span>Her English Space</span><Link href="/sign-in">Sign in</Link></header><main id="portal-content"><div className="portal-intro"><h1>{current.label}</h1><p>{current.description}</p></div><Notice title="Account connection pending"><span>Live account data and actions will be available after sign-in and role permissions are connected.</span></Notice><section className="portal-empty"><h2>{current.emptyTitle}</h2><p>{current.emptyBody}</p>{role === "student" && <Link className="button" href="/offerings">Explore programs</Link>}</section></main></div></div>;
}
