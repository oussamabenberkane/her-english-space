import Link from "next/link";
import { PublicShell } from "@/components/site";
export default function NotFound() { return <PublicShell><div className="section-wrap narrow"><h1>Page not found</h1><p>This page may have moved or is not available.</p><Link className="button" href="/">Go home</Link></div></PublicShell>; }
