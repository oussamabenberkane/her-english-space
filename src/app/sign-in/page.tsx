import type { Metadata } from "next";
import { Notice, PageIntro, PublicShell } from "@/components/site";
export const metadata: Metadata = { title: "Sign in" };
export default function SignIn() { return <PublicShell><div className="section-wrap narrow"><PageIntro title="Sign in"><p>Use your Google account to access your programs and messages.</p></PageIntro><button className="button" type="button" disabled aria-describedby="auth-status">Continue with Google</button><div id="auth-status"><Notice title="Sign-in is being connected"><span>Google sign-in will be available when the separate Her English Space authentication service is configured.</span></Notice></div></div></PublicShell>; }
