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
  title: "NBA Dynasty Manager — Build Your Franchise",
  description: "Manage an NBA dynasty across multiple seasons. Real 2K-style player ratings, trades, draft, free agency, and playoffs. Built on Next.js + Prisma.",
  keywords: ["NBA", "dynasty", "manager", "2K", "basketball", "simulation", "Next.js"],
  authors: [{ name: "NBA Dynasty Manager" }],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
  openGraph: {
    title: "NBA Dynasty Manager",
    description: "Build a multi-season NBA dynasty with 2K-style ratings.",
    siteName: "NBA Dynasty Manager",
    type: "website",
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
