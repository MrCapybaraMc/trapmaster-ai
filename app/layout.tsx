import type { Metadata } from "next";
import { Cinzel, Geist, Geist_Mono, Nunito, Pixelify_Sans, Press_Start_2P, VT323 } from "next/font/google";
import SiteText from "../components/SiteText";
import Footer from "../components/Footer";
import Helper from "../components/Helper";
import QuickSearch from "../components/QuickSearch";
import { Suspense } from "react";
import "./globals.css";
import SiteSettings from "../components/SiteSettings";
import AccountBanGuard from "../components/AccountBanGuard";
import Dripstones from "../components/Dripstones";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

const geistMono = Geist_Mono({
  preload: false,
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// latin-ext carries every Polish letter in the same pixel style.
const minecraftFont = Pixelify_Sans({
  variable: "--font-minecraft",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// Optional faces from Settings; downloaded only when somebody picks one.
const retro = Press_Start_2P({ variable: "--font-retro", subsets: ["latin", "latin-ext"], weight: "400", preload: false });
const terminal = VT323({ variable: "--font-terminal", subsets: ["latin", "latin-ext"], weight: "400", preload: false });
const round = Nunito({ variable: "--font-round", subsets: ["latin", "latin-ext", "cyrillic"], preload: false });
const gothic = Cinzel({ variable: "--font-gothic", subsets: ["latin", "latin-ext"], preload: false });

export const metadata: Metadata = {
  title: "TRAPMASTERS",
  description: "TRAPMASTERS - darmowe trapy i schematy Minecraft",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pl"
      className={`${geistSans.variable} ${geistMono.variable} ${minecraftFont.variable} ${retro.variable} ${terminal.variable} ${round.variable} ${gothic.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AccountBanGuard>{children}</AccountBanGuard>
        <Footer />
        <SiteSettings />
        <Helper />
        <QuickSearch />
        <Suspense fallback={null}><SiteText /></Suspense>
        <Dripstones />
      </body>
    </html>
  );
}
