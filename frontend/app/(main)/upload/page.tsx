"use client";

import { useAuth } from "@/hooks/useAuth";
import Link from "next/link";

export default function UploadPage() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p>Checking your session...</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center">
      {isAuthenticated ? (
        <h1 className="text-2xl font-semibold">Upload your video</h1>
      ) : (
        <section className="flex flex-col items-center gap-4">
          <h1 className="text-2xl font-semibold">Login to upload your video</h1>
          <Link
            href="/login"
            className="rounded-lg bg-black px-6 py-3 font-medium text-white hover:bg-gray-800"
          >
            Login to upload
          </Link>{" "}
        </section>
      )}
    </main>
  );
}
