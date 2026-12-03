"use client";

import { useAuth } from "@/hooks/useAuth";
import MarketingHome from "@/features/home/components/MarketingHome";
import VideoWorkspace from "@/features/video-processing/components/VideoWorkspace";

export default function Home() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <main className="app-background flex min-h-[70vh] items-center justify-center">
        <p className="secondary-text-color">Loading your workspace...</p>
      </main>
    );
  }

  return isAuthenticated ? <VideoWorkspace /> : <MarketingHome />;
}
