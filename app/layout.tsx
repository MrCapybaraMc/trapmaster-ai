import type { Metadata } from "next";
import { Geist, Geist_Mono, Silkscreen } from "next/font/google";
import "./globals.css";
import SiteSettings from "../components/SiteSettings";
import AccountBanGuard from "../components/AccountBanGuard";
import Dripstones from "../components/Dripstones";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const minecraftFont = Silkscreen({
  variable: "--font-minecraft",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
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
