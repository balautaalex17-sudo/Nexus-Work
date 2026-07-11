import type { Metadata, Viewport } from "next";
import { Fraunces, Nunito, IBM_Plex_Mono } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-display",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common");
  return {
    title: "Nexus Work",
    description: t("meta.description"),
    applicationName: "Nexus Work",
    // Installed-PWA (iOS) meta: standalone-capable, app title, and a status bar
    // style that suits the light paper background. Paired with the manifest.
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: "Nexus Work",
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
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#fdfcf8",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${fraunces.variable} ${nunito.variable} ${mono.variable}`}>
      <body>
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
          {children}
          <SpeedInsights />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
