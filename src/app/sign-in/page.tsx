import type { Metadata } from "next";
import { PageIntro, PublicShell } from "@/components/site";
import { GoogleSignIn } from "@/components/sign-in";
export const metadata: Metadata = { title: "Sign in" };
export default async function SignIn({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) { const { returnTo } = await searchParams; return <PublicShell><div className="section-wrap narrow"><PageIntro title="Sign in"><p>Use your Google account to access your programs and messages.</p></PageIntro><GoogleSignIn returnTo={returnTo} /></div></PublicShell>; }
