import Link from "next/link";
import { PublicShell } from "@/components/site";
import { ProgramAreas } from "@/components/programs";
import { Reveal } from "@/components/reveal";

const ribbon = ["Make space for yourself", "Learn with curiosity", "Speak with confidence", "Grow together"];
const faqs = [
  { q: "What is Her English Space?", a: "A learning space for women focused on English, communication and personal and professional development." },
  { q: "What can I learn?", a: "Explore speaking and writing clubs, English courses, grammar and pronunciation workshops, public speaking and confidence building." },
  { q: "How can I find out about joining?", a: "Visit our Instagram page to ask about upcoming programs, availability and registration." },
];

export default function Home() {
  return (
    <PublicShell>
      <Reveal />
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="eyebrow">A space made for women</div>
            <h1>Find your voice.<br /><em>Grow into you.</em></h1>
            <p>More than learning English. A welcoming space to express yourself, build confidence and connect with women who love to learn.</p>
            <div className="buttons">
              <Link className="button" href="/offerings">Explore programs <span aria-hidden="true">↗</span></Link>
              <Link className="button button-outline" href="/sign-in">Join our community</Link>
            </div>
            <p className="hero-note">Learn at your own pace. Grow with purpose.</p>
          </div>
          <div className="visual">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="photo" src="https://images.pexels.com/photos/3810788/pexels-photo-3810788.jpeg?auto=compress&cs=tinysrgb&w=1400" alt="Women learning together and sharing notes around a table" fetchPriority="high" />
            <svg className="spark" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M50 0Q50 50 100 50Q50 50 50 100Q50 50 0 50Q50 50 50 0Z" /><circle cx="83" cy="17" r="5" /></svg>
            <div className="float"><small>A little reminder</small>Your voice matters.</div>
          </div>
        </div>
        <div className="ribbon" aria-label={ribbon.join(". ")}>
          <div className="ribbon-inner" aria-hidden="true">
            {[0, 1, 2, 3].map(round => (
              <div className="ribbon-group" key={round}>
                {ribbon.map(text => <span key={text}>✳ {text}</span>)}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="programs">
        <div className="wrap">
          <div className="intro reveal">
            <div className="eyebrow">Your learning journey</div>
            <h2>Three ways to <em>grow.</em></h2>
            <p>Explore English, education and personal development through learning experiences designed around you.</p>
          </div>
          <ProgramAreas />
        </div>
      </section>

      <section className="section about" id="about">
        <div className="wrap split">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="about-photo reveal" src="https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1000&q=85" loading="lazy" alt="A woman in a natural outdoor setting" />
          <div className="reveal">
            <div className="eyebrow">More than a classroom</div>
            <h2>A little space.<br /><em>A world of possibility.</em></h2>
            <p>Her English Space brings language, education and personal growth together. It&apos;s a place to practice, discover new perspectives and become more comfortable expressing who you are.</p>
            <div className="values">
              <div><b>01</b> Learn with purpose</div>
              <div><b>02</b> Connect through conversation</div>
              <div><b>03</b> Build confidence, one step at a time</div>
            </div>
            <Link className="button button-outline" href="#join">Find your space ↗</Link>
          </div>
        </div>
      </section>

      <section className="cta" id="join">
        <div className="eyebrow">Your next chapter</div>
        <h2>Make space for <em>you.</em></h2>
        <p>Start a conversation with Her English Space and discover what your next learning journey could look like.</p>
        <a className="button" href="https://www.instagram.com/herenglishspace/" target="_blank" rel="noopener noreferrer">Connect on Instagram ↗</a>
      </section>

      <section className="section" id="help">
        <div className="wrap">
          <div className="intro reveal">
            <div className="eyebrow">A little clarity</div>
            <h2>Good to <em>know.</em></h2>
          </div>
          <div className="home-faq reveal">
            {faqs.map((item) => <details key={item.q}><summary>{item.q}</summary><p>{item.a}</p></details>)}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
