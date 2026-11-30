"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import type { AuthUser } from "@/types/auth.type";
import { getData } from "@/lib/api/getData";

export default function AuthCallbackPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    const completeAuthentication = async () => {
      try {
        const account = await getData<AuthUser>("auth/me");

        queryClient.setQueryData(["auth", "me"], account);

        router.replace("/upload");
      } catch {
        router.replace("/login?error=google_auth_failed");
      }
    };

    completeAuthentication();
  }, [queryClient, router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <p>Completing Google sign-in...</p>
    </div>
  );
}
