import Link from "next/link";

const steps = [
  {
    number: "01",
    title: "Upload your podcast",
    description:
      "Upload your original podcast recording, whether it's a solo recording or a conversation with multiple speakers.",
  },
  {
    number: "02",
    title: "Tell AI what to find",
    description:
      "Describe the conversations, topics, questions, or interesting moments you want to turn into short-form content.",
  },
  {
    number: "03",
    title: "Get vertical video clips",
    description:
      "PromptShorts identifies relevant moments and transforms them into vertical 9:16 videos, ready for Reels, YouTube Shorts, and TikTok.",
  },
];

export default function MarketingHome() {
  return (
    <main className="app-background">
      {/* Hero */}
      <section className="px-6 py-28 text-center sm:py-36">
        <div className="center-section">
          <p className="mb-6 text-sm font-semibold uppercase tracking-[0.18em] text-[#6a4dff]">
            AI-powered podcast to short-form video
          </p>

          <h1 className="heading-color mx-auto max-w-4xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl sm:leading-[1.12]">
            Turn your podcasts into{" "}
            <span className="text-[#6a4dff]">
              vertical videos ready to share.
            </span>
          </h1>

          <p className="secondary-text-color mx-auto mt-7 max-w-2xl text-lg leading-8">
            PromptShorts finds the moments worth sharing in your long-form
            podcast recordings and transforms them into vertical 9:16 video
            clips for Instagram Reels, YouTube Shorts, and TikTok.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <span className="rounded-full border border-color px-4 py-2 text-sm font-medium secondary-text-color">
              Vertical 9:16 format
            </span>
            <span className="rounded-full border border-color px-4 py-2 text-sm font-medium secondary-text-color">
              AI-powered clip selection
            </span>
            <span className="rounded-full border border-color px-4 py-2 text-sm font-medium secondary-text-color">
              Social-media ready
            </span>
          </div>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/login"
              className="button-color rounded-lg px-8 py-3.5 font-semibold text-white transition hover:opacity-90"
            >
              Create your first clips
            </Link>

            <Link
              href="/pricing"
              className="surface-background rounded-lg border border-color px-8 py-3.5 font-semibold heading-color transition hover:border-[#6a4dff]"
            >
              View pricing
            </Link>
          </div>
        </div>
      </section>

      {/* Explain the output */}
      <section className="surface-background border-y border-color px-6 py-20 sm:py-24">
        <div className="center-section">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="heading-color text-3xl font-bold tracking-tight sm:text-4xl">
              Not just shorter videos. A vertical format built for social media.
            </h2>

            <p className="secondary-text-color mt-5 text-base leading-8">
              Your original podcast is typically recorded in a horizontal
              format. PromptShorts extracts meaningful moments and reframes them
              into portrait-oriented 9:16 clips, the format viewers expect when
              scrolling through short-form video platforms.
            </p>
          </div>

          <div className="mx-auto mt-12 grid max-w-3xl gap-6 sm:grid-cols-2">
            <div className="rounded-2xl border border-color p-6">
              <p className="text-sm font-semibold uppercase tracking-wider secondary-text-color">
                Original recording
              </p>
              <div className="mt-5 flex aspect-video items-center justify-center rounded-xl bg-gray-200">
                <span className="text-sm font-semibold text-gray-600">
                  Horizontal 16:9
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-[#6a4dff]/30 p-6">
              <p className="text-sm font-semibold uppercase tracking-wider text-[#6a4dff]">
                Generated short-form clip
              </p>
              <div className="mt-5 flex justify-center">
                <div className="flex aspect-[9/16] w-32 items-center justify-center rounded-xl bg-[#6a4dff]/10">
                  <span className="text-center text-sm font-semibold text-[#6a4dff]">
                    Vertical
                    <br />
                    9:16
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 py-20 sm:py-24">
        <div className="center-section">
          <div className="mb-14 text-center">
            <h2 className="heading-color text-3xl font-bold tracking-tight sm:text-4xl">
              From podcast recording to vertical clips.
            </h2>

            <p className="secondary-text-color mt-4">
              Three simple steps to create short-form content from your
              long-form recordings.
            </p>
          </div>

          <div className="grid gap-10 md:grid-cols-3 md:gap-12">
            {steps.map((step) => (
              <div key={step.number}>
                <p className="mb-5 text-sm font-bold tracking-widest text-[#6a4dff]">
                  {step.number}
                </p>

                <h3 className="heading-color text-xl font-semibold">
                  {step.title}
                </h3>

                <p className="secondary-text-color mt-3 leading-7">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="surface-background border-t border-color px-6 py-24 text-center sm:py-28">
        <div className="center-section">
          <h2 className="heading-color mx-auto max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            Make every great podcast moment shareable.
          </h2>

          <p className="secondary-text-color mx-auto mt-5 max-w-xl leading-7">
            Turn meaningful conversations into vertical videos designed for the
            platforms where short-form content belongs.
          </p>

          <Link
            href="/login"
            className="button-color mt-8 inline-flex rounded-lg px-8 py-3.5 font-semibold text-white transition hover:opacity-90"
          >
            Get started
          </Link>
        </div>
      </section>
    </main>
  );
}
