import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "About the Founder | PromptShorts",
  description:
    "Meet the founder of PromptShorts and learn about the vision behind the company.",
};

export default function AboutPage() {
  return (
    <main className="py-14 sm:px-8 sm:py-20">
      <div className="center-section">
        <div className="grid items-center gap-10 md:grid-cols-[260px_1fr] md:gap-14">
          <div className="mx-auto w-full max-w-[220px] md:max-w-none">
            <div className="relative aspect-square overflow-hidden rounded-2xl border border-color shadow-sm">
              <Image
                src="/assets/developer.jpg"
                alt="Founder of PromptShorts"
                fill
                priority
                sizes="(max-width: 768px) 220px, 260px"
                className="object-cover"
              />
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#6a4dff]">
              About the Founder
            </p>

            <h1 className="mt-3 text-3xl font-bold tracking-tight heading-color sm:text-4xl">
              Muhammad Kazim Raza
            </h1>

            <p className="mt-4 text-2xl font-semibold heading-color">
              Building with purpose. Thinking globally.
            </p>

            <p className="mt-5 leading-7 secondary-text-color">
              I&apos;m an electrical engineer from Pakistan with a passion for
              technology, software engineering, and building solutions to
              real-world problems. I founded PromptShorts with the belief that
              useful software should make people&apos;s work easier and help
              them focus on what matters most.
            </p>

            <p className="mt-4 leading-7 secondary-text-color">
              Today, I&apos;m building PromptShorts independently, starting with
              AI-powered video clipping for podcasters. My ambition is to grow
              it into a profitable, sustainable technology business and
              gradually expand its products and services to serve a much broader
              market.
            </p>

            <p className="mt-4 leading-7 secondary-text-color">
              My long-term vision goes beyond a single product. I want to build
              a globally recognized technology company through meaningful
              innovation, strong partnerships, and products that solve genuine
              problems.
            </p>
          </div>
        </div>

        <section className="mt-14 rounded-2xl border border-color bg-gray-50 p-6 sm:p-8">
          <h2 className="text-xl font-semibold heading-color">
            Building the future together
          </h2>

          <p className="mt-3 leading-7 secondary-text-color">
            I&apos;m currently building PromptShorts on my own and am open to
            connecting with people who share this ambition. I&apos;m
            particularly interested in finding:
          </p>

          <ul className="mt-4 list-disc space-y-2 pl-6 leading-7 secondary-text-color">
            <li>
              A committed technical or business co-founder, particularly someone
              from the United States, United Kingdom, or Europe. All genders are
              welcome.
            </li>
            <li>
              Strategic partners who can contribute to the company&apos;s growth
              and expansion.
            </li>
            <li>
              Investors interested in supporting a long-term software business
              with global ambitions.
            </li>
          </ul>

          <p className="mt-5 leading-7 secondary-text-color">
            If you share this vision and believe we could build something
            meaningful together, I&apos;d be glad to hear from you.
          </p>

          <a
            href="mailto:mkazimraza106@gmail.com?subject=PromptShorts%20-%20Business%20Collaboration"
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-[#6a4dff] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Contact Me
          </a>
          <p className="mt-3 text-sm secondary-text-color">
            Or email directly:{" "}
            <a
              href="mailto:mkazimraza106@gmail.com"
              className="font-medium text-[#6a4dff] hover:underline"
            >
              mkazimraza106@gmail.com
            </a>
          </p>
        </section>
      </div>
    </main>
  );
}
