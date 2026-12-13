import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  AlertCircle,
  Ban,
  Clock3,
  FileCheck2,
  LifeBuoy,
  ScrollText,
  Sparkles,
  Trash2,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service | PromptShorts",
  description:
    "Read the terms and conditions governing your use of PromptShorts.",
};

const paragraphClass = "mt-3 leading-7 secondary-text-color";
const listClass =
  "mt-3 list-disc space-y-2 pl-6 leading-7 secondary-text-color marker:text-[#6a4dff]";
const linkClass = "font-medium text-[#6a4dff] hover:underline";

const sections = [
  { id: "about", title: "About PromptShorts" },
  { id: "accounts", title: "Eligibility and accounts" },
  { id: "acceptable-use", title: "Acceptable use" },
  { id: "your-content", title: "Your content and ownership" },
  { id: "ai-content", title: "AI-generated content" },
  { id: "retention", title: "Video processing and retention" },
  { id: "payments", title: "Subscriptions and payments" },
  { id: "availability", title: "Service availability and changes" },
  { id: "third-party", title: "Third-party services" },
  { id: "termination", title: "Suspension and termination" },
  { id: "warranties", title: "Disclaimer of warranties" },
  { id: "liability", title: "Limitation of liability" },
  { id: "changes", title: "Changes to these terms" },
  { id: "contact", title: "Contact" },
];

const highlights = [
  {
    icon: FileCheck2,
    title: "You own your content",
    description:
      "Your uploads stay yours. We only process them to run the service.",
  },
  {
    icon: Trash2,
    title: "Files deleted in 24 hours",
    description: "Download your clips before the retention period ends.",
  },
  {
    icon: Sparkles,
    title: "Review AI output",
    description: "Generated clips can contain errors. Check before publishing.",
  },
  {
    icon: Ban,
    title: "Payments are non-refundable",
    description: "Once a payment is made, it is final.",
  },
];

function TermsSection({
  id,
  number,
  title,
  children,
}: {
  id: string;
  number: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 border-t border-color py-10 first:border-t-0 first:pt-0"
    >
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

export default function TermsOfServicePage() {
  return (
    <main className="app-background relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-[360px] w-[900px] max-w-full -translate-x-1/2 rounded-full bg-[#6a4dff]/[0.1] blur-[120px]"
      />

      <article className="center-section relative px-4 py-14 sm:px-8 sm:py-20">
        {/* ================= Header ================= */}
        <header className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#6a4dff]/20 bg-[#6a4dff]/[0.06] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#6a4dff]">
            <ScrollText size={14} />
            Legal
          </span>

          <h1 className="mt-5 text-4xl font-bold tracking-tight heading-color sm:text-5xl">
            Terms of Service
          </h1>

          <p className="mt-3 inline-flex items-center gap-1.5 text-sm secondary-text-color">
            <Clock3 size={14} />
            Last updated: December 6, 2026
          </p>

          <p className="mx-auto mt-5 max-w-2xl leading-7 secondary-text-color">
            These Terms of Service govern your access to and use of
            PromptShorts. By creating an account or using our services, you
            agree to these terms. If you do not agree, do not use PromptShorts.
          </p>
        </header>

        {/* ================= At a glance ================= */}
        <div className="mx-auto mt-12 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="surface-background rounded-2xl border border-color p-5 shadow-sm"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-[#6a4dff] text-white shadow-md shadow-[#6a4dff]/25">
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
        <div className="mx-auto mt-14 grid max-w-5xl gap-12 lg:grid-cols-[230px_1fr]">
          {/* Table of contents */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <details className="surface-background rounded-2xl border border-color p-4 lg:hidden">
              <summary className="cursor-pointer text-sm font-semibold heading-color">
                On this page
              </summary>
              <nav className="mt-3 flex flex-col gap-1">
                {sections.map((section, index) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className="rounded-lg px-2 py-1.5 text-sm secondary-text-color transition hover:bg-[#6a4dff]/[0.06] hover:text-[#6a4dff]"
                  >
                    {index + 1}. {section.title}
                  </a>
                ))}
              </nav>
            </details>

            <nav aria-label="Table of contents" className="hidden lg:block">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider secondary-text-color">
                On this page
              </p>
              <ul className="flex flex-col border-l border-color">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-sm secondary-text-color transition hover:border-[#6a4dff] hover:text-[#6a4dff]"
                    >
                      {index + 1}. {section.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          {/* Terms content */}
          <div className="min-w-0">
            <TermsSection id="about" number={1} title="About PromptShorts">
              <p className={paragraphClass}>
                PromptShorts is an AI-assisted video processing service that
                helps users turn longer video recordings, including podcast
                recordings, into shorter clips. Features may include video
                uploads, transcription, AI-assisted clip selection, and
                generated video clips.
              </p>
            </TermsSection>

            <TermsSection
              id="accounts"
              number={2}
              title="Eligibility and Accounts"
            >
              <p className={paragraphClass}>
                You may use PromptShorts only if you are legally permitted to
                enter into these Terms under the laws applicable to you.
              </p>
              <p className={paragraphClass}>You agree to:</p>
              <ul className={listClass}>
                <li>Provide accurate and current registration information.</li>
                <li>Keep your account credentials confidential.</li>
                <li>
                  Be responsible for activity conducted through your account.
                </li>
                <li>
                  Notify us if you suspect unauthorized access to your account.
                </li>
                <li>Use the service in compliance with applicable laws.</li>
              </ul>
              <p className={paragraphClass}>
                We may restrict or suspend access when reasonably necessary to
                protect the service, users, or our systems, or to address
                violations of these Terms.
              </p>
            </TermsSection>

            <TermsSection id="acceptable-use" number={3} title="Acceptable Use">
              <p className={paragraphClass}>
                You agree not to use PromptShorts to:
              </p>
              <ul className={listClass}>
                <li>
                  Upload content that you do not have the legal right to use.
                </li>
                <li>
                  Violate another person&apos;s intellectual property, privacy,
                  or other legal rights.
                </li>
                <li>
                  Upload or distribute unlawful, harmful, or abusive content.
                </li>
                <li>
                  Attempt to gain unauthorized access to accounts, systems, or
                  infrastructure.
                </li>
                <li>Interfere with, disrupt, or overload the service.</li>
                <li>
                  Use automated methods to abuse the service or bypass usage
                  restrictions.
                </li>
                <li>
                  Use the service for fraudulent, deceptive, or otherwise
                  unlawful purposes.
                </li>
              </ul>
            </TermsSection>

            <TermsSection
              id="your-content"
              number={4}
              title="Your Content and Ownership"
            >
              <p className={paragraphClass}>
                You retain ownership of the videos and other content that you
                upload to PromptShorts, subject to any rights held by other
                parties.
              </p>
              <p className={paragraphClass}>
                You grant PromptShorts a limited, non-exclusive right to host,
                reproduce, transmit, and process your content as necessary to
                provide, maintain, and secure the services you request.
              </p>
              <p className={paragraphClass}>
                This permission is limited to operating the service and does not
                transfer ownership of your content to PromptShorts.
              </p>
              <p className={paragraphClass}>
                You represent that you have the rights and permissions necessary
                to upload and process your content and that your use of the
                service does not violate applicable laws or third-party rights.
              </p>
            </TermsSection>

            <TermsSection
              id="ai-content"
              number={5}
              title="AI-Generated Content"
            >
              <p className={paragraphClass}>
                PromptShorts uses artificial intelligence and automated
                processing to generate transcripts, identify potential clips,
                and produce short-form video content.
              </p>
              <p className={paragraphClass}>
                AI-generated results may be incomplete, inaccurate, misleading,
                or unsuitable for your intended purpose. We do not guarantee the
                accuracy, quality, originality, or suitability of generated
                content.
              </p>
              <p className={paragraphClass}>
                You are responsible for reviewing, editing, and approving all
                generated content before publishing, distributing, or otherwise
                using it.
              </p>
            </TermsSection>

            <TermsSection
              id="retention"
              number={6}
              title="Video Processing and Retention"
            >
              <p className={paragraphClass}>
                You authorize PromptShorts to process uploaded videos and
                related content using the systems and third-party providers
                necessary to deliver the requested features.
              </p>

              <div className="mt-5 flex items-start gap-4 rounded-2xl border border-[#6a4dff]/30 bg-[#6a4dff]/[0.05] p-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#6a4dff] text-white shadow-md shadow-[#6a4dff]/25">
                  <Clock3 size={19} />
                </span>
                <div>
                  <p className="text-sm font-semibold heading-color">
                    24-hour retention period
                  </p>
                  <p className="mt-1 text-sm leading-6 secondary-text-color">
                    Uploaded source videos and generated clips are retained for
                    24 hours from the creation of the processing job. After this
                    period, our automated cleanup process removes the associated
                    files and video record.
                  </p>
                </div>
              </div>

              <p className={paragraphClass}>
                Cleanup runs periodically, so deletion may occur shortly after
                the retention period expires rather than at the exact expiration
                time. You should download or save any generated content you wish
                to keep before the retention period ends.
              </p>
              <p className={paragraphClass}>
                PromptShorts does not guarantee permanent storage, backup, or
                continued availability of uploaded videos or generated clips.
              </p>
            </TermsSection>

            <TermsSection
              id="payments"
              number={7}
              title="Subscriptions and Payments"
            >
              <p className={paragraphClass}>
                PromptShorts may offer free and paid subscription plans.
                Available features, usage limits, subscription prices, and
                billing terms are presented on our pricing page or during
                checkout.
              </p>
              <p className={paragraphClass}>
                Paid subscriptions are processed through Polar. By purchasing a
                subscription, you agree to the applicable payment and billing
                terms presented during checkout.
              </p>

              <div className="mt-5 flex items-start gap-4 rounded-2xl border border-red-500/25 bg-red-500/[0.05] p-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-500 text-white shadow-md shadow-red-500/25">
                  <AlertCircle size={19} />
                </span>
                <div>
                  <p className="text-sm font-semibold heading-color">
                    All payments are non-refundable
                  </p>
                  <p className="mt-1 text-sm leading-6 secondary-text-color">
                    Once a payment is made, it is final and cannot be refunded.
                    See our{" "}
                    <Link href="/refund-policy" className={linkClass}>
                      Refund Policy
                    </Link>{" "}
                    for details.
                  </p>
                </div>
              </div>

              <ul className={listClass}>
                <li>
                  Your subscription may be subject to recurring billing as
                  disclosed during checkout.
                </li>
                <li>
                  Subscription features and processing limits depend on your
                  selected plan.
                </li>
                <li>
                  Changes to subscription pricing or plans will be communicated
                  as required by applicable law.
                </li>
                <li>
                  Cancellation, renewal, and refund conditions are subject to
                  the terms presented during checkout and applicable law.
                </li>
              </ul>
              <p className={paragraphClass}>
                We do not independently control payment processing performed by
                Polar. Payment-related information is handled in accordance with
                Polar&apos;s applicable policies and terms.
              </p>
            </TermsSection>

            <TermsSection
              id="availability"
              number={8}
              title="Service Availability and Changes"
            >
              <p className={paragraphClass}>
                We aim to keep PromptShorts available and reliable, but we do
                not guarantee uninterrupted access or error-free operation.
              </p>
              <p className={paragraphClass}>
                Features may be modified, temporarily suspended, or discontinued
                when necessary for maintenance, security, technical
                improvements, or business reasons.
              </p>
            </TermsSection>

            <TermsSection
              id="third-party"
              number={9}
              title="Third-Party Services"
            >
              <p className={paragraphClass}>
                PromptShorts relies on third-party services for functions such
                as authentication, transcription, AI processing, file storage,
                email delivery, and payment processing.
              </p>
              <p className={paragraphClass}>
                Your use of third-party services may also be subject to their
                respective terms, conditions, and privacy policies. PromptShorts
                is not responsible for independent services outside our control.
              </p>
            </TermsSection>

            <TermsSection
              id="termination"
              number={10}
              title="Suspension and Termination"
            >
              <p className={paragraphClass}>
                You may stop using PromptShorts at any time. You may also
                contact us to request account deletion.
              </p>
              <p className={paragraphClass}>
                We may suspend or terminate access if you materially violate
                these Terms, misuse the service, create security risks, or if we
                are required to do so by law.
              </p>
              <p className={paragraphClass}>
                Following account termination, information may be deleted or
                retained as described in our{" "}
                <Link href="/privacy-policy" className={linkClass}>
                  Privacy Policy
                </Link>{" "}
                and as required for legitimate operational or legal purposes.
              </p>
            </TermsSection>

            <TermsSection
              id="warranties"
              number={11}
              title="Disclaimer of Warranties"
            >
              <p className={paragraphClass}>
                To the extent permitted by applicable law, PromptShorts is
                provided on an &quot;as is&quot; and &quot;as available&quot;
                basis, without warranties of any kind, whether express or
                implied.
              </p>
              <p className={paragraphClass}>
                We do not warrant that the service will meet every requirement,
                that processing will always succeed, or that AI-generated
                results will be accurate or suitable for a particular purpose.
              </p>
            </TermsSection>

            <TermsSection
              id="liability"
              number={12}
              title="Limitation of Liability"
            >
              <p className={paragraphClass}>
                To the maximum extent permitted by applicable law, PromptShorts
                will not be liable for indirect, incidental, special,
                consequential, or punitive damages, or for loss of profits,
                revenue, data, or business opportunities arising from your use
                of or inability to use the service.
              </p>
              <p className={paragraphClass}>
                Nothing in these Terms excludes or limits liability that cannot
                legally be excluded or limited under applicable law.
              </p>
            </TermsSection>

            <TermsSection
              id="changes"
              number={13}
              title="Changes to These Terms"
            >
              <p className={paragraphClass}>
                We may update these Terms as PromptShorts develops. Updated
                Terms will be published on this page with a revised date. Where
                required by applicable law, we will provide additional notice of
                material changes.
              </p>
              <p className={paragraphClass}>
                Your continued use of PromptShorts after updated Terms take
                effect constitutes acceptance of the revised Terms, to the
                extent permitted by law.
              </p>
            </TermsSection>

            <TermsSection id="contact" number={14} title="Contact">
              <p className={paragraphClass}>
                If you have questions about these Terms, contact us through our
                Support page.
              </p>

              <Link
                href="/support"
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#6a4dff] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#6a4dff]/25 transition hover:bg-[#5638e8] hover:shadow-[#6a4dff]/35"
              >
                <LifeBuoy size={17} />
                Contact support
              </Link>
            </TermsSection>
          </div>
        </div>
      </article>
    </main>
  );
}
