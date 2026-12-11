import type { Metadata } from "next";
import "@/styles/site.css";

export const metadata: Metadata = {
  title: { default: "Her English Space", template: "%s | Her English Space" },
  description: "A space to learn, connect and grow through English, education and personal growth.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
