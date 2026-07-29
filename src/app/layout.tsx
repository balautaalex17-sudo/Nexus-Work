import type { Metadata, Viewport } from "next";
import { Fraunces, Nunito, IBM_Plex_Mono } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";
import { PRELOAD_FONTS } from "@/lib/fontPreload";
import "./globals.css";

// Fraunces + Nunito are VARIABLE fonts on Google Fonts: omitting `weight`
// loads the full variable wght axis in ONE file per style (2 for Fraunces
// normal+italic, 1 for Nunito) instead of one file per weight — cuts the
// shipped font files ~17 → ~5 and lets next/font preload them for LCP.
const fraunces = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "optional",
  preload: false,
});

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "optional",
  preload: false,
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common");
  return {
    title: "Nexas Work",
    description: t("meta.description"),
    applicationName: "Nexas Work",
    // Installed-PWA (iOS) meta: standalone-capable, app title, and a status bar
    // style that suits the light paper background. Paired with the manifest.
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: "Nexas Work",
    },
  };
}

// viewport-fit=cover opts into the full screen on notched devices so the
// env(safe-area-inset-*) padding (globals.css / PaperShell) can take effect;
// themeColor tints the mobile browser/standalone chrome to match the paper bg.
// Pinch-zoom is locked (maximumScale + userScalable) for a native-app feel —
// Android/Samsung Internet respect this; iOS Safari ignores user-scalable by
// design, so it has no effect there.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fdfcf8",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const tCommon = await getTranslations("common");
  return (
    <html lang={locale} className={`${fraunces.variable} ${nunito.variable} ${mono.variable}`}>
      <body>
        {/* Preload only the two normal faces used above the fold. next/font's
            automatic preload would also compete for bandwidth with Fraunces
            italic and both mono weights before the hero can paint. Rendering
            these links as JSX lets React hoist them into the streamed head;
            crossOrigin avoids a duplicate font fetch. */}
        {PRELOAD_FONTS.map((href) => (
          <link
            key={href}
            rel="preload"
            href={href}
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
          />
        ))}
        {/* Disable the browser's scroll restoration before paint so a reload
            always starts at the top (no flash of the previously-scrolled
            position). ScrollTop also calls scrollTo(0,0) as a belt-and-braces. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "if('scrollRestoration' in history){history.scrollRestoration='manual';}",
          }}
        />
        <NextIntlClientProvider>
          <ServiceWorkerRegister />
          <a href="#main-content" className="skip-link">
            {tCommon("skipToContent")}
          </a>
          {children}
          <SpeedInsights />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
