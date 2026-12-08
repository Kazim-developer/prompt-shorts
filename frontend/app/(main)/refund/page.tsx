import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy | PromptShorts",
  description:
    "Read the PromptShorts refund and subscription cancellation policy.",
  alternates: {
    canonical: "https://promptshorts.app/refund-policy",
  },
};

export default function RefundPolicyPage() {
  return (
    <main className="center-section py-16 sm:py-24">
      <div className="center-section">
        <div className="mb-10">
          <p className="mb-3 text-sm font-medium text-[#6a4dff]">LEGAL</p>

          <h1 className="font-[var(--font-clash-display)] text-3xl font-semibold tracking-tight sm:text-4xl">
            Refund & Cancellation Policy
          </h1>

          <p className="mt-4 text-sm text-gray-500">
            Last updated: December 9, 2026
          </p>
        </div>

        <div className="space-y-10 text-[15px] leading-7 text-gray-600 dark:text-gray-300">
          <section>
            <h2 className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              1. Refund Policy
            </h2>

            <p>
              All subscription payments made to PromptShorts are final and
              non-refundable. Once a payment has been successfully processed, we
              do not offer refunds, partial refunds, or credits for unused
              subscription time.
            </p>

            <p className="mt-3">
              This includes situations where you change your mind, do not use
              the service during a billing period, or cancel your subscription
              before the current billing period ends.
            </p>

            <p className="mt-3">
              This policy does not limit any mandatory refund or consumer
              protection rights available under applicable law.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              2. Subscription Cancellation
            </h2>

            <p>
              You may cancel your subscription at any time through your account
              settings or by contacting our support team.
            </p>

            <p className="mt-3">When you cancel your subscription:</p>

            <ul className="mt-3 list-disc space-y-2 pl-6">
              <li>
                Your subscription will not renew for the next billing period.
              </li>
              <li>
                You will retain access to your paid subscription features until
                the end of your current billing period.
              </li>
              <li>
                Your subscription will expire at the end of the period you have
                already paid for.
              </li>
              <li>
                No refund will be issued for unused time remaining in that
                billing period, subject to applicable law.
              </li>
            </ul>

            <p className="mt-3">
              Cancelling your subscription does not immediately terminate access
              to paid features.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              3. Failed or Duplicate Payments
            </h2>

            <p>
              If you believe you have been charged more than once for the same
              transaction or a payment was processed incorrectly, contact our
              support team so we can investigate.
            </p>

            <p className="mt-3">
              Verified duplicate or erroneous charges will be handled in
              accordance with applicable law and payment provider requirements.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              4. Technical Issues
            </h2>

            <p>
              If you experience technical difficulties that prevent you from
              using PromptShorts, please contact our support team. We will make
              reasonable efforts to investigate and resolve reported issues.
            </p>

            <p className="mt-3">
              Technical issues do not automatically qualify for a refund.
              However, any applicable rights under consumer protection laws
              remain unaffected.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
              5. Contact Us
            </h2>

            <p>
              If you have questions about this policy or need assistance with a
              billing issue, contact us:
            </p>

            <div className="mt-4 space-y-2">
              <p>
                <span className="font-medium text-gray-900 dark:text-white">
                  Email:{" "}
                </span>
                <a
                  href="mailto:support@promptshorts.app"
                  className="text-[#6a4dff] transition-colors hover:underline"
                >
                  support@promptshorts.app
                </a>
              </p>

              <p>
                <span className="font-medium text-gray-900 dark:text-white">
                  Website:{" "}
                </span>
                <a
                  href="https://promptshorts.app"
                  className="text-[#6a4dff] transition-colors hover:underline"
                >
                  promptshorts.app
                </a>
              </p>
            </div>
          </section>

          <section className="border-t border-gray-200 pt-6 dark:border-gray-800">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              By purchasing a subscription, you acknowledge that you have read
              and understood this Refund and Cancellation Policy.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
