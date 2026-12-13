"use client";

import clsx from "clsx";
import Link from "next/link";
import { X } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import Profile from "@/features/auth/components/Profile";
import Logout from "@/features/auth/components/Logout";

type SidebarProps = {
  isOpen: boolean;
  onClose: () => void;
};

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user, isAuthenticated, isLoading } = useAuth();

  const linkClass =
    "w-full rounded-lg px-3 py-2.5 text-sm font-medium transition secondary-text-color hover:bg-gray-100 hover:text-[#6a4dff]";

  return (
    <aside
      className={clsx(
        "relative flex h-full w-[280px] max-w-[85vw] flex-col surface-background p-6 shadow-xl transition-transform duration-300 ease-in-out",
        isOpen ? "translate-x-0" : "translate-x-full",
      )}
      onClick={(event) => event.stopPropagation()}
    >
      <div className="mb-8 flex items-center justify-between">
        <h2 className="text-lg font-semibold heading-color">Menu</h2>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="rounded-lg p-2 transition hover:bg-gray-100"
        >
          <X size={20} />
        </button>
      </div>

      {isLoading ? (
        <div className="h-12 animate-pulse rounded-lg bg-gray-100" />
      ) : isAuthenticated ? (
        <>
          <div className="mb-6 border-b border-color pb-5">
            <Profile isNavbar={false} />
          </div>

          <nav className="flex flex-1 flex-col gap-2">
            <Link href="/upgrade" className={linkClass} onClick={onClose}>
              Upgrade
            </Link>

            <Link href="/support" className={linkClass} onClick={onClose}>
              Support
            </Link>

            {user?.role === "ADMIN" && (
              <Link
                href="/admin/support"
                className={linkClass}
                onClick={onClose}
              >
                Admin Support
              </Link>
            )}
            <div className="border-t border-color pt-5">
              <Logout />
            </div>
          </nav>
        </>
      ) : (
        <>
          <nav className="flex flex-1 flex-col gap-2">
            <Link href="/pricing" className={linkClass} onClick={onClose}>
              Pricing
            </Link>

            <Link href="/auth/login" className={linkClass} onClick={onClose}>
              Log in
            </Link>

            <Link
              href="/auth/signup"
              className="mt-2 rounded-lg bg-[#6a4dff] px-4 py-3 text-center text-sm font-semibold text-white transition hover:opacity-90"
              onClick={onClose}
            >
              Get started
            </Link>
          </nav>
        </>
      )}
    </aside>
  );
}
