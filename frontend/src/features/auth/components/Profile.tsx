"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useMySubscription } from "@/features/subscription/hooks/useSubscription";
import Logout from "./Logout";

export default function Profile({ isNavbar }: { isNavbar: boolean }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { data: accountSubscription } = useMySubscription(isAuthenticated);

  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (isLoading || !isAuthenticated || !user) {
    return null;
  }

  const displayName = user.name || user.email;
  const planName = accountSubscription?.plan.name ?? "Loading plan...";

  return (
    <section className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => isNavbar && setShowMenu((prev) => !prev)}
        disabled={!isNavbar}
        aria-label="Open profile menu"
        aria-expanded={showMenu}
        className="flex items-center gap-3 text-left"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f5f3ff] font-semibold text-[#6a4dff]">
          {displayName.charAt(0).toUpperCase()}
        </span>

        <span className="flex flex-col">
          <span className="text-sm font-medium heading-color">
            {user.name || "Account"}
          </span>
          <span className="text-xs secondary-text-color">{planName}</span>
        </span>
      </button>

      {!isNavbar && (
        <div className="mt-4 flex flex-col gap-2">
          <p className="text-sm secondary-text-color break-all">{user.email}</p>
          {user.provider === "GOOGLE" && (
            <span className="text-xs secondary-text-color">Google account</span>
          )}
        </div>
      )}

      {isNavbar && showMenu && (
        <section className="absolute right-0 z-50 mt-3 flex w-64 flex-col gap-3 rounded-xl border border-color surface-background p-4 shadow-lg">
          <div>
            <p className="text-sm font-medium heading-color">{displayName}</p>
            <p className="mt-1 break-all text-xs secondary-text-color">
              {user.email}
            </p>
            {user.provider === "GOOGLE" && (
              <p className="mt-1 text-xs secondary-text-color">
                Google account
              </p>
            )}
          </div>

          <hr className="border-color" />

          <div className="flex items-center justify-between text-sm">
            <span className="secondary-text-color">Current plan</span>
            <span className="font-medium heading-color">{planName}</span>
          </div>

          <hr className="border-color" />

          <Logout />
        </section>
      )}
    </section>
  );
}
