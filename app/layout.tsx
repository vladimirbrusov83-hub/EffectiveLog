import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/nav";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { Analytics } from "@/components/analytics";
import { DbGate } from "@/components/db-gate";
import { InstallGate } from "@/components/install-gate";
import { FirstRun } from "@/components/first-run";
import { THEME_COLOR, THEME_SCRIPT } from "@/lib/theme";
import { WELCOME_SCRIPT } from "@/lib/welcome";

const barlow = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-barlow",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-barlow-condensed",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Effective Log",
  description:
    "A private strength training log that counts effective reps. Your data stays on your phone.",
  authors: [{ name: "Vladimir Brusov" }],
  // The preview a shared link shows (iMessage, WhatsApp, Slack…). The picture
  // is public/og.png, drawn from scripts/og/og.html.
  metadataBase: new URL("https://effective-log.vercel.app"),
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Effective Log",
    title: "Effective Log — count the reps that build muscle",
    description: "A free strength training log. No account — your data stays on your phone.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Effective Log" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Effective Log — count the reps that build muscle",
    description: "A free strength training log. No account — your data stays on your phone.",
    images: ["/og.png"],
  },
  // Home-screen app on iPhone: full screen, no Safari bars. The status bar is
  // translucent, so the page runs up under it — see `.status-bar-shade`.
  appleWebApp: { capable: true, title: "Effective Log", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: THEME_COLOR.dark,
  width: "device-width",
  initialScale: 1,
  // The gym screen is a grid of small number inputs. Pinch-zoom stays available;
  // what this stops is the double-tap zoom that fires when you mean to tick a set.
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${barlow.variable} ${barlowCondensed.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: WELCOME_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        {/* `relative` only, deliberately no z-index: a stacking context here
            would trap every full-screen overlay inside it, and the nav below
            (z-40) would sit on top of pickers and sheets that ask for z-50.
            The grain layer is `fixed; z-index: 0` and still paints underneath,
            because this wrapper comes after it in tree order. */}
        <InstallGate>
          <DbGate>
            <FirstRun>
              <div className="relative">{children}</div>
              <Nav />
            </FirstRun>
          </DbGate>
        </InstallGate>
        {/* Covers the strip under the clock and battery when installed to the
            home screen; zero height in a normal browser tab. */}
        <div aria-hidden className="status-bar-shade" />
        <ServiceWorkerRegister />
        <Analytics />
      </body>
    </html>
  );
}
