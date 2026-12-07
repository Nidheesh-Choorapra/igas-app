import type { Metadata, Viewport } from "next";
import { Cinzel, Cormorant_Garamond, Jost } from "next/font/google";
import { cookies } from "next/headers";
import { SwRegister } from "@/components/sw-register";
import "./globals.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  variable: "--font-display-face",
  display: "swap",
});

const caps = Cinzel({
  subsets: ["latin"],
  weight: "500",
  variable: "--font-caps-face",
  display: "swap",
});

const sans = Jost({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-sans-face",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Iga's Makeover Studio", template: "%s · Iga's Makeover" },
  description: "Private studio app for bookings, agreements and the calendar.",
  applicationName: "Iga's Makeover Studio",
  robots: { index: false, follow: false },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Iga's Makeover", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#0f3b30",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const themeScript = `try{var t=localStorage.getItem("iga-theme");if(t==="light"||t==="dark"||t==="system")document.documentElement.setAttribute("data-theme",t)}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const stored = (await cookies()).get("iga-theme")?.value;
  const theme = stored === "light" || stored === "dark" || stored === "system" ? stored : "dark";
  return (
    <html lang="en" data-theme={theme} className={`${display.variable} ${caps.variable} ${sans.variable}`} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {children}
        <SwRegister />
      </body>
    </html>
  );
}
