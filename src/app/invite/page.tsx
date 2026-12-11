import { InvitationAccept } from "@/components/invitation-accept";
import { PageIntro, PublicShell } from "@/components/site";
export default function InvitePage() { return <PublicShell><div className="section-wrap narrow"><PageIntro title="Accept an invitation"><p>Sign in with the Google account invited by an administrator, then enter your invitation token.</p></PageIntro><InvitationAccept /></div></PublicShell>; }
