import Link from "next/link";

export function Brand() {
  return <Link className="brand" href="/" aria-label="Her English Space home"><span>HER</span><em>english</em><span>SPACE</span></Link>;
}

export function PublicHeader() {
  return <header className="site-header"><div className="header-inner"><Brand /><nav className="desktop-nav" aria-label="Main navigation"><Link href="/offerings">Explore programs</Link><Link href="/about">About</Link><Link href="/help">Help</Link></nav><Link className="button button-small" href="/sign-in">Sign in</Link></div></header>;
}

export function PublicFooter() {
  return <footer className="site-footer"><div className="footer-inner"><Brand /><p>A space to learn, connect and grow.</p><nav aria-label="Footer navigation"><Link href="/offerings">Programs</Link><Link href="/about">About</Link><Link href="/help">Help and contact</Link></nav></div></footer>;
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  return <><a className="skip-link" href="#main-content">Skip to content</a><PublicHeader /><main id="main-content">{children}</main><PublicFooter /></>;
}

export function PageIntro({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="page-intro"><h1>{title}</h1>{children && <div className="intro-copy">{children}</div>}</div>;
}

export function Notice({ title, children, tone = "plain" }: { title: string; children: React.ReactNode; tone?: "plain" | "alert" }) {
  return <div className={`notice notice-${tone}`} role={tone === "alert" ? "alert" : "status"}><strong>{title}</strong><p>{children}</p></div>;
}
