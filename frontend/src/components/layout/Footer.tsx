import Link from "next/link";
import CurrentYear from "./CurrentYear";

export default function Footer() {
  return (
    <footer className="border-t border-color px-6 py-7 surface-background">
      <div className="center-section flex flex-col items-center justify-between gap-3 text-sm sm:flex-row">
        <Link href="/" className="font-semibold heading-color">
          Prompt<span className="text-[#6a4dff]">Shorts</span>
        </Link>

        <div className="flex items-center gap-5">
          <Link
            href="/pricing"
            className="secondary-text-color transition hover:text-[#6a4dff]"
          >
            Pricing
          </Link>
          <p className="secondary-text-color">
            © <CurrentYear /> PromptShorts. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
