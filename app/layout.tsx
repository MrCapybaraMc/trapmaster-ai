import type { Metadata, Viewport } from "next";
import { Cinzel, Geist, Geist_Mono, Nunito, Pixelify_Sans, Press_Start_2P, Silkscreen, VT323 } from "next/font/google";
import SiteText from "../components/SiteText";
import Footer from "../components/Footer";
import Helper from "../components/Helper";
import QuickSearch from "../components/QuickSearch";
import { Suspense, ViewTransition } from "react";
import "./globals.css";
import SiteSettings from "../components/SiteSettings";
import AccountBanGuard from "../components/AccountBanGuard";
import Dripstones from "../components/Dripstones";
import Tracker from "../components/Tracker";
import LaunchGate from "../components/Launch";
import { SITE_URL, pageMeta } from "../lib/site";

// Runs first. Some browsers refuse storage: the site then works, it only forgets.
// A page translator (Chrome on an Arabic phone, for example) moves texts that React
// still wants to remove, which would close the whole page with an error.
const SAFE = `(function(){["localStorage","sessionStorage"].forEach(function(n){try{window[n].getItem("x")}catch(e){var m={};try{Object.defineProperty(window,n,{configurable:true,value:{getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},clear:function(){m={}},key:function(i){return Object.keys(m)[i]||null},get length(){return Object.keys(m).length}}})}catch(f){}}});var p=Node.prototype,r=p.removeChild,b=p.insertBefore;p.removeChild=function(c){return c&&c.parentNode!==this?c:r.call(this,c)};p.insertBefore=function(n,x){return b.call(this,n,x&&x.parentNode!==this?null:x)}})();`;

// Applies the saved look before the first paint, so the page never flashes red.
const BOOT = `try{var d=document.documentElement,l=localStorage,g=function(k){return l.getItem("trapmasters-"+k)};[["theme"],["mode"],["accent"],["font"],["text"],["panels"],["corners"],["motion"],["perf"],["effects","dripstones"],["dripkind"],["drip"],["cobwebs"],["torches"],["vines"],["lanterns"],["snow"],["petals"],["fireflies"],["torchkind"],["travel"],["lava"],["embers"]].forEach(function(k){var v=g(k[0]);if(v)d.dataset[k[1]||k[0]]=v});var v=JSON.parse(g("vars")||"{}");for(var k in v)d.style.setProperty(k,v[k]);if(/TrapMastersApp/.test(navigator.userAgent))d.dataset.app="on";d.dataset.wait="on";setTimeout(function(){delete d.dataset.wait},1500)}catch(e){}`;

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
// The font of the old style. Letters it does not have come from the pixel font above, so no fallback of its own.
const old = Silkscreen({ variable: "--font-old", subsets: ["latin", "latin-ext"], weight: ["400", "700"], preload: false, adjustFontFallback: false });
const gothic = Cinzel({ variable: "--font-gothic", subsets: ["latin", "latin-ext"], preload: false });

export const metadata: Metadata = {
  ...pageMeta("/"),
  metadataBase: SITE_URL,
  // "./" is the address of the page itself, so filters in the address never make a copy.
  alternates: { canonical: "./" },
  twitter: { card: "summary_large_image" },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
};

// Tells search engines who runs the site.
const ABOUT = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": new URL("/#org", SITE_URL), name: "TrapMasters", url: SITE_URL, logo: new URL("/logo-stacked.svg", SITE_URL), sameAs: ["https://discord.gg/YPbJNKRJZp", "https://www.youtube.com/@MrCapybara-s"] },
    { "@type": "WebSite", "@id": new URL("/#site", SITE_URL), name: "TrapMasters", alternateName: ["Trap Masters", "trapmasters.pl"], url: SITE_URL, inLanguage: ["pl", "en"], publisher: { "@id": new URL("/#org", SITE_URL) } },
  ],
}).replace(/</g, "\\u003c");

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0a0506" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pl"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${minecraftFont.variable} ${retro.variable} ${terminal.variable} ${round.variable} ${gothic.variable} ${old.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: SAFE + BOOT }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ABOUT }} />
        <AccountBanGuard><LaunchGate><ViewTransition default="tm-page">{children}</ViewTransition></LaunchGate></AccountBanGuard>
        <Footer />
        <SiteSettings />
        <Helper />
        <QuickSearch />
        <Suspense fallback={null}><SiteText /><Tracker /></Suspense>
        <Dripstones />
      </body>
    </html>
  );
}
