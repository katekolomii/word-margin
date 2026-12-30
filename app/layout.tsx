import type { Metadata } from "next";
import { Playfair_Display, Lato, Literata } from "next/font/google";
import { APP_NAME } from "@/lib/brand";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "600"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const lato = Lato({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-lato",
  display: "swap",
});

// Drawn for long reading on screens: passages, transcripts and saved words.
const literata = Literata({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-literata",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: `${APP_NAME} — Home`, template: `%s — ${APP_NAME}` },
  description: "Your personal language-learning space.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${playfair.variable} ${lato.variable} ${literata.variable}`}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
