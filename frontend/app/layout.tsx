import type { Metadata } from "next";
import { QueryProvider } from "@/providers/query-provider";
import "./globals.css";
import { ToastProvider } from "@/providers/toast-provider";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  metadataBase: new URL("https://promptshorts.app"),

  title: {
    default: "PromptShorts – AI Podcast Clip Generator",
    template: "%s | PromptShorts",
  },

  description:
    "Turn long podcasts and conversations into engaging short-form video clips with AI. Upload your video, describe the moments you want, and let PromptShorts find the highlights automatically.",

  applicationName: "PromptShorts",

  keywords: [
    "AI podcast clip generator",
    "podcast clipping tool",
    "AI video clip generator",
    "podcast shorts",
    "short-form video generator",
    "automated video clipping",
    "AI video editing",
  ],

  alternates: {
    canonical: "/",
  },

  openGraph: {
    type: "website",
    url: "https://promptshorts.app",
    siteName: "PromptShorts",
    title: "PromptShorts – AI Podcast Clip Generator",
    description:
      "Transform long podcasts into engaging short-form clips with AI. Find the moments that matter and create shareable videos effortlessly.",
  },

  twitter: {
    card: "summary_large_image",
    title: "PromptShorts – AI Podcast Clip Generator",
    description:
      "Turn long podcasts into engaging short-form video clips with AI.",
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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <QueryProvider>
          {children}
          <ToastProvider />
        </QueryProvider>
      </body>
    </html>
  );
}
