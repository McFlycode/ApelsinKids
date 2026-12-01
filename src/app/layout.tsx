import type { Metadata, Viewport } from "next";
import { Onest, Pacifico, Unbounded } from "next/font/google";
import { site } from "@/data/site";
import "./globals.css";

// Unbounded — заголовки и крупные цифры, Onest — текст и интерфейс, Pacifico — рукописные акценты.
const unbounded = Unbounded({
  subsets: ["latin", "cyrillic"],
  variable: "--font-unbounded",
  display: "swap",
});

const onest = Onest({
  subsets: ["latin", "cyrillic"],
  variable: "--font-onest",
  display: "swap",
});

const pacifico = Pacifico({
  subsets: ["latin", "cyrillic"],
  weight: "400",
  variable: "--font-pacifico",
  display: "swap",
});

export const metadata: Metadata = {
  title: site.title,
  description: site.description,
  openGraph: {
    title: site.title,
    description: site.description,
    locale: "ru_RU",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a353d",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" className={`${unbounded.variable} ${onest.variable} ${pacifico.variable}`}>
      <body>{children}</body>
    </html>
  );
}
