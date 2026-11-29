"use client";

import { useQuery } from "@tanstack/react-query";

import { getData } from "@/lib/api/getData";
import type { AuthUser } from "@/types/auth.type";

export function useAuth() {
  const query = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => getData<AuthUser>("auth/me"),
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  return {
    user: query.data ?? null,
    isAuthenticated: !!query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    status: query.status,
    refetch: query.refetch,
  };
}
