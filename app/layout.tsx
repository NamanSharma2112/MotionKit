import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./ui.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const description =
  "Hand-tuned 2D and 3D React components you can copy, install and ship, plus playgrounds for SVG, shaders, ASCII and more.";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.motionlib.me"),
  title: {
    default: "MotionKit — Motion components for React",
    template: "%s — MotionKit",
  },
  description,
  openGraph: {
    type: "website",
    siteName: "MotionKit",
    title: "MotionKit — Motion components for React",
    description,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "MotionKit — Motion components for React",
    description,
  },
};

import SiteHeader from "./compoents/shell/SiteHeader";
import SiteFooter from "./compoents/shell/SiteFooter";
import ContactButton from "./compoents/ContactButton";

/* Sets the saved or system theme before first paint, so dark mode never
   flashes white. */
const themeScript = `try{var t=localStorage.getItem("theme");var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.add(d?"dark":"light")}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <SiteHeader />
        <div className="w-full flex flex-col flex-1">{children}</div>
        <SiteFooter />
        <ContactButton />
      </body>
    </html>
  );
}
