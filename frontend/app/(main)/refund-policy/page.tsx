import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  Ban,
  CalendarCheck,
  CalendarX2,
  Check,
  Clock3,
  Globe,
  Mail,
  ReceiptText,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy | PromptShorts",
  description:
    "Read the PromptShorts refund and subscription cancellation policy.",
  alternates: {
    canonical: "https://promptshorts.app/refund-policy",
  },
};

const paragraphClass = "mt-3 leading-7 secondary-text-color";

const highlights = [
  {
    icon: Ban,
    title: "Payments are final",
    description:
      "No refunds, partial refunds or credits once a payment is processed.",
    danger: true,
  },
  {
    icon: CalendarX2,
    title: "Cancel anytime",
    description: "Stop renewal whenever you like from your account settings.",
  },
  {
    icon: CalendarCheck,
    title: "Access until period ends",
    description:
      "You keep paid features until the end of the period you paid for.",
  },
];

function PolicySection({
  number,
  title,
  children,
}: {
  number: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-color py-10 first:border-t-0 first:pt-0">
      <h2 className="flex items-center gap-3 text-xl font-semibold tracking-tight heading-color">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#6a4dff]/10 text-sm font-bold text-[#6a4dff]">
          {number}
        </span>
        {title}
      </h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}

export default function RefundPolicyPage() {
  return (
    <main className="app-background relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-[360px] w-[900px] max-w-full -translate-x-1/2 rounded-full bg-[#6a4dff]/[0.1] blur-[120px]"
      />

      <div className="center-section relative px-4 py-14 sm:px-8 sm:py-20">
        {/* ================= Header ================= */}
        <header className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#6a4dff]/20 bg-[#6a4dff]/[0.06] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#6a4dff]">
            <ReceiptText size={14} />
            Legal
          </span>

          <h1 className="mt-5 font-[var(--font-clash-display)] text-4xl font-semibold tracking-tight heading-color sm:text-5xl">
            Refund &amp; Cancellation Policy
          </h1>

          <p className="mt-3 inline-flex items-center gap-1.5 text-sm secondary-text-color">
            <Clock3 size={14} />
            Last updated: December 9, 2026
          </p>
        </header>

        {/* ================= No-refund banner ================= */}
        <div
          role="note"
          className="mx-auto mt-10 max-w-3xl overflow-hidden rounded-3xl border border-red-500/30 bg-red-500/[0.06] shadow-xl shadow-red-500/10"
        >
          <div className="h-1 bg-red-500" />
          <div className="flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:items-start sm:p-8 sm:text-left">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-red-500 text-white shadow-lg shadow-red-500/30">
              <Ban size={28} />
            </span>

            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-red-600">
                Important
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight heading-color sm:text-3xl">
                All payments are final and non-refundable.
              </h2>
              <p className="mt-3 leading-7 secondary-text-color">
                Once a payment has been successfully processed, we do not offer
                refunds, partial refunds, or credits for unused subscription
                time. Please make sure you are happy to proceed before you
                subscribe.
              </p>
            </div>
          </div>
        </div>

        {/* ================= At a glance ================= */}
        <div className="mx-auto mt-6 grid max-w-3xl gap-4 sm:grid-cols-3">
          {highlights.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="surface-background rounded-2xl border border-color p-5 shadow-sm"
              >
                <span
                  className={`flex size-10 items-center justify-center rounded-xl text-white shadow-md ${
                    item.danger
                      ? "bg-red-500 shadow-red-500/25"
                      : "bg-[#6a4dff] shadow-[#6a4dff]/25"
                  }`}
                >
                  <Icon size={19} />
                </span>
                <h2 className="mt-4 text-sm font-semibold heading-color">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-xs leading-5 secondary-text-color">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* ================= Body ================= */}
        <div className="mx-auto mt-14 max-w-3xl">
          <PolicySection number={1} title="Refund Policy">
            <p className={paragraphClass}>
              All subscription payments made to PromptShorts are final and
              non-refundable. Once a payment has been successfully processed, we
              do not offer refunds, partial refunds, or credits for unused
              subscription time.
            </p>

            <p className={paragraphClass}>
              This includes situations where you change your mind, do not use
              the service during a billing period, or cancel your subscription
              before the current billing period ends.
            </p>

            <p className={paragraphClass}>
              This policy does not limit any mandatory refund or consumer
              protection rights available under applicable law.
            </p>
          </PolicySection>

          <PolicySection number={2} title="Subscription Cancellation">
            <p className={paragraphClass}>
              You may cancel your subscription at any time through your account
              settings or by contacting our support team.
            </p>

            <p className={paragraphClass}>When you cancel your subscription:</p>

            <ul className="mt-4 space-y-3">
              {[
                "Your subscription will not renew for the next billing period.",
                "You will retain access to your paid subscription features until the end of your current billing period.",
                "Your subscription will expire at the end of the period you have already paid for.",
                "No refund will be issued for unused time remaining in that billing period, subject to applicable law.",
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 leading-7 secondary-text-color"
                >
                  <span className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full bg-[#6a4dff]/10 text-[#6a4dff]">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>

            <p className={paragraphClass}>
              Cancelling your subscription does not immediately terminate access
              to paid features.
            </p>
          </PolicySection>

          <PolicySection number={3} title="Failed or Duplicate Payments">
            <p className={paragraphClass}>
              If you believe you have been charged more than once for the same
              transaction or a payment was processed incorrectly, contact our
              support team so we can investigate.
            </p>

            <p className={paragraphClass}>
              Verified duplicate or erroneous charges will be handled in
              accordance with applicable law and payment provider requirements.
            </p>
          </PolicySection>

          <PolicySection number={4} title="Technical Issues">
            <p className={paragraphClass}>
              If you experience technical difficulties that prevent you from
              using PromptShorts, please contact our support team. We will make
              reasonable efforts to investigate and resolve reported issues.
            </p>

            <p className={paragraphClass}>
              Technical issues do not automatically qualify for a refund.
              However, any applicable rights under consumer protection laws
              remain unaffected.
            </p>
          </PolicySection>

          <PolicySection number={5} title="Contact Us">
            <p className={paragraphClass}>
              If you have questions about this policy or need assistance with a
              billing issue, contact us:
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <a
                href="mailto:support@promptshorts.app"
                className="group surface-background flex items-center gap-3 rounded-xl border border-color p-4 transition hover:border-[#6a4dff]/40 hover:shadow-lg hover:shadow-[#6a4dff]/10"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#6a4dff]/10 text-[#6a4dff] transition group-hover:bg-[#6a4dff] group-hover:text-white">
                  <Mail size={18} />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs secondary-text-color">
                    Email
                  </span>
                  <span className="block truncate text-sm font-semibold text-[#6a4dff]">
                    support@promptshorts.app
                  </span>
                </span>
              </a>

              <a
                href="https://promptshorts.app"
                className="group surface-background flex items-center gap-3 rounded-xl border border-color p-4 transition hover:border-[#6a4dff]/40 hover:shadow-lg hover:shadow-[#6a4dff]/10"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#6a4dff]/10 text-[#6a4dff] transition group-hover:bg-[#6a4dff] group-hover:text-white">
                  <Globe size={18} />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs secondary-text-color">
                    Website
                  </span>
                  <span className="block truncate text-sm font-semibold text-[#6a4dff]">
                    promptshorts.app
                  </span>
                </span>
              </a>
            </div>
          </PolicySection>

          {/* Acknowledgement */}
          <div className="mt-2 flex items-start gap-4 rounded-2xl border border-color bg-[#6a4dff]/[0.04] p-5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
              <Ban size={19} />
            </span>
            <p className="text-sm leading-6 secondary-text-color">
              <span className="font-semibold heading-color">
                All payments are non-refundable.
              </span>{" "}
              By purchasing a subscription, you acknowledge that you have read
              and understood this Refund and Cancellation Policy.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
