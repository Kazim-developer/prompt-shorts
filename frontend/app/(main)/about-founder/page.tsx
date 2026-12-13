import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Globe,
  Handshake,
  Lightbulb,
  Mail,
  MapPin,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";

export const metadata: Metadata = {
  title: "About the Founder | PromptShorts",
  description:
    "Meet the founder of PromptShorts and learn about the vision behind the company.",
};

const EMAIL = "mkazimraza106@gmail.com";
const MAILTO = `mailto:${EMAIL}?subject=PromptShorts%20-%20Business%20Collaboration`;

const principles = [
  {
    icon: Lightbulb,
    title: "Useful software",
    description:
      "Software should make people's work easier and free them to focus on what matters most.",
  },
  {
    icon: Target,
    title: "A sustainable business",
    description:
      "The goal is a profitable, long-term technology business, not a short-lived product.",
  },
  {
    icon: Globe,
    title: "Global ambition",
    description:
      "Starting with podcasters, then gradually expanding products and services to a much broader market.",
  },
];

const lookingFor = [
  {
    icon: Users,
    title: "A co-founder",
    description:
      "A committed technical or business co-founder, particularly someone from the United States, United Kingdom, or Europe. All genders are welcome.",
  },
  {
    icon: Handshake,
    title: "Strategic partners",
    description:
      "People and companies who can contribute to PromptShorts' growth and expansion.",
  },
  {
    icon: TrendingUp,
    title: "Investors",
    description:
      "Investors interested in supporting a long-term software business with global ambitions.",
  },
];

export default function FounderPage() {
  return (
    <main className="app-background relative overflow-hidden">
      {/* ================= Hero ================= */}
      <section className="relative px-6 pb-16 pt-16 sm:pb-24 sm:pt-24">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-0 h-[460px] w-[900px] max-w-full -translate-x-1/2 rounded-full bg-[#6a4dff]/[0.12] blur-[120px]"
        />

        <div className="center-section relative">
          <div className="grid items-center gap-12 md:grid-cols-[300px_1fr] md:gap-16">
            {/* Photo */}
            <div className="mx-auto w-full max-w-[240px] md:max-w-none">
              <div className="relative">
                <div
                  aria-hidden
                  className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-[#6a4dff]/30 via-[#8b6dff]/10 to-transparent blur-xl"
                />
                <div className="relative aspect-square overflow-hidden rounded-3xl border border-color shadow-2xl shadow-[#6a4dff]/20 ring-4 ring-[#6a4dff]/10">
                  <Image
                    src="/assets/developer.jpg"
                    alt="Muhammad Kazim Raza, founder of PromptShorts"
                    fill
                    priority
                    sizes="(max-width: 768px) 240px, 300px"
                    className="object-cover"
                  />
                </div>

                <span className="surface-background absolute -bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-color px-3.5 py-1.5 text-xs font-semibold heading-color shadow-lg">
                  <span className="size-2 rounded-full bg-emerald-500" />
                  Open to collaboration
                </span>
              </div>
            </div>

            {/* Intro */}
            <div className="text-center md:text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#6a4dff]/20 bg-[#6a4dff]/[0.06] px-3.5 py-1.5 text-xs font-semibold text-[#6a4dff]">
                <Sparkles size={14} />
                About the founder
              </div>

              <h1 className="mt-5 text-4xl font-bold tracking-tight heading-color sm:text-5xl">
                Muhammad Kazim Raza
              </h1>

              <p className="mt-3 bg-gradient-to-r from-[#6a4dff] via-[#8b6dff] to-[#b49cff] bg-clip-text text-xl font-semibold text-transparent sm:text-2xl">
                Building with purpose. Thinking globally.
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-2 md:justify-start">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-color px-3 py-1 text-xs font-medium secondary-text-color">
                  <Zap size={13} className="text-[#6a4dff]" />
                  Electrical engineer
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-color px-3 py-1 text-xs font-medium secondary-text-color">
                  <MapPin size={13} className="text-[#6a4dff]" />
                  Pakistan
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-color px-3 py-1 text-xs font-medium secondary-text-color">
                  <Sparkles size={13} className="text-[#6a4dff]" />
                  Solo founder
                </span>
              </div>

              <p className="mt-6 text-base leading-8 secondary-text-color">
                I&apos;m an electrical engineer from Pakistan with a passion for
                technology, software engineering, and building solutions to
                real-world problems. I founded PromptShorts with the belief that
                useful software should make people&apos;s work easier and help
                them focus on what matters most.
              </p>

              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row md:justify-start">
                <a
                  href={MAILTO}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6a4dff] px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#6a4dff]/25 transition hover:bg-[#5638e8] hover:shadow-[#6a4dff]/35"
                >
                  <Mail size={17} />
                  Contact me
                </a>

                <Link
                  href="/"
                  className="surface-background heading-color inline-flex items-center justify-center gap-2 rounded-xl border border-color px-7 py-3.5 text-sm font-semibold transition hover:border-[#6a4dff]"
                >
                  See the product
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= The vision ================= */}
      <section className="surface-background border-y border-color px-6 py-16 sm:py-20">
        <div className="center-section">
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#6a4dff]">
              The vision
            </p>
            <h2 className="text-3xl font-bold tracking-tight heading-color sm:text-4xl">
              More than a single product.
            </h2>
            <p className="mt-5 leading-8 secondary-text-color">
              Today, I&apos;m building PromptShorts independently, starting with
              AI-powered video clipping for podcasters. My ambition is to grow
              it into a profitable, sustainable technology business and
              gradually expand its products and services to serve a much broader
              market.
            </p>
          </div>

          <div className="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-3">
            {principles.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="group rounded-2xl border border-color p-7 transition hover:-translate-y-1 hover:border-[#6a4dff]/40 hover:shadow-xl hover:shadow-[#6a4dff]/10"
                >
                  <span className="flex size-12 items-center justify-center rounded-xl bg-[#6a4dff]/10 text-[#6a4dff] transition group-hover:bg-[#6a4dff] group-hover:text-white">
                    <Icon size={22} />
                  </span>

                  <h3 className="mt-5 text-lg font-semibold heading-color">
                    {item.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 secondary-text-color">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          <p className="mx-auto mt-12 max-w-3xl text-center leading-8 secondary-text-color">
            My long-term vision goes beyond a single product. I want to build a
            globally recognized technology company through meaningful
            innovation, strong partnerships, and products that solve genuine
            problems.
          </p>
        </div>
      </section>

      {/* ================= Looking for ================= */}
      <section className="px-6 py-16 sm:py-24">
        <div className="center-section">
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#6a4dff]">
              Building the future together
            </p>
            <h2 className="text-3xl font-bold tracking-tight heading-color sm:text-4xl">
              Who I&apos;d like to meet.
            </h2>
            <p className="mt-5 leading-8 secondary-text-color">
              I&apos;m currently building PromptShorts on my own and am open to
              connecting with people who share this ambition. I&apos;m
              particularly interested in finding:
            </p>
          </div>

          <div className="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-3">
            {lookingFor.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="surface-background relative overflow-hidden rounded-2xl border border-color p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-[#6a4dff]/10"
                >
                  <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-[#6a4dff] to-transparent" />

                  <span className="flex size-12 items-center justify-center rounded-xl bg-[#6a4dff] text-white shadow-lg shadow-[#6a4dff]/30">
                    <Icon size={22} />
                  </span>

                  <h3 className="mt-5 text-lg font-semibold heading-color">
                    {item.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 secondary-text-color">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= Contact CTA ================= */}
      <section className="px-6 pb-20 sm:pb-28">
        <div className="center-section">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#6a4dff] via-[#5a3df0] to-[#3b2a99] px-6 py-14 text-center shadow-2xl shadow-[#6a4dff]/30 sm:px-12 sm:py-16">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-30 [background-image:radial-gradient(rgba(255,255,255,0.25)_1px,transparent_1px)] [background-size:18px_18px]"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-white/10 blur-3xl"
            />

            <div className="relative">
              <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Share this vision? Let&apos;s talk.
              </h2>

              <p className="mx-auto mt-4 max-w-xl leading-7 text-white/80">
                If you believe we could build something meaningful together,
                I&apos;d be glad to hear from you.
              </p>

              <a
                href={MAILTO}
                className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-8 py-3.5 text-sm font-semibold text-[#6a4dff] shadow-lg transition hover:bg-white/90"
              >
                <Mail size={17} />
                Contact me
              </a>

              <p className="mt-5 text-sm text-white/80">
                Or email directly:{" "}
                <a
                  href={`mailto:${EMAIL}`}
                  className="font-semibold text-white underline-offset-4 hover:underline"
                >
                  {EMAIL}
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
