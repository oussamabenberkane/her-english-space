import Link from "next/link";
import { Monogram, Wordmark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

export function Brand() {
  return <Link className="brand" href="/" aria-label="Her English Space home"><Monogram className="brand-mark" /><Wordmark /></Link>;
}

export function PublicHeader() {
  return <header className="site-header"><div className="header-inner"><Brand /><nav className="desktop-nav" aria-label="Main navigation"><Link href="/offerings">Programs</Link><Link href="/about">About</Link><Link href="/help">Help</Link></nav><div className="header-actions"><ThemeToggle /><Link className="button button-small" href="/sign-in">Sign in</Link></div></div></header>;
}

const programLinks = ["Language and communication", "English education", "Personal and professional development"];

export function PublicFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Brand />
          <p className="footer-tagline">A space to learn, connect &amp; grow.</p>
          <a className="handle" href="https://www.instagram.com/herenglishspace/" rel="noopener noreferrer" target="_blank">@herenglishspace</a>
        </div>
        <nav className="footer-col" aria-labelledby="footer-programs">
          <h2 id="footer-programs">Programs</h2>
          <ul>
            {programLinks.map((label) => <li key={label}><Link href="/#programs">{label}</Link></li>)}
            <li><Link href="/offerings">All programs</Link></li>
          </ul>
        </nav>
        <nav className="footer-col" aria-labelledby="footer-about">
          <h2 id="footer-about">About and help</h2>
          <ul>
            <li><Link href="/about">About Her English Space</Link></li>
            <li><Link href="/help">Help and contact</Link></li>
          </ul>
        </nav>
        <nav className="footer-col" aria-labelledby="footer-account">
          <h2 id="footer-account">Your account</h2>
          <ul>
            <li><Link href="/sign-in">Sign in</Link></li>
            <li><Link href="/invite">Have an invitation?</Link></li>
          </ul>
        </nav>
      </div>
      <div className="footer-legal"><p>&copy; {new Date().getFullYear()} Her English Space. All rights reserved.</p></div>
    </footer>
  );
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  return <div className="page"><a className="skip-link" href="#main-content">Skip to content</a><PublicHeader /><main id="main-content">{children}</main><PublicFooter /></div>;
}

export function PageIntro({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="page-intro"><h1>{title}</h1>{children && <div className="intro-copy">{children}</div>}</div>;
}

export function Notice({ title, children, tone = "plain" }: { title: string; children: React.ReactNode; tone?: "plain" | "alert" }) {
  return <div className={`notice notice-${tone}`} role={tone === "alert" ? "alert" : "status"}><strong>{title}</strong><p>{children}</p></div>;
}
