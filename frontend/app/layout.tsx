import type { Metadata } from "next";
import { QueryProvider } from "@/providers/query-provider";
import "./globals.css";
import { ToastProvider } from "@/providers/toast-provider";
import { Analytics } from "@vercel/analytics/next";
import { Fraunces } from "next/font/google";

export const metadata: Metadata = {
  metadataBase: new URL("https://promptshorts.app"),

  title: {
    default: "Extract Podcast Clips with One Prompt | PromptShorts",
    template: "%s | PromptShorts",
  },

  description:
    "Stop scrubbing through hours of footage. Describe a moment and PromptShorts extracts it as a 9:16 clip for Shorts, Reels and TikTok. Try it free.",

  applicationName: "PromptShorts",

  keywords: [
    "podcast clip extractor",
    "extract clips from podcast",
    "podcast to shorts",
    "podcast clipping tool",
    "AI video clipping",
    "9:16 vertical video clips",
    "YouTube Shorts from podcast",
    "Instagram Reels clips",
    "TikTok clips from podcasts",
  ],

  alternates: {
    canonical: "/",
  },

  openGraph: {
    type: "website",
    url: "https://promptshorts.app",
    siteName: "PromptShorts",
    locale: "en_US",
    title: "Extract Podcast Clips with One Prompt | PromptShorts",
    description:
      "Skip the editing. Describe the moment you want and PromptShorts extracts it from your episode as a vertical clip. 50+ languages. Free to start.",
  },

  twitter: {
    card: "summary_large_image",
    title: "Extract Podcast Clips with One Prompt | PromptShorts",
    description:
      "Describe a moment, get the clip. Extract 9:16 shorts from any podcast episode in 50+ languages.",
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },

  icons: {
    icon: "/assets/webtab-icon.png",
    shortcut: "/assets/webtab-icon.png",
    apple: "/assets/webtab-icon.png",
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
