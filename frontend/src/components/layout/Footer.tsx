import Link from "next/link";
import Image from "next/image";
import CurrentYear from "./CurrentYear";

export default function Footer() {
  return (
    <footer className="border-t border-color surface-background px-5 py-8 sm:py-10">
      <div className="center-section flex flex-col items-center gap-7 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        {/* Brand */}
        <Link
          href="/"
          aria-label="PromptShorts home"
          className="flex shrink-0 items-center"
        >
          <Image
            src="/assets/logo.png"
            alt="PromptShorts"
            width={220}
            height={60}
            priority
            className="h-10 w-auto object-contain sm:h-11 lg:h-12"
          />
        </Link>

        {/* Navigation and copyright */}
        <div className="flex flex-col items-center gap-5 sm:items-end sm:gap-4">
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-sm sm:justify-end sm:gap-x-6"
          >
            <Link
              href="/about-founder"
              className="secondary-text-color transition-colors hover:text-[#6a4dff]"
            >
              About Founder
            </Link>

            <Link
              href="/privacy-policy"
              className="secondary-text-color transition-colors hover:text-[#6a4dff]"
            >
              Privacy Policy
            </Link>

            <Link
              href="/terms-of-service"
              className="secondary-text-color transition-colors hover:text-[#6a4dff]"
            >
              Terms of Service
            </Link>

            <Link
              href="/refund-policy"
              className="secondary-text-color transition-colors hover:text-[#6a4dff]"
            >
              Refund Policy
            </Link>
          </nav>

          <p className="text-center text-xs secondary-text-color sm:text-right sm:text-sm">
            © <CurrentYear /> PromptShorts. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
