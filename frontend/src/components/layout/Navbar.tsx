"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import Profile from "@/features/auth/components/Profile";
import SidebarContainer from "./SidebarContainer";

export default function Navbar() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [showSidebar, setShowSidebar] = useState(false);

  return (
    <>
      <header className="border-b border-color surface-background">
        <div className="center-section flex h-20 items-center justify-between">
          <Link href="/" className="flex items-center">
            <Image
              src="/assets/logo.png"
              alt="PromptShorts"
              width={220}
              height={60}
              priority
              className="h-10 w-auto object-contain sm:h-11 lg:h-12"
            />
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium min-[760px]:flex">
            {isLoading ? (
              <div className="h-9 w-28 animate-pulse rounded-lg bg-gray-100" />
            ) : isAuthenticated ? (
              <>
                <Link
                  href="/upgrade"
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
                    Admin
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
                  href="/auth/login"
                  className="secondary-text-color transition hover:text-[#6a4dff]"
                >
                  Log in
                </Link>

                <Link
                  href="/auth/signup"
                  className="button-color rounded-lg px-5 py-2.5 text-white transition hover:opacity-90"
                >
                  Get started
                </Link>
              </>
            )}
          </nav>

          <button
            type="button"
            onClick={() => setShowSidebar(true)}
            aria-label="Open navigation menu"
            aria-expanded={showSidebar}
            className="rounded-lg p-2 transition hover:bg-gray-100 min-[760px]:hidden"
          >
            <Menu size={25} />
          </button>
        </div>
      </header>

      <SidebarContainer
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
      />
    </>
  );
}
