"use client";

import ProtectedRoute from "./ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";

function AdminOnly({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Checking admin access...</p>
      </div>
    );
  }

  if (user?.role !== "ADMIN") {
    return (
      <main className="flex min-h-[70vh] flex-col items-center justify-center gap-2 px-5 text-center">
        <h1 className="text-2xl font-semibold">Access denied</h1>
        <p className="text-sm text-gray-600">
          You do not have permission to access this page.
        </p>
      </main>
    );
  }

  return <>{children}</>;
}

export default function AdminRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ProtectedRoute>
      <AdminOnly>{children}</AdminOnly>
    </ProtectedRoute>
  );
}
