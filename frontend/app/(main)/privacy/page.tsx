import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy | PromptShorts",
  description:
    "Learn how PromptShorts collects, uses, stores, and protects your information.",
};

const headingClass = "mt-10 text-xl font-semibold text-gray-900";
const paragraphClass = "mt-3 leading-7 text-gray-600";
const listClass = "mt-3 list-disc space-y-2 pl-6 leading-7 text-gray-600";

export default function PrivacyPolicyPage() {
  return (
    <article className="center-section py-16 sm:px-8">
      <header className="border-b border-gray-200 pb-8">
        <p className="text-sm font-semibold text-[#6a4dff]">LEGAL</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-gray-900">
          Privacy Policy
        </h1>
        <p className="mt-4 text-sm text-gray-500">
          Last updated: December 6, 2026
        </p>
        <p className={paragraphClass}>
          This Privacy Policy explains how PromptShorts collects, uses,
          processes, stores, and shares information when you use our website and
          services.
        </p>
      </header>

      <section>
        <h2 className={headingClass}>1. Information We Collect</h2>
        <p className={paragraphClass}>
          We collect information that you provide directly, information
          generated when you use PromptShorts, and certain information from
          third-party services that you choose to use.
        </p>

        <h3 className="mt-5 font-semibold text-gray-800">
          Account information
        </h3>
        <ul className={listClass}>
          <li>Email address and name.</li>
          <li>
            Password credentials when you register using email and password.
          </li>
          <li>
            Account authentication information when you sign in using Google.
          </li>
          <li>
            Session and account-related information needed to maintain your
            account.
          </li>
        </ul>

        <h3 className="mt-5 font-semibold text-gray-800">
          Uploaded content and processing information
        </h3>
        <ul className={listClass}>
          <li>Video files that you upload to PromptShorts.</li>
          <li>
            Transcripts, generated clips, and related processing information.
          </li>
          <li>Job status, processing duration, and usage information.</li>
        </ul>

        <h3 className="mt-5 font-semibold text-gray-800">
          Subscription information
        </h3>
        <p className={paragraphClass}>
          We maintain subscription and usage information necessary to manage
          your plan, subscription status, and service limits. Payments are
          handled through Paddle, our payment service provider.
        </p>

        <h3 className="mt-5 font-semibold text-gray-800">
          Technical information
        </h3>
        <p className={paragraphClass}>
          Our systems may process technical information such as browser
          requests, session identifiers, service errors, and operational
          information needed to maintain security and reliability.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>2. How We Use Your Information</h2>
        <p className={paragraphClass}>
          We use information for the following purposes:
        </p>
        <ul className={listClass}>
          <li>
            Create and manage your account and authenticate your sessions.
          </li>
          <li>Receive, store temporarily, and process uploaded videos.</li>
          <li>Generate transcripts and AI-assisted short video clips.</li>
          <li>
            Manage subscriptions, usage limits, and billing-related records.
          </li>
          <li>
            Send account-related emails, including verification and
            password-reset messages.
          </li>
          <li>Provide customer support and respond to requests.</li>
          <li>Protect the service, investigate errors, and prevent abuse.</li>
          <li>
            Maintain and improve the reliability and performance of
            PromptShorts.
          </li>
        </ul>
      </section>

      <section>
        <h2 className={headingClass}>
          3. AI Processing and Third-Party Services
        </h2>
        <p className={paragraphClass}>
          PromptShorts relies on third-party service providers to operate
          certain features. Depending on the feature you use, relevant
          information may be shared with:
        </p>
        <ul className={listClass}>
          <li>
            <strong>OpenAI:</strong> To process relevant text and generate
            AI-assisted outputs.
          </li>
          <li>
            <strong>Deepgram:</strong> To transcribe uploaded audio and video
            content.
          </li>
          <li>
            <strong>Cloudflare R2:</strong> To temporarily store uploaded video
            files and generated clips.
          </li>
          <li>
            <strong>Google:</strong> To authenticate users who choose Google
            sign-in.
          </li>
          <li>
            <strong>Resend:</strong> To deliver account-related emails.
          </li>
          <li>
            <strong>Paddle:</strong> To process subscription payments and
            related billing operations.
          </li>
        </ul>
        <p className={paragraphClass}>
          These providers process information as necessary to deliver their
          services and are subject to their own terms and privacy policies.
          Their handling of information may also be governed by agreements with
          PromptShorts.
        </p>
        <p className={paragraphClass}>
          AI-generated transcripts and clips may contain errors or inaccuracies.
          You are responsible for reviewing generated content before using or
          publishing it.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>4. Video Storage and Retention</h2>
        <p className={paragraphClass}>
          Uploaded videos and generated clips are stored temporarily to perform
          the processing requested by you.
        </p>
        <p className={paragraphClass}>
          <strong>
            Our current retention period is 24 hours from the creation of the
            video processing job.
          </strong>{" "}
          After this period, our automated cleanup process removes the
          associated source video, generated clip files, and corresponding video
          record from our systems.
        </p>
        <p className={paragraphClass}>
          Cleanup runs periodically, so deletion may not occur at the exact
          moment the 24-hour period expires. Temporary technical copies or
          information retained by third-party providers may be subject to those
          providers&apos; own retention practices.
        </p>
        <p className={paragraphClass}>
          Account information, subscription records, and other information
          necessary to operate the service may be retained for as long as your
          account remains active or as otherwise necessary for legitimate
          operational, security, or legal purposes.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>5. Cookies and Sessions</h2>
        <p className={paragraphClass}>
          PromptShorts uses session cookies to authenticate users and maintain
          signed-in sessions. These cookies help protect access to your account
          and allow the service to function.
        </p>
        <p className={paragraphClass}>
          You can control cookies through your browser settings. Disabling
          necessary cookies may prevent you from signing in or using certain
          features.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>6. How We Share Information</h2>
        <p className={paragraphClass}>
          We do not sell your personal information. We may share information in
          the following circumstances:
        </p>
        <ul className={listClass}>
          <li>
            With the service providers described in this policy, when necessary
            to operate PromptShorts.
          </li>
          <li>
            When required to comply with applicable laws, regulations, legal
            processes, or valid governmental requests.
          </li>
          <li>
            When necessary to protect the rights, safety, security, or property
            of PromptShorts, our users, or others.
          </li>
          <li>
            In connection with a business transfer, merger, acquisition, or
            restructuring, where permitted by applicable law.
          </li>
        </ul>
      </section>

      <section>
        <h2 className={headingClass}>7. Data Security</h2>
        <p className={paragraphClass}>
          We use technical and organizational measures designed to protect
          information against unauthorized access, alteration, disclosure, and
          destruction. These measures include password hashing, protected
          authentication sessions, and access controls.
        </p>
        <p className={paragraphClass}>
          However, no online service or method of electronic storage is
          completely secure. We cannot guarantee absolute security.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>8. Your Choices and Requests</h2>
        <p className={paragraphClass}>
          You can contact us to request information about your personal data,
          correct inaccurate account information, or request account or data
          deletion, subject to applicable legal and operational requirements.
        </p>
        <p className={paragraphClass}>
          Some information may need to be retained where required for security,
          billing, legal, or legitimate operational purposes.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>9. Children&apos;s Privacy</h2>
        <p className={paragraphClass}>
          PromptShorts is not designed for children who are not legally
          permitted to use the service under applicable law. We do not knowingly
          collect personal information from children in violation of applicable
          legal requirements.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>10. Changes to This Policy</h2>
        <p className={paragraphClass}>
          We may update this Privacy Policy from time to time. When we make
          changes, we will update the date at the top of this page. Continued
          use of PromptShorts after an updated policy becomes effective is
          subject to the revised policy, to the extent permitted by law.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>11. Contact Us</h2>
        <p className={paragraphClass}>
          If you have questions, concerns, or requests regarding this Privacy
          Policy or your personal information, contact us through our{" "}
          <Link
            href="/support"
            className="font-medium text-[#6a4dff] hover:underline"
          >
            Support page
          </Link>
          .
        </p>
      </section>
    </article>
  );
}
