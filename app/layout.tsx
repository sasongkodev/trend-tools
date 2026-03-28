import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ThreadSave — Download Photos from Threads",
  description:
    "Download photos from Threads posts instantly. Paste a link, click download. Free, fast, and no login required.",
  keywords: ["threads", "download", "photos", "images", "threads downloader", "social media"],
  openGraph: {
    title: "ThreadSave — Download Photos from Threads",
    description: "Download photos from Threads posts instantly. Paste a link, click download.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
