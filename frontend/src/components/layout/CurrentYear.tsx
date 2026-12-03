"use client";

export default function CurrentYear() {
  const setYear = (element: HTMLSpanElement | null) => {
    if (element) {
      element.textContent = String(new Date().getFullYear());
    }
  };

  return <span ref={setYear}>2026</span>;
}
