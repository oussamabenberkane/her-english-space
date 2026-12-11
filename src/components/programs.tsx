import Link from "next/link";

export const programAreas = [
  { title: "English education", summary: "Structured learning experiences to help you improve your English.", topics: ["Online English courses", "Grammar workshops", "Vocabulary development", "Pronunciation workshops", "Academic and everyday English"] },
  { title: "Language and communication", summary: "Develop your English through interactive experiences.", topics: ["Speaking clubs", "Conversation practice groups", "Writing clubs", "Listening sessions", "Reading clubs"] },
  { title: "Personal and professional development", summary: "Growth beyond language.", topics: ["Public speaking workshops", "Communication skills", "Confidence building", "Leadership and soft skills", "Personal development sessions"] },
] as const;

export function ProgramAreas() {
  return <div className="program-grid">{programAreas.map((area) => <section className="program-area" key={area.title}><h2>{area.title}</h2><p>{area.summary}</p><ul>{area.topics.map((topic) => <li key={topic}>{topic}</li>)}</ul></section>)}</div>;
}

export function NoOfferings() {
  return <div className="empty-list"><h2>No scheduled programs to show yet</h2><p>Explore the learning areas above. Dates, teachers, availability and prices will appear when confirmed programs are published.</p><Link className="text-link" href="/help">Get in touch</Link></div>;
}
