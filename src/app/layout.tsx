import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: { default: "MY STUDIO", template: "%s · MY STUDIO" },
  description: "Personal Brand and QATFA, managed in one studio.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "MY STUDIO", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#101114",
};

// Applies saved preferences (sidebar width, theme, language direction) before first paint,
// so there is no flash of the wrong theme or a layout jump.
const prefsScript = `try{var d=document.documentElement;if(localStorage.getItem("studio-sidebar")==="collapsed")d.dataset.sidebar="collapsed";var c=document.cookie;if(/(?:^|; )studio-theme=light/.test(c)){d.dataset.theme="light";}if(/(?:^|; )studio-lang=ar/.test(c)){d.lang="ar";d.dir="rtl";}}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${plexArabic.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: prefsScript }} />
      </head>
      <body className="min-h-full bg-canvas font-sans text-[14px] leading-relaxed text-ink">
        {children}
      </body>
    </html>
  );
}
