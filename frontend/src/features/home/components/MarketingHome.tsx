import Link from "next/link";

const steps = [
  {
    number: "01",
    title: "Upload your video",
    description: "Upload your podcast recording directly to PromptShorts.",
  },
  {
    number: "02",
    title: "Describe what matters",
    description:
      "Tell AI what kind of moments, conversations, or topics you want to find.",
  },
  {
    number: "03",
    title: "Get your clips",
    description:
      "Preview the generated clips and download the moments worth sharing.",
  },
];

export default function MarketingHome() {
  return (
    <main className="app-background">
      {/* Hero */}
      <section className="px-6 py-28 text-center sm:py-36">
        <div className="center-section">
          <p className="mb-6 text-sm font-semibold uppercase tracking-[0.18em] text-[#6a4dff]">
            AI-powered podcast clipping
          </p>

          <h1 className="heading-color mx-auto max-w-4xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl sm:leading-[1.12]">
            Turn long podcast videos into{" "}
            <span className="text-[#6a4dff]">short clips worth sharing.</span>
          </h1>

          <p className="secondary-text-color mx-auto mt-7 max-w-2xl text-lg leading-8">
            Find the moments that matter in your recordings. Tell AI what
            you&apos;re looking for and turn your podcast into short-form clips
            ready to share.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/login"
              className="button-color rounded-lg px-8 py-3.5 font-semibold text-white transition hover:opacity-90"
            >
              Create your first clips
            </Link>

            <Link
              href="/pricing"
              className="surface-background border border-color rounded-lg px-8 py-3.5 font-semibold heading-color transition hover:border-[#6a4dff]"
            >
              View pricing
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="surface-background border-y border-color px-6 py-20 sm:py-24">
        <div className="center-section">
          <div className="mb-14 text-center">
            <h2 className="heading-color text-3xl font-bold tracking-tight sm:text-4xl">
              From recording to clips.
            </h2>

            <p className="secondary-text-color mt-4">
              Three simple steps. No manual searching through hours of footage.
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
      <section className="px-6 py-24 text-center sm:py-28">
        <div className="center-section">
          <h2 className="heading-color mx-auto max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            Your next great clip is already in your recording.
          </h2>

          <p className="secondary-text-color mx-auto mt-5 max-w-xl leading-7">
            Spend less time searching through footage and more time sharing your
            best conversations.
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
