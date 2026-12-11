import Link from "next/link";
import { Monogram, Wordmark } from "@/components/logo";
import { HeaderNav } from "@/components/header-nav";

export function Brand() {
  return <Link className="brand" href="/" aria-label="Her English Space home"><Monogram className="brand-mark" /><Wordmark /></Link>;
}

export function PublicHeader() {
  return <header className="site-header"><div className="wrap nav"><Brand /><HeaderNav /></div></header>;
}

export function PublicFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div className="footer-brand">
            <Brand />
            <p className="footer-tagline">A space to learn, connect &amp; grow.</p>
            <a className="handle" href="https://www.instagram.com/herenglishspace/" rel="noopener noreferrer" target="_blank">@herenglishspace ↗</a>
          </div>
          <nav className="footer-col" aria-labelledby="footer-explore">
            <h2 id="footer-explore">Explore</h2>
            <ul>
              <li><Link href="/offerings">Language &amp; communication</Link></li>
              <li><Link href="/offerings">English education</Link></li>
              <li><Link href="/offerings">Personal development</Link></li>
            </ul>
          </nav>
          <nav className="footer-col" aria-labelledby="footer-space">
            <h2 id="footer-space">Our space</h2>
            <ul>
              <li><Link href="/about">About us</Link></li>
              <li><Link href="/help">Help</Link></li>
              <li><Link href="/sign-in">Sign in</Link></li>
              <li><Link href="/invite">Have an invitation?</Link></li>
            </ul>
          </nav>
        </div>
        <div className="footer-legal"><p>&copy; {new Date().getFullYear()} Her English Space. All rights reserved.</p></div>
      </div>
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
