import type { Metadata } from "next";
import { ProgramAreas } from "@/components/programs";
import { PublishedOfferings } from "@/components/public-offerings";
import { PageIntro, PublicShell } from "@/components/site";
export const metadata: Metadata = { title: "Programs" };
export default function Offerings() { return <PublicShell><div className="section-wrap"><PageIntro title="Explore programs"><p>Courses, workshops and clubs are part of the Her English Space program. Browse the areas below and find published offerings when they are available.</p></PageIntro><ProgramAreas /><PublishedOfferings /></div></PublicShell>; }
