import Link from "next/link";
import { Monogram } from "@/components/logo";

// Order and wording follow the public Instagram program carousel (see content/verified/ledger.md).
export const programAreas = [
  { title: "Language and communication", summary: "Develop your English through interactive and engaging experiences.", topics: ["Speaking clubs", "Conversation practice groups", "Writing clubs", "Listening sessions", "Reading clubs"], closing: "Express yourself. Find your voice." },
  { title: "English education", summary: "Structured learning experiences designed to help you improve your English.", topics: ["Online English courses", "Grammar workshops", "Vocabulary development", "Pronunciation workshops", "Academic and everyday English"], closing: "Learn with purpose. Progress with confidence." },
  { title: "Personal and professional development", summary: "Because growth goes beyond language.", topics: ["Public speaking workshops", "Communication skills", "Confidence building", "Leadership and soft skills", "Personal development sessions"], closing: "Build confidence. Discover your potential." },
] as const;

export function ProgramAreas() {
  return <div className="program-grid">{programAreas.map((area) => <section className="program-area" key={area.title}><h2>{area.title}</h2><p className="program-summary">{area.summary}</p><ul>{area.topics.map((topic) => <li key={topic}>{topic}</li>)}</ul><p className="program-closing">{area.closing}</p><div className="slide-foot"><Monogram className="slide-mark" /><span className="handle">@herenglishspace</span></div></section>)}</div>;
}

export function NoOfferings() {
  return <div className="empty-list"><h2>No scheduled programs to show yet</h2><p>Explore the learning areas above. Dates, teachers, availability and prices will appear when confirmed programs are published.</p><Link className="text-link" href="/help">Get in touch</Link></div>;
}
