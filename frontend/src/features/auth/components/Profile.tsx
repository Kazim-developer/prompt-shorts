"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import Logout from "./Logout";

export default function Profile({ isNavbar }: { isNavbar: boolean }) {
  const { user, isAuthenticated, isLoading } = useAuth();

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

  return (
    <section className="relative" ref={menuRef}>
      <section
        className={!isNavbar ? "flex flex-col gap-[1rem] mb-[1rem]" : "static"}
      >
        <button
          type="button"
          onClick={() => setShowMenu((prev) => !prev)}
          disabled={!isNavbar}
          aria-label="Open profile menu"
          aria-expanded={showMenu}
        >
          <div className="cursor-pointer">
            <h1>Profile</h1>
          </div>
        </button>

        {!isNavbar && (
          <div className="flex flex-col justify-start gap-[0.5rem]">
            <p className="text-center font-[500]">{user.name || "Account"}</p>

            <p className="text-md text-gray-700 text-center break-all">
              {user.email}
            </p>

            {user.provider === "GOOGLE" && (
              <span className="text-md text-gray-700 text-center">
                (Google)
              </span>
            )}

            <hr className="text-gray-300 rounded-full" />
          </div>
        )}
      </section>

      {isNavbar && showMenu && (
        <section className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-xl shadow-lg p-4 z-50 flex flex-col gap-[0.5rem]">
          <p className="text-center font-[500]">{user.name || "Account"}</p>

          <p className="text-sm text-gray-700 break-all text-center">
            {user.email}
          </p>

          {user.provider === "GOOGLE" && (
            <span className="text-md text-gray-700 text-center">(Google)</span>
          )}

          <hr className="text-gray-200 rounded-full" />

          <Logout />
        </section>
      )}
    </section>
  );
}
