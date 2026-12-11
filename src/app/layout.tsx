import type { Metadata, Viewport } from "next";
import { DM_Sans, Instrument_Serif } from "next/font/google";
import "@/styles/site.css";
import { Loader } from "@/components/loader";
import { INTRO_KEY } from "@/components/logo";
import { themeGuard } from "@/components/theme";

const sans = DM_Sans({ subsets: ["latin"], variable: "--nf-sans", display: "swap" });
const display = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--nf-display", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Her English Space", template: "%s | Her English Space" },
  description: "A space to learn, connect and grow through English, education and personal growth.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf7f2" },
    { media: "(prefers-color-scheme: dark)", color: "#211a20" },
  ],
  colorScheme: "light dark",
};

// Runs before first paint so returning visitors never see the intro flash.
const introGuard = `try{if(sessionStorage.getItem("${INTRO_KEY}")==="1")document.documentElement.classList.add("intro-seen")}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeGuard + introGuard }} /></head>
      <body><Loader />{children}</body>
    </html>
  );
}
