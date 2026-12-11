import Link from "next/link";

// Order and wording follow the public Instagram program carousel (see content/verified/ledger.md).
export const programAreas = [
  { title: "Language and communication", summary: "Develop your English through interactive and engaging experiences.", topics: ["Speaking clubs", "Conversation practice groups", "Writing clubs", "Listening sessions", "Reading clubs"], closing: "Express yourself. Find your voice." },
  { title: "English education", summary: "Structured learning experiences designed to help you improve your English.", topics: ["Online English courses", "Grammar workshops", "Vocabulary development", "Pronunciation workshops", "Academic and everyday English"], closing: "Learn with purpose. Progress with confidence." },
  { title: "Personal and professional development", summary: "Because growth goes beyond language.", topics: ["Public speaking workshops", "Communication skills", "Confidence building", "Leadership and soft skills", "Personal development sessions"], closing: "Build confidence. Discover your potential." },
] as const;

const programArt: string[][] = [
  ["M12 15h44a10 10 0 0 1 10 10v15a10 10 0 0 1-10 10H34L20 62V50h-8A10 10 0 0 1 2 40V25a10 10 0 0 1 10-10Z", "M17 30h34M17 38h23M75 35h8a10 10 0 0 1 10 10v14a10 10 0 0 1-10 10h-3v12L64 69H47"],
  ["M48 24Q28 10 8 18v54q20-8 40 6 20-14 40-6V18Q68 10 48 24v54M18 32l19 3M18 43l19 3M59 35l19-3M59 46l19-3"],
  ["M48 87V38M48 61Q12 59 12 28q35 0 36 33M48 48Q48 12 81 8q4 35-33 40M28 87h40", "M78 58v16M70 66h16"],
];

export function ProgramAreas() {
  return (
    <div className="programs">
      {programAreas.map((area, index) => (
        <article className="program reveal" key={area.title}>
          <div className="program-art">
            <span className="number">{String(index + 1).padStart(2, "0")}</span>
            <svg viewBox="0 0 96 96" aria-hidden="true">{programArt[index].map((d) => <path key={d} d={d} />)}</svg>
          </div>
          <h3>{area.title}</h3>
          <p className="program-summary">{area.summary}</p>
          <ul>{area.topics.map((topic) => <li key={topic}>{topic}</li>)}</ul>
          <p className="closing">{area.closing}</p>
        </article>
      ))}
    </div>
  );
}

export function NoOfferings() {
  return <div className="empty-list"><h2>No scheduled programs to show yet</h2><p>Explore the learning areas above. Dates, teachers, availability and prices will appear when confirmed programs are published.</p><Link className="text-link" href="/help">Get in touch</Link></div>;
}
