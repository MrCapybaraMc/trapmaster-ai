import type { Metadata } from "next";
import { Geist, Geist_Mono, Pixelify_Sans } from "next/font/google";
import "./globals.css";
import SiteSettings from "../components/SiteSettings";
import AccountBanGuard from "../components/AccountBanGuard";
import Dripstones from "../components/Dripstones";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

const geistMono = Geist_Mono({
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
      className={`${geistSans.variable} ${geistMono.variable} ${minecraftFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AccountBanGuard>{children}</AccountBanGuard>
        <SiteSettings />
        <Dripstones />
      </body>
    </html>
  );
}
