import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  Clock3,
  Cookie,
  KeyRound,
  LifeBuoy,
  ShieldCheck,
  Trash2,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | PromptShorts",
  description:
    "Learn how PromptShorts collects, uses, stores, and protects your information.",
};

const paragraphClass = "mt-3 leading-7 secondary-text-color";
const listClass =
  "mt-3 list-disc space-y-2 pl-6 leading-7 secondary-text-color marker:text-[#6a4dff]";
const subheadingClass = "mt-7 text-base font-semibold heading-color";

const sections = [
  { id: "information-we-collect", title: "Information we collect" },
  { id: "how-we-use", title: "How we use your information" },
  { id: "third-party-services", title: "AI processing and third parties" },
  { id: "retention", title: "Video storage and retention" },
  { id: "cookies", title: "Cookies and sessions" },
  { id: "sharing", title: "How we share information" },
  { id: "security", title: "Data security" },
  { id: "your-choices", title: "Your choices and requests" },
  { id: "children", title: "Children's privacy" },
  { id: "changes", title: "Changes to this policy" },
  { id: "contact", title: "Contact us" },
];

const highlights = [
  {
    icon: ShieldCheck,
    title: "We never sell your data",
    description: "Your personal information is not sold. Ever.",
  },
  {
    icon: Trash2,
    title: "Videos deleted in 24 hours",
    description: "Uploads and generated clips are automatically removed.",
  },
  {
    icon: KeyRound,
    title: "Protected accounts",
    description: "Passwords are hashed and sessions are protected.",
  },
  {
    icon: Cookie,
    title: "Session cookies only",
    description: "Used to keep you signed in and your account safe.",
  },
];

const providers = [
  {
    name: "OpenAI",
    purpose: "To process relevant text and generate AI-assisted outputs.",
  },
  {
    name: "Deepgram",
    purpose: "To transcribe uploaded audio and video content.",
  },
  {
    name: "Cloudflare R2",
    purpose: "To temporarily store uploaded video files and generated clips.",
  },
  {
    name: "Google",
    purpose: "To authenticate users who choose Google sign-in.",
  },
  {
    name: "Resend",
    purpose: "To deliver account-related emails.",
  },
  {
    name: "Polar",
    purpose: "To process subscription payments and related billing operations.",
  },
];

function PolicySection({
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

export default function PrivacyPolicyPage() {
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
            <ShieldCheck size={14} />
            Legal
          </span>

          <h1 className="mt-5 text-4xl font-bold tracking-tight heading-color sm:text-5xl">
            Privacy Policy
          </h1>

          <p className="mt-3 inline-flex items-center gap-1.5 text-sm secondary-text-color">
            <Clock3 size={14} />
            Last updated: December 6, 2026
          </p>

          <p className="mx-auto mt-5 max-w-2xl leading-7 secondary-text-color">
            This Privacy Policy explains how PromptShorts collects, uses,
            processes, stores, and shares information when you use our website
            and services.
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

          {/* Policy content */}
          <div className="min-w-0">
            <PolicySection
              id="information-we-collect"
              number={1}
              title="Information We Collect"
            >
              <p className={paragraphClass}>
                We collect information that you provide directly, information
                generated when you use PromptShorts, and certain information
                from third-party services that you choose to use.
              </p>

              <h3 className={subheadingClass}>Account information</h3>
              <ul className={listClass}>
                <li>Email address and name.</li>
                <li>
                  Password credentials when you register using email and
                  password.
                </li>
                <li>
                  Account authentication information when you sign in using
                  Google.
                </li>
                <li>
                  Session and account-related information needed to maintain
                  your account.
                </li>
              </ul>

              <h3 className={subheadingClass}>
                Uploaded content and processing information
              </h3>
              <ul className={listClass}>
                <li>Video files that you upload to PromptShorts.</li>
                <li>
                  Transcripts, generated clips, and related processing
                  information.
                </li>
                <li>Job status, processing duration, and usage information.</li>
              </ul>

              <h3 className={subheadingClass}>Subscription information</h3>
              <p className={paragraphClass}>
                We maintain subscription and usage information necessary to
                manage your plan, subscription status, and service limits.
                Payments are handled through Polar, our payment service
                provider.
              </p>

              <h3 className={subheadingClass}>Technical information</h3>
              <p className={paragraphClass}>
                Our systems may process technical information such as browser
                requests, session identifiers, service errors, and operational
                information needed to maintain security and reliability.
              </p>
            </PolicySection>

            <PolicySection
              id="how-we-use"
              number={2}
              title="How We Use Your Information"
            >
              <p className={paragraphClass}>
                We use information for the following purposes:
              </p>
              <ul className={listClass}>
                <li>
                  Create and manage your account and authenticate your sessions.
                </li>
                <li>
                  Receive, store temporarily, and process uploaded videos.
                </li>
                <li>Generate transcripts and AI-assisted short video clips.</li>
                <li>
                  Manage subscriptions, usage limits, and billing-related
                  records.
                </li>
                <li>
                  Send account-related emails, including verification and
                  password-reset messages.
                </li>
                <li>Provide customer support and respond to requests.</li>
                <li>
                  Protect the service, investigate errors, and prevent abuse.
                </li>
                <li>
                  Maintain and improve the reliability and performance of
                  PromptShorts.
                </li>
              </ul>
            </PolicySection>

            <PolicySection
              id="third-party-services"
              number={3}
              title="AI Processing and Third-Party Services"
            >
              <p className={paragraphClass}>
                PromptShorts relies on third-party service providers to operate
                certain features. Depending on the feature you use, relevant
                information may be shared with:
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {providers.map((provider) => (
                  <div
                    key={provider.name}
                    className="surface-background rounded-xl border border-color p-4"
                  >
                    <p className="text-sm font-semibold text-[#6a4dff]">
                      {provider.name}
                    </p>
                    <p className="mt-1 text-sm leading-6 secondary-text-color">
                      {provider.purpose}
                    </p>
                  </div>
                ))}
              </div>

              <p className={paragraphClass}>
                These providers process information as necessary to deliver
                their services and are subject to their own terms and privacy
                policies. Their handling of information may also be governed by
                agreements with PromptShorts.
              </p>
              <p className={paragraphClass}>
                AI-generated transcripts and clips may contain errors or
                inaccuracies. You are responsible for reviewing generated
                content before using or publishing it.
              </p>
            </PolicySection>

            <PolicySection
              id="retention"
              number={4}
              title="Video Storage and Retention"
            >
              <p className={paragraphClass}>
                Uploaded videos and generated clips are stored temporarily to
                perform the processing requested by you.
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
                    Our current retention period is 24 hours from the creation
                    of the video processing job. After this period, our
                    automated cleanup process removes the associated source
                    video, generated clip files, and corresponding video record
                    from our systems.
                  </p>
                </div>
              </div>

              <p className={paragraphClass}>
                Cleanup runs periodically, so deletion may not occur at the
                exact moment the 24-hour period expires. Temporary technical
                copies or information retained by third-party providers may be
                subject to those providers&apos; own retention practices.
              </p>
              <p className={paragraphClass}>
                Account information, subscription records, and other information
                necessary to operate the service may be retained for as long as
                your account remains active or as otherwise necessary for
                legitimate operational, security, or legal purposes.
              </p>
            </PolicySection>

            <PolicySection id="cookies" number={5} title="Cookies and Sessions">
              <p className={paragraphClass}>
                PromptShorts uses session cookies to authenticate users and
                maintain signed-in sessions. These cookies help protect access
                to your account and allow the service to function.
              </p>
              <p className={paragraphClass}>
                You can control cookies through your browser settings. Disabling
                necessary cookies may prevent you from signing in or using
                certain features.
              </p>
            </PolicySection>

            <PolicySection
              id="sharing"
              number={6}
              title="How We Share Information"
            >
              <p className={paragraphClass}>
                We do not sell your personal information. We may share
                information in the following circumstances:
              </p>
              <ul className={listClass}>
                <li>
                  With the service providers described in this policy, when
                  necessary to operate PromptShorts.
                </li>
                <li>
                  When required to comply with applicable laws, regulations,
                  legal processes, or valid governmental requests.
                </li>
                <li>
                  When necessary to protect the rights, safety, security, or
                  property of PromptShorts, our users, or others.
                </li>
                <li>
                  In connection with a business transfer, merger, acquisition,
                  or restructuring, where permitted by applicable law.
                </li>
              </ul>
            </PolicySection>

            <PolicySection id="security" number={7} title="Data Security">
              <p className={paragraphClass}>
                We use technical and organizational measures designed to protect
                information against unauthorized access, alteration, disclosure,
                and destruction. These measures include password hashing,
                protected authentication sessions, and access controls.
              </p>
              <p className={paragraphClass}>
                However, no online service or method of electronic storage is
                completely secure. We cannot guarantee absolute security.
              </p>
            </PolicySection>

            <PolicySection
              id="your-choices"
              number={8}
              title="Your Choices and Requests"
            >
              <p className={paragraphClass}>
                You can contact us to request information about your personal
                data, correct inaccurate account information, or request account
                or data deletion, subject to applicable legal and operational
                requirements.
              </p>
              <p className={paragraphClass}>
                Some information may need to be retained where required for
                security, billing, legal, or legitimate operational purposes.
              </p>
            </PolicySection>

            <PolicySection id="children" number={9} title="Children's Privacy">
              <p className={paragraphClass}>
                PromptShorts is not designed for children who are not legally
                permitted to use the service under applicable law. We do not
                knowingly collect personal information from children in
                violation of applicable legal requirements.
              </p>
            </PolicySection>

            <PolicySection
              id="changes"
              number={10}
              title="Changes to This Policy"
            >
              <p className={paragraphClass}>
                We may update this Privacy Policy from time to time. When we
                make changes, we will update the date at the top of this page.
                Continued use of PromptShorts after an updated policy becomes
                effective is subject to the revised policy, to the extent
                permitted by law.
              </p>
            </PolicySection>

            <PolicySection id="contact" number={11} title="Contact Us">
              <p className={paragraphClass}>
                If you have questions, concerns, or requests regarding this
                Privacy Policy or your personal information, contact us through
                our Support page.
              </p>

              <Link
                href="/support"
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#6a4dff] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#6a4dff]/25 transition hover:bg-[#5638e8] hover:shadow-[#6a4dff]/35"
              >
                <LifeBuoy size={17} />
                Contact support
              </Link>
            </PolicySection>
          </div>
        </div>
      </article>
    </main>
  );
}
