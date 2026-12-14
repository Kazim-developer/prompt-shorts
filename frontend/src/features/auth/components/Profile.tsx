"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Crown, Mail, Zap, type LucideIcon } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useMySubscription } from "@/features/subscription/hooks/useSubscription";
import Logout from "./Logout";

const PLAN_BADGES: Record<string, { className: string; icon?: LucideIcon }> = {
  free: { className: "bg-[#6a4dff] text-white" },
  starter: { className: "bg-sky-500 text-white", icon: Zap },
  pro: { className: "bg-amber-400 text-black", icon: Crown },
};

function GoogleBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-color px-2 py-0.5 text-[10px] font-semibold secondary-text-color">
      <svg viewBox="0 0 24 24" className="size-3" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
        />
      </svg>
      Google account
    </span>
  );
}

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

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowMenu(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  if (isLoading || !isAuthenticated || !user) {
    return null;
  }

  const displayName = user.name || user.email;
  const initial = displayName.charAt(0).toUpperCase();
  const planName = accountSubscription?.plan.name ?? "Loading plan...";

  // Display-only usage summary (same numbers shown on the pricing page)
  const consumedSeconds = accountSubscription?.usage.consumedSeconds ?? 0;
  const remainingSeconds = accountSubscription?.usage.remainingSeconds ?? 0;
  const totalSeconds = consumedSeconds + remainingSeconds;
  const usagePercentage =
    totalSeconds > 0
      ? Math.min((consumedSeconds / totalSeconds) * 100, 100)
      : 0;

  const badge = PLAN_BADGES[planName.trim().toLowerCase()] ?? PLAN_BADGES.free;
  const PlanIcon = badge.icon;

  return (
    <section className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => isNavbar && setShowMenu((prev) => !prev)}
        disabled={!isNavbar}
        aria-label="Open profile menu"
        aria-expanded={showMenu}
        className={`group flex items-center gap-3 rounded-full text-left transition ${
          isNavbar
            ? "py-1 pl-1 pr-3 hover:bg-[#6a4dff]/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6a4dff]"
            : ""
        } ${showMenu ? "bg-[#6a4dff]/[0.06]" : ""}`}
      >
        <span className="relative flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-[#6a4dff] to-[#9b85ff] text-sm font-semibold text-white shadow-md shadow-[#6a4dff]/25">
          {initial}
          <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-white bg-emerald-500" />
        </span>

        <span className="flex flex-col">
          <span className="text-sm font-medium leading-tight heading-color">
            {user.name || "Account"}
          </span>
          <span className="text-xs leading-tight text-[#6a4dff]">
            {planName}
          </span>
        </span>

        {isNavbar && (
          <ChevronDown
            size={15}
            className={`secondary-text-color transition-transform duration-200 ${
              showMenu ? "rotate-180" : ""
            }`}
          />
        )}
      </button>

      {!isNavbar && (
        <div className="mt-4 flex flex-col items-start gap-2">
          <p className="flex items-center gap-2 break-all text-sm secondary-text-color">
            <Mail size={14} className="shrink-0" />
            {user.email}
          </p>
          {user.provider === "GOOGLE" && <GoogleBadge />}
        </div>
      )}

      {isNavbar && showMenu && (
        <section className="absolute right-0 z-50 mt-3 w-72 origin-top-right overflow-hidden rounded-2xl border border-color surface-background shadow-2xl shadow-[#6a4dff]/10">
          {/* Header */}
          <div className="relative px-5 pb-4 pt-5">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#6a4dff]/[0.12] to-transparent"
            />

            <div className="relative flex items-center gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6a4dff] to-[#9b85ff] text-lg font-semibold text-white shadow-lg shadow-[#6a4dff]/30">
                {initial}
              </span>

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold heading-color">
                  {displayName}
                </p>
                <p className="mt-0.5 truncate text-xs secondary-text-color">
                  {user.email}
                </p>
              </div>
            </div>

            {user.provider === "GOOGLE" && (
              <div className="relative mt-3">
                <GoogleBadge />
              </div>
            )}
          </div>

          {/* Plan + usage */}
          <div className="mx-4 rounded-xl bg-[#6a4dff]/[0.05] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs secondary-text-color">Current plan</span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
              >
                {PlanIcon && <PlanIcon size={11} />}
                {planName}
              </span>
            </div>

            {accountSubscription && (
              <>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#6a4dff]/15">
                  <div
                    className="h-full rounded-full bg-[#6a4dff] transition-all duration-500"
                    style={{ width: `${usagePercentage}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] secondary-text-color">
                  {(consumedSeconds / 60).toFixed(1)} min used ·{" "}
                  {(remainingSeconds / 60).toFixed(1)} min left
                </p>
              </>
            )}
          </div>

          {/* Logout */}
          <div className="mt-4 border-t border-color px-4 py-3">
            <Logout />
          </div>
        </section>
      )}
    </section>
  );
}
