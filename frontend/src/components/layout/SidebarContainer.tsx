"use client";

import clsx from "clsx";
import Sidebar from "./Sidebar";

type SidebarContainerProps = {
  isOpen: boolean;
  onClose: () => void;
};

export default function SidebarContainer({
  isOpen,
  onClose,
}: SidebarContainerProps) {
  return (
    <section
      className={clsx(
        "fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-sm transition-opacity duration-300 min-[760px]:hidden",
        isOpen
          ? "pointer-events-auto opacity-100"
          : "pointer-events-none opacity-0",
      )}
      onClick={onClose}
      aria-hidden={!isOpen}
    >
      <Sidebar isOpen={isOpen} onClose={onClose} />
    </section>
  );
}
