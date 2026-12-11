import type { Metadata } from "next";
import { PageIntro, PublicShell } from "@/components/site";
export const metadata: Metadata = { title: "About" };
export default function About() { return <PublicShell><div className="section-wrap narrow"><PageIntro title="About Her English Space"><p>A space to learn, connect and grow.</p></PageIntro><div className="prose"><p>Her English Space brings together English, education and personal growth, with learning opportunities designed to help women communicate, connect and grow.</p><p>Its public program areas include language and communication, English education, and personal and professional development.</p></div></div></PublicShell>; }
