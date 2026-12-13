"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/hooks/useAuth";
import type { ApiError } from "@/lib/api/api-error";

export default function ProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  const { isAuthenticated, isLoading, isError, error, refetch } = useAuth();

  const statusCode = (error as ApiError | null)?.statusCode;

  const isUnauthorized = statusCode === 401;

  useEffect(() => {
    if (isUnauthorized) {
      const currentPath = window.location.pathname + window.location.search;

      router.replace(
        `/auth/login?callbackUrl=${encodeURIComponent(currentPath)}`,
      );
    }
  }, [isUnauthorized, router]);

  if (isLoading || isUnauthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Checking your session...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3">
        <p>Unable to verify your session. Please try again.</p>

        <button
          type="button"
          onClick={() => refetch()}
          className="rounded-lg bg-black px-4 py-2 text-white"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}
