import Link from "next/link";
import { PublicShell } from "@/components/site";
import { ProgramAreas } from "@/components/programs";

export default function Home() {
  return <PublicShell><section className="hero"><div className="hero-inner"><p className="hero-kicker">English · Education · Personal growth</p><h1>A space to learn, <span>connect and grow.</span></h1><p>Learning opportunities designed to help women learn, communicate, connect and grow.</p><Link className="button button-light" href="/offerings">Explore our programs</Link></div><div className="hero-mark" aria-hidden="true">H<span>e</span>S</div></section><section className="section-wrap"><div className="section-heading"><h2>Find your way to learn</h2><p>From English study to conversation and personal development, explore the areas Her English Space shares.</p></div><ProgramAreas /></section><section className="closing-band"><h2>Find your voice.</h2><p>Learn with purpose. Progress with confidence.</p><Link className="button" href="/offerings">See programs</Link></section></PublicShell>;
}
