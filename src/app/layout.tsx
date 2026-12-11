import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import "@/styles/site.css";
import { Loader } from "@/components/loader";
import { INTRO_KEY } from "@/components/logo";
import { themeGuard } from "@/components/theme";

const heading = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-heading", display: "swap" });
const body = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-body", display: "swap" });
const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Her English Space", template: "%s | Her English Space" },
  description: "A space to learn, connect and grow through English, education and personal growth.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#7a0049" },
    { media: "(prefers-color-scheme: dark)", color: "#150a11" },
  ],
  colorScheme: "light dark",
};

// Runs before first paint so returning visitors never see the intro flash.
const introGuard = `try{if(sessionStorage.getItem("${INTRO_KEY}")==="1")document.documentElement.classList.add("intro-seen")}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable} ${display.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeGuard + introGuard }} /></head>
      <body><Loader />{children}</body>
    </html>
  );
}
