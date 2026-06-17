import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Hoops Dynasty Manager — Build Your Franchise",
  description: "Manage a basketball dynasty across multiple seasons. Real-style player ratings, trades, draft, free agency, and playoffs. 30 teams, 390+ players.",
  keywords: ["basketball", "dynasty", "manager", "simulation", "Next.js", "sports"],
  authors: [{ name: "Hoops Dynasty Manager" }],
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.png",
    apple: "/icon-192.png",
    shortcut: "/favicon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Hoops Dynasty",
  },
  openGraph: {
    title: "Hoops Dynasty Manager",
    description: "Build a multi-season basketball dynasty with realistic player ratings.",
    siteName: "Hoops Dynasty Manager",
    type: "website",
    images: ["/icon-512.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
