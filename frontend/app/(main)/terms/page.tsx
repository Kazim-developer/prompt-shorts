import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service | PromptShorts",
  description:
    "Read the terms and conditions governing your use of PromptShorts.",
};

const headingClass = "mt-10 text-xl font-semibold text-gray-900";
const paragraphClass = "mt-3 leading-7 text-gray-600";
const listClass = "mt-3 list-disc space-y-2 pl-6 leading-7 text-gray-600";

export default function TermsOfServicePage() {
  return (
    <article className="center-section py-16 ">
      <header className="border-b border-gray-200 pb-8">
        <p className="text-sm font-semibold text-[#6a4dff]">LEGAL</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-gray-900">
          Terms of Service
        </h1>
        <p className="mt-4 text-sm text-gray-500">
          Last updated: December 6, 2026
        </p>
        <p className={paragraphClass}>
          These Terms of Service govern your access to and use of PromptShorts.
          By creating an account or using our services, you agree to these
          terms. If you do not agree, do not use PromptShorts.
        </p>
      </header>

      <section>
        <h2 className={headingClass}>1. About PromptShorts</h2>
        <p className={paragraphClass}>
          PromptShorts is an AI-assisted video processing service that helps
          users turn longer video recordings, including podcast recordings, into
          shorter clips. Features may include video uploads, transcription,
          AI-assisted clip selection, and generated video clips.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>2. Eligibility and Accounts</h2>
        <p className={paragraphClass}>
          You may use PromptShorts only if you are legally permitted to enter
          into these Terms under the laws applicable to you.
        </p>
        <p className={paragraphClass}>You agree to:</p>
        <ul className={listClass}>
          <li>Provide accurate and current registration information.</li>
          <li>Keep your account credentials confidential.</li>
          <li>Be responsible for activity conducted through your account.</li>
          <li>Notify us if you suspect unauthorized access to your account.</li>
          <li>Use the service in compliance with applicable laws.</li>
        </ul>
        <p className={paragraphClass}>
          We may restrict or suspend access when reasonably necessary to protect
          the service, users, or our systems, or to address violations of these
          Terms.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>3. Acceptable Use</h2>
        <p className={paragraphClass}>You agree not to use PromptShorts to:</p>
        <ul className={listClass}>
          <li>Upload content that you do not have the legal right to use.</li>
          <li>
            Violate another person&apos;s intellectual property, privacy, or
            other legal rights.
          </li>
          <li>Upload or distribute unlawful, harmful, or abusive content.</li>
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
            Use the service for fraudulent, deceptive, or otherwise unlawful
            purposes.
          </li>
        </ul>
      </section>

      <section>
        <h2 className={headingClass}>4. Your Content and Ownership</h2>
        <p className={paragraphClass}>
          You retain ownership of the videos and other content that you upload
          to PromptShorts, subject to any rights held by other parties.
        </p>
        <p className={paragraphClass}>
          You grant PromptShorts a limited, non-exclusive right to host,
          reproduce, transmit, and process your content as necessary to provide,
          maintain, and secure the services you request.
        </p>
        <p className={paragraphClass}>
          This permission is limited to operating the service and does not
          transfer ownership of your content to PromptShorts.
        </p>
        <p className={paragraphClass}>
          You represent that you have the rights and permissions necessary to
          upload and process your content and that your use of the service does
          not violate applicable laws or third-party rights.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>5. AI-Generated Content</h2>
        <p className={paragraphClass}>
          PromptShorts uses artificial intelligence and automated processing to
          generate transcripts, identify potential clips, and produce short-form
          video content.
        </p>
        <p className={paragraphClass}>
          AI-generated results may be incomplete, inaccurate, misleading, or
          unsuitable for your intended purpose. We do not guarantee the
          accuracy, quality, originality, or suitability of generated content.
        </p>
        <p className={paragraphClass}>
          You are responsible for reviewing, editing, and approving all
          generated content before publishing, distributing, or otherwise using
          it.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>6. Video Processing and Retention</h2>
        <p className={paragraphClass}>
          You authorize PromptShorts to process uploaded videos and related
          content using the systems and third-party providers necessary to
          deliver the requested features.
        </p>
        <p className={paragraphClass}>
          Uploaded source videos and generated clips are retained for{" "}
          <strong>24 hours from the creation of the processing job</strong>.
          After this period, our automated cleanup process removes the
          associated files and video record.
        </p>
        <p className={paragraphClass}>
          Cleanup runs periodically, so deletion may occur shortly after the
          retention period expires rather than at the exact expiration time. You
          should download or save any generated content you wish to keep before
          the retention period ends.
        </p>
        <p className={paragraphClass}>
          PromptShorts does not guarantee permanent storage, backup, or
          continued availability of uploaded videos or generated clips.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>7. Subscriptions and Payments</h2>
        <p className={paragraphClass}>
          PromptShorts may offer free and paid subscription plans. Available
          features, usage limits, subscription prices, and billing terms are
          presented on our pricing page or during checkout.
        </p>
        <p className={paragraphClass}>
          Paid subscriptions are processed through Paddle. By purchasing a
          subscription, you agree to the applicable payment and billing terms
          presented during checkout.
        </p>
        <ul className={listClass}>
          <li>
            Your subscription may be subject to recurring billing as disclosed
            during checkout.
          </li>
          <li>
            Subscription features and processing limits depend on your selected
            plan.
          </li>
          <li>
            Changes to subscription pricing or plans will be communicated as
            required by applicable law.
          </li>
          <li>
            Cancellation, renewal, and refund conditions are subject to the
            terms presented during checkout and applicable law.
          </li>
        </ul>
        <p className={paragraphClass}>
          We do not independently control payment processing performed by
          Paddle. Payment-related information is handled in accordance with
          Paddle&apos;s applicable policies and terms.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>8. Service Availability and Changes</h2>
        <p className={paragraphClass}>
          We aim to keep PromptShorts available and reliable, but we do not
          guarantee uninterrupted access or error-free operation.
        </p>
        <p className={paragraphClass}>
          Features may be modified, temporarily suspended, or discontinued when
          necessary for maintenance, security, technical improvements, or
          business reasons.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>9. Third-Party Services</h2>
        <p className={paragraphClass}>
          PromptShorts relies on third-party services for functions such as
          authentication, transcription, AI processing, file storage, email
          delivery, and payment processing.
        </p>
        <p className={paragraphClass}>
          Your use of third-party services may also be subject to their
          respective terms, conditions, and privacy policies. PromptShorts is
          not responsible for independent services outside our control.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>10. Suspension and Termination</h2>
        <p className={paragraphClass}>
          You may stop using PromptShorts at any time. You may also contact us
          to request account deletion.
        </p>
        <p className={paragraphClass}>
          We may suspend or terminate access if you materially violate these
          Terms, misuse the service, create security risks, or if we are
          required to do so by law.
        </p>
        <p className={paragraphClass}>
          Following account termination, information may be deleted or retained
          as described in our{" "}
          <Link
            href="/privacy"
            className="font-medium text-[#6a4dff] hover:underline"
          >
            Privacy Policy
          </Link>{" "}
          and as required for legitimate operational or legal purposes.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>11. Disclaimer of Warranties</h2>
        <p className={paragraphClass}>
          To the extent permitted by applicable law, PromptShorts is provided on
          an &quot;as is&quot; and &quot;as available&quot; basis, without
          warranties of any kind, whether express or implied.
        </p>
        <p className={paragraphClass}>
          We do not warrant that the service will meet every requirement, that
          processing will always succeed, or that AI-generated results will be
          accurate or suitable for a particular purpose.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>12. Limitation of Liability</h2>
        <p className={paragraphClass}>
          To the maximum extent permitted by applicable law, PromptShorts will
          not be liable for indirect, incidental, special, consequential, or
          punitive damages, or for loss of profits, revenue, data, or business
          opportunities arising from your use of or inability to use the
          service.
        </p>
        <p className={paragraphClass}>
          Nothing in these Terms excludes or limits liability that cannot
          legally be excluded or limited under applicable law.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>13. Changes to These Terms</h2>
        <p className={paragraphClass}>
          We may update these Terms as PromptShorts develops. Updated Terms will
          be published on this page with a revised date. Where required by
          applicable law, we will provide additional notice of material changes.
        </p>
        <p className={paragraphClass}>
          Your continued use of PromptShorts after updated Terms take effect
          constitutes acceptance of the revised Terms, to the extent permitted
          by law.
        </p>
      </section>

      <section>
        <h2 className={headingClass}>14. Contact</h2>
        <p className={paragraphClass}>
          If you have questions about these Terms, contact us through our{" "}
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
