import Link from "next/link";
import { Notice, PageIntro, PublicShell } from "@/components/site";
export default function TeacherProfile() { return <PublicShell><div className="section-wrap narrow"><PageIntro title="Teacher profile" /><Notice title="Profile unavailable"><span>Teacher details will appear here after approval and publication.</span></Notice><Link className="text-link" href="/offerings">Browse programs</Link></div></PublicShell>; }
