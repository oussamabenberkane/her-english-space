import type { Metadata } from "next";
import { Notice, PageIntro, PublicShell } from "@/components/site";
import { GoogleSignIn } from "@/components/sign-in";
import { safeReturnTo } from "@/components/return-to";
export const metadata: Metadata = { title: "Sign in" };
export default async function SignIn({ searchParams }: { searchParams: Promise<{ returnTo?: string; error?: string }> }) { const { returnTo, error } = await searchParams; return <PublicShell><div className="section-wrap narrow"><PageIntro title="Sign in"><p>Use your Google account to access your programs and messages.</p></PageIntro>{error && <Notice title="Sign-in did not complete" tone="alert">{error === "AccessDenied" ? "Google did not confirm a verified email for this account, so it cannot be used here." : "Google sign-in could not be completed. Please try again."}</Notice>}<GoogleSignIn returnTo={safeReturnTo(returnTo)} /></div></PublicShell>; }
