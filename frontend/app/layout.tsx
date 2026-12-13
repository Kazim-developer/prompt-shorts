import type { Metadata } from "next";
import { QueryProvider } from "@/providers/query-provider";
import "./globals.css";
import { ToastProvider } from "@/providers/toast-provider";
import { Analytics } from "@vercel/analytics/next";
import { Fraunces } from "next/font/google";

export const metadata: Metadata = {
  metadataBase: new URL("https://promptshorts.app"),

  title: {
    default: "PromptShorts – Turn Podcasts into Vertical Clips with AI",
    template: "%s | PromptShorts",
  },

  description:
    "Upload your podcast, describe the moment you want in one prompt, and get 9:16 clips for YouTube Shorts, Reels and TikTok. 50+ languages. Start free.",

  applicationName: "PromptShorts",

  keywords: [
    "AI podcast clip generator",
    "podcast to shorts",
    "podcast clipping tool",
    "AI video clip generator",
    "9:16 vertical video clips",
    "YouTube Shorts generator",
    "Instagram Reels clips",
    "TikTok clips from podcasts",
    "automated video clipping",
  ],

  alternates: {
    canonical: "/",
  },

  openGraph: {
    type: "website",
    url: "https://promptshorts.app",
    siteName: "PromptShorts",
    locale: "en_US",
    title: "PromptShorts – Turn Podcasts into Vertical Clips with AI",
    description:
      "Describe the moment, skip the editing. PromptShorts finds it in your episode and delivers 9:16 clips ready for Shorts, Reels and TikTok.",
  },

  twitter: {
    card: "summary_large_image",
    title: "PromptShorts – Turn Podcasts into Vertical Clips with AI",
    description:
      "One prompt turns your full podcast episode into vertical clips for Shorts, Reels and TikTok. 50+ languages supported.",
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-fraunces",
  display: "swap",
});

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fraunces.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <QueryProvider>
          {children}
          <ToastProvider />
        </QueryProvider>
      </body>
    </html>
  );
}
