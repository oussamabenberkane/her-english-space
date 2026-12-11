import { notFound } from "next/navigation";
import type { Role } from "@/contracts/domain";
import { PortalPage } from "@/components/portal";
const sections: Record<Role, string[]> = { student: ["bookings", "messages", "notifications", "profile"], teacher: ["programs", "sessions", "bookings", "messages", "profile"], admin: ["approvals", "invitations", "bookings", "payments", "content"] };
export default async function RoleSection({ params }: { params: Promise<{ role: string; section: string }> }) { const { role, section } = await params; if (!(role in sections) || !sections[role as Role].includes(section)) notFound(); return <PortalPage role={role as Role} section={section} />; }
