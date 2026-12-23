import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

// App UI fonts
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
// Invitation design fonts (shared by the editor canvas and browser export)
import "@fontsource/playfair-display/400.css";
import "@fontsource/playfair-display/400-italic.css";
import "@fontsource/playfair-display/500.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/playfair-display/600-italic.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/cinzel/400.css";
import "@fontsource/cinzel/600.css";
import "@fontsource/cinzel/700.css";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/700.css";
import "@fontsource/great-vibes/400.css";
import "@fontsource/noto-sans-gujarati/400.css";
import "@fontsource/noto-sans-gujarati/600.css";
import "@fontsource/noto-sans-gujarati/700.css";
import "@fontsource/noto-serif-devanagari/400.css";
import "@fontsource/noto-serif-devanagari/600.css";
import "@fontsource/noto-serif-devanagari/700.css";
import "./globals.css";
import Effects from "@/components/ui/Effects";
import LanguageProvider from "@/components/i18n/LanguageProvider";
import { getServerLang } from "@/lib/i18n-server";
import { htmlLang } from "@/lib/i18n";

export const metadata: Metadata = {
  title: {
    default: "MaroPrasang — Har Prasang, Ab Digital!",
    template: "%s · MaroPrasang",
  },
  description:
    "MaroPrasang (મારો પ્રસંગ) helps you design personalised invitations, manage guest lists from Excel or CSV, share cards on WhatsApp and collect RSVPs.",
  applicationName: "MaroPrasang",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#3b1a73",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // The visitor's language lives in a cookie, so the first server render already matches it (no flash).
  const { lang, stored } = await getServerLang();
  return (
    <html lang={htmlLang(lang)}>
      <body>
        <LanguageProvider initialLang={lang} initialStored={stored}>
          {children}
        </LanguageProvider>
        <Effects />
      </body>
    </html>
  );
}
