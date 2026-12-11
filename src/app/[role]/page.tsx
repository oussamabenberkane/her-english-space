import { notFound } from "next/navigation";
import type { Role } from "@/contracts/domain";
import { PortalPage } from "@/components/portal";
const roles = ["student", "teacher", "admin"];
export default async function RoleHome({ params }: { params: Promise<{ role: string }> }) { const { role } = await params; if (!roles.includes(role)) notFound(); return <PortalPage role={role as Role} />; }
