import Link from "next/link";
import { PublicShell } from "@/components/site";
import { ProgramAreas, programAreas } from "@/components/programs";
import { Monogram } from "@/components/logo";

export default function Home() {
  return (
    <PublicShell>
      <section className="band band-paper hero">
       <div className="wrap hero-grid">
        <div className="hero-inner">
          <h1>A space to learn, connect &amp; grow.</h1>
          <p className="hero-lede">Learning opportunities designed to help women learn, communicate, connect and grow.</p>
          <Link className="button" href="/offerings">Explore what we offer</Link>
        </div>
        <aside className="hero-slide" aria-label="Learning areas">
          <Monogram className="slide-mark" />
          <p className="slide-title">Our programs</p>
          <ul>{programAreas.map((area) => <li key={area.title}><Link href="/offerings">{area.title}</Link></li>)}</ul>
          <span className="handle">@herenglishspace</span>
        </aside>
       </div>
      </section>
      <section className="band band-sand" id="programs">
        <div className="wrap">
          <div className="section-heading"><h2>Our programs</h2><p>English, education and personal growth, in three learning areas.</p></div>
          <ProgramAreas />
        </div>
      </section>
      <section className="band band-plum closing-band">
        <div className="wrap">
          <h2>Find your voice.</h2>
          <p>Learn with purpose. Progress with confidence.</p>
          <Link className="button button-light" href="/offerings">See programs</Link>
        </div>
      </section>
    </PublicShell>
  );
}
