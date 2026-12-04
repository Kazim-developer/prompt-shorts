"use client";

import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import Profile from "@/features/auth/components/Profile";

export default function Navbar() {
  const { user, isAuthenticated, isLoading } = useAuth();

  return (
    <header className="border-b border-color surface-background">
      <div className="center-section flex h-20 items-center justify-between">
        <Link href="/" className="flex items-center">
          <Image
            src="/assets/logo.png"
            alt="PromptShorts"
            width={180}
            height={48}
            priority
            className="h-10 w-auto object-contain"
          />
        </Link>

        <nav className="flex items-center gap-6 text-sm font-medium">
          {isLoading ? (
            <div className="h-9 w-28 animate-pulse rounded-lg bg-gray-100" />
          ) : isAuthenticated ? (
            <>
              <Link
                href="/pricing"
                className="secondary-text-color transition hover:text-[#6a4dff]"
              >
                Upgrade
              </Link>

              <Link
                href="/support"
                className="secondary-text-color transition hover:text-[#6a4dff]"
              >
                Support
              </Link>

              {user?.role === "ADMIN" && (
                <Link
                  href="/admin/support"
                  className="secondary-text-color transition hover:text-[#6a4dff]"
                >
                  Admin Support
                </Link>
              )}

              <Profile isNavbar />
            </>
          ) : (
            <>
              <Link
                href="/pricing"
                className="secondary-text-color transition hover:text-[#6a4dff]"
              >
                Pricing
              </Link>

              <Link
                href="/login"
                className="secondary-text-color transition hover:text-[#6a4dff]"
              >
                Log in
              </Link>

              <Link
                href="/upload"
                className="button-color rounded-lg px-5 py-2.5 text-white transition hover:opacity-90"
              >
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
