import Link from "next/link";
import CurrentYear from "./CurrentYear";
import Image from "next/image";

export default function Footer() {
  return (
    <footer className="border-t border-color px-5 py-8 surface-background">
      <div className="center-section flex flex-col items-center gap-5 sm:flex-row sm:justify-between">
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

        <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm"
          >
            <Link
              href="/founder"
              className="secondary-text-color transition hover:text-[#6a4dff]"
            >
              Founder
            </Link>

            <Link
              href="/privacy"
              className="secondary-text-color transition hover:text-[#6a4dff]"
            >
              Privacy Policy
            </Link>

            <Link
              href="/terms"
              className="secondary-text-color transition hover:text-[#6a4dff]"
            >
              Terms of Service
            </Link>
          </nav>

          <p className="text-center text-xs secondary-text-color sm:text-sm">
            © <CurrentYear /> PromptShorts. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
