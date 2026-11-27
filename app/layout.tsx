import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import ConvexClientProvider from "@/components/ConvexClientProvider";
import { getSiteOrigin } from "@/lib/project-site";
import "./globals.css";
import "@/components/launch-kit.css";
import "@/components/arc/foundation.css";

const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteOrigin()),
  title: "Land — Find Your Next Idea",
  description: "Discover hand-picked project ideas from the best corners of the internet",
  openGraph: {
    title: "Land — Find Your Next Idea",
    description: "Discover hand-picked project ideas from the best corners of the internet",
    type: "website",
    siteName: "Land",
  },
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${geist.variable} ${geistMono.variable}`} data-theme="dark" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("theme");var l=t==="light";var d=document.documentElement;d.classList.toggle("light",l);d.classList.toggle("dark",!l);d.dataset.theme=l?"light":"dark"}catch(e){}`,
          }}
        />
      </head>
      <body suppressHydrationWarning className="antialiased">
        <ThemeProvider>
          <ConvexClientProvider>
            {children}
          </ConvexClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
