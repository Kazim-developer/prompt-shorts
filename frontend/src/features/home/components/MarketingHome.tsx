import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock3,
  Download,
  FileVideo,
  Languages,
  MessageSquareText,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Upload,
  X,
} from "lucide-react";

const steps = [
  {
    number: "01",
    icon: Upload,
    title: "Upload your episode",
    description:
      "Drop in your full podcast or interview recording, solo or with multiple speakers.",
  },
  {
    number: "02",
    icon: MessageSquareText,
    title: "Describe the moment",
    description:
      "Write what you're looking for in plain words: a topic, a question, a story, a hot take.",
  },
  {
    number: "03",
    icon: Smartphone,
    title: "Get 9:16 clips",
    description:
      "AI finds the matching moments and delivers vertical clips ready for Reels, Shorts and TikTok.",
  },
];

const examplePrompts = [
  "Find every moment the guest shares advice for first-time founders.",
  "Clip the funniest exchanges between the two hosts.",
  "Pull the questions from the audience along with the full answers.",
  "Find where we talk about burnout and how to avoid it.",
  "Get the most controversial opinions from this episode.",
  "Clip each story the guest tells about their childhood.",
];

const oldWay = [
  "Scrub through hours of footage",
  "Cut every clip by hand in an editor",
  "Reframe each one to vertical",
  "Export and download one at a time",
];

const newWay = [
  "Describe the moment in one prompt",
  "AI finds it across the whole episode",
  "Every clip comes out in 9:16",
  "Download all your clips at once",
];

const languageExamples = [
  "English",
  "Español",
  "Français",
  "Deutsch",
  "Português",
  "हिन्दी",
  "日本語",
  "Italiano",
  "Nederlands",
  "Türkçe",
];

const PRIMARY_BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#6a4dff] px-7 py-3.5 font-semibold text-white shadow-lg shadow-[#6a4dff]/25 transition hover:bg-[#5638e8] hover:shadow-[#6a4dff]/35";

/* ---------- Visual: vertical clip card ---------- */
function ClipCard({
  duration,
  caption,
  tone,
  className = "",
}: {
  duration: string;
  caption: string;
  tone: string;
  className?: string;
}) {
  return (
    <div
      className={`relative aspect-[9/16] w-full overflow-hidden rounded-2xl border border-white/10 shadow-xl shadow-[#6a4dff]/20 ${tone} ${className}`}
    >
      {/* speaker silhouette */}
      <div className="absolute inset-x-0 top-[22%] flex flex-col items-center">
        <span className="size-9 rounded-full bg-white/25 sm:size-11" />
        <span className="mt-1.5 h-14 w-20 rounded-t-[2.5rem] bg-white/20 sm:h-16 sm:w-24" />
      </div>

      <span className="absolute right-2 top-2 rounded-md bg-black/40 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
        {duration}
      </span>

      <div className="absolute inset-0 flex items-center justify-center">
        <span className="flex size-9 items-center justify-center rounded-full bg-black/40 backdrop-blur">
          <Play size={14} fill="white" className="ml-0.5 text-white" />
        </span>
      </div>

      <div className="absolute inset-x-2 bottom-3 rounded-md bg-black/45 px-2 py-1.5 text-center text-[10px] font-semibold leading-tight text-white backdrop-blur">
        {caption}
      </div>
    </div>
  );
}

export default function MarketingHome() {
  return (
    <main className="app-background overflow-hidden">
      {/* ================= Hero ================= */}
      <section className="relative px-6 pb-20 pt-24 sm:pb-28 sm:pt-32">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-0 h-[520px] w-[1000px] max-w-full -translate-x-1/2 rounded-full bg-[#6a4dff]/[0.14] blur-[130px]"
        />

        <div className="center-section relative text-center">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#6a4dff]/20 bg-[#6a4dff]/[0.06] px-4 py-1.5 text-xs font-semibold text-[#6a4dff] sm:text-sm">
            <Sparkles size={14} />
            No video editor needed
          </div>

          <h1 className="heading-color mx-auto max-w-4xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl">
            Turn any podcast moment into a{" "}
            <span className="bg-gradient-to-r from-[#6a4dff] via-[#8b6dff] to-[#b49cff] bg-clip-text text-transparent">
              vertical clip with one prompt.
            </span>
          </h1>

          <p className="secondary-text-color mx-auto mt-6 max-w-2xl text-lg leading-8">
            Upload your episode, describe the moment you want, and PromptShorts
            finds it and delivers 9:16 clips ready for YouTube Shorts, Instagram
            Reels and TikTok.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/auth/login" className={PRIMARY_BUTTON}>
              Create your first clips
              <ArrowRight size={18} />
            </Link>

            <Link
              href="/pricing"
              className="surface-background heading-color inline-flex items-center justify-center rounded-xl border border-color px-7 py-3.5 font-semibold transition hover:border-[#6a4dff]"
            >
              View pricing
            </Link>
          </div>

          <div className="secondary-text-color mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
            <span className="inline-flex items-center gap-1.5">
              <Check size={15} className="text-[#6a4dff]" /> Free plan available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check size={15} className="text-[#6a4dff]" /> Always 9:16
              vertical
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check size={15} className="text-[#6a4dff]" /> No editing skills
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check size={15} className="text-[#6a4dff]" /> 50+ languages
              supported
            </span>
          </div>

          {/* ---------- Hero product visual ---------- */}
          <div className="relative mx-auto mt-16 max-w-5xl">
            <div className="surface-background rounded-3xl border border-color p-4 text-left shadow-2xl shadow-[#6a4dff]/15 sm:p-6">
              <div className="grid items-center gap-6 lg:grid-cols-[1.25fr_auto_1fr]">
                {/* Source + prompt */}
                <div className="space-y-4">
                  <div className="overflow-hidden rounded-2xl border border-color">
                    <div className="relative aspect-video bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950">
                      <div className="absolute inset-0 flex items-end justify-center gap-[18%] pb-0">
                        {[0, 1].map((i) => (
                          <div key={i} className="flex flex-col items-center">
                            <span className="size-10 rounded-full bg-white/15 sm:size-14" />
                            <span className="mt-2 h-16 w-24 rounded-t-[3rem] bg-white/10 sm:h-24 sm:w-36" />
                          </div>
                        ))}
                      </div>
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-md bg-black/40 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur">
                        <FileVideo size={12} />
                        episode-42.mp4 · 1:24:10
                      </span>
                      <span className="absolute right-3 top-3 rounded-md bg-black/40 px-2 py-1 text-[11px] font-semibold text-white/80 backdrop-blur">
                        16:9
                      </span>
                    </div>

                    {/* timeline with found moments */}
                    <div className="relative h-8 bg-slate-950 px-3">
                      <div className="absolute inset-x-3 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-white/10" />
                      {[
                        "left-[14%] w-[7%]",
                        "left-[46%] w-[9%]",
                        "left-[78%] w-[6%]",
                      ].map((pos) => (
                        <span
                          key={pos}
                          className={`absolute top-1/2 h-3 -translate-y-1/2 rounded-full bg-[#6a4dff] shadow-[0_0_12px_#6a4dff] ${pos}`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-2xl border border-[#6a4dff]/30 bg-[#6a4dff]/[0.05] p-4">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#6a4dff] text-white">
                      <Sparkles size={15} />
                    </span>
                    <p className="heading-color text-sm leading-6">
                      Find the moments where the guest shares money advice for
                      creators. Keep questions and answers together.
                      <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-[#6a4dff]" />
                    </p>
                  </div>
                </div>

                {/* Arrow */}
                <div className="flex justify-center">
                  <span className="flex size-12 rotate-90 items-center justify-center rounded-full bg-[#6a4dff] text-white shadow-lg shadow-[#6a4dff]/30 lg:rotate-0">
                    <ArrowRight size={20} />
                  </span>
                </div>

                {/* Output clips */}
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span className="heading-color text-sm font-semibold">
                      3 clips found
                    </span>
                    <span className="rounded-full bg-[#6a4dff]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#6a4dff]">
                      9:16
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <ClipCard
                      duration="0:42"
                      caption="Price your first offer"
                      tone="bg-gradient-to-b from-[#6a4dff] to-[#3b2a99]"
                    />
                    <ClipCard
                      duration="0:58"
                      caption="Why sponsors say no"
                      tone="bg-gradient-to-b from-[#8b6dff] to-[#4a35b8]"
                    />
                    <ClipCard
                      duration="0:35"
                      caption="Save before you scale"
                      tone="bg-gradient-to-b from-[#5a3df0] to-[#2c1f7a]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= Old way vs new way ================= */}
      <section className="surface-background border-y border-color px-6 py-20 sm:py-24">
        <div className="center-section">
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#6a4dff]">
              Skip the editing
            </p>
            <h2 className="heading-color text-3xl font-bold tracking-tight sm:text-4xl">
              Hours in an editor, or one sentence.
            </h2>
          </div>

          <div className="mx-auto mt-12 grid max-w-4xl gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-color p-7">
              <p className="secondary-text-color text-sm font-semibold uppercase tracking-wider">
                The old way
              </p>
              <ul className="mt-5 space-y-3.5">
                {oldWay.map((item) => (
                  <li
                    key={item}
                    className="secondary-text-color flex items-center gap-3 text-sm"
                  >
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-red-500">
                      <X size={13} strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative rounded-2xl border border-[#6a4dff]/40 bg-[#6a4dff]/[0.04] p-7 shadow-xl shadow-[#6a4dff]/10">
              <p className="text-sm font-semibold uppercase tracking-wider text-[#6a4dff]">
                With PromptShorts
              </p>
              <ul className="mt-5 space-y-3.5">
                {newWay.map((item) => (
                  <li
                    key={item}
                    className="heading-color flex items-center gap-3 text-sm font-medium"
                  >
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#6a4dff] text-white">
                      <Check size={13} strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ================= How it works ================= */}
      <section className="px-6 py-20 sm:py-24">
        <div className="center-section">
          <div className="mb-14 text-center">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#6a4dff]">
              How it works
            </p>
            <h2 className="heading-color text-3xl font-bold tracking-tight sm:text-4xl">
              From full episode to vertical clips in three steps.
            </h2>
          </div>

          <div className="relative grid gap-6 md:grid-cols-3">
            <div
              aria-hidden
              className="absolute left-[16%] right-[16%] top-10 hidden h-px bg-gradient-to-r from-[#6a4dff]/0 via-[#6a4dff]/40 to-[#6a4dff]/0 md:block"
            />

            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.number}
                  className="surface-background relative rounded-2xl border border-color p-7 text-center transition hover:-translate-y-1 hover:border-[#6a4dff]/40 hover:shadow-xl hover:shadow-[#6a4dff]/10"
                >
                  <span className="relative mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#6a4dff] text-white shadow-lg shadow-[#6a4dff]/30">
                    <Icon size={24} />
                  </span>

                  <p className="mt-5 text-xs font-bold tracking-widest text-[#6a4dff]">
                    STEP {step.number}
                  </p>

                  <h3 className="heading-color mt-2 text-xl font-semibold">
                    {step.title}
                  </h3>

                  <p className="secondary-text-color mt-3 text-sm leading-6">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= Example prompts ================= */}
      <section className="surface-background border-y border-color px-6 py-20 sm:py-24">
        <div className="center-section">
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#6a4dff]">
              One prompt, any moment
            </p>
            <h2 className="heading-color text-3xl font-bold tracking-tight sm:text-4xl">
              If you can describe it, PromptShorts can clip it.
            </h2>
            <p className="secondary-text-color mt-4 leading-7">
              No timestamps, no scrubbing. Just tell it what you&apos;re looking
              for.
            </p>
          </div>

          <div className="mx-auto mt-12 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {examplePrompts.map((text) => (
              <div
                key={text}
                className="group flex items-start gap-3 rounded-2xl border border-color p-5 transition hover:border-[#6a4dff]/40 hover:bg-[#6a4dff]/[0.03]"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#6a4dff]/10 text-[#6a4dff] transition group-hover:bg-[#6a4dff] group-hover:text-white">
                  <Sparkles size={15} />
                </span>
                <p className="heading-color text-sm leading-6">
                  &ldquo;{text}&rdquo;
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= Built for vertical ================= */}
      <section className="px-6 py-20 sm:py-24">
        <div className="center-section">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#6a4dff]">
                Built for vertical
              </p>
              <h2 className="heading-color text-3xl font-bold tracking-tight sm:text-4xl">
                Horizontal in. Vertical out. Every time.
              </h2>
              <p className="secondary-text-color mt-5 leading-8">
                Podcasts are recorded wide. Short-form feeds are tall. Every
                clip PromptShorts generates is reframed to 9:16, the format
                viewers expect when they scroll, so there&apos;s nothing left to
                crop or resize.
              </p>

              <div className="mt-7 flex flex-wrap gap-2">
                {["YouTube Shorts", "Instagram Reels", "TikTok"].map((p) => (
                  <span
                    key={p}
                    className="heading-color rounded-full border border-color px-4 py-2 text-sm font-medium"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-center gap-5 sm:gap-8">
              <div className="w-full max-w-[260px]">
                <p className="secondary-text-color mb-3 text-center text-xs font-semibold uppercase tracking-wider">
                  Your recording
                </p>
                <div className="relative flex aspect-video items-end justify-center gap-6 overflow-hidden rounded-2xl border border-color bg-gradient-to-br from-slate-800 to-slate-950">
                  {[0, 1].map((i) => (
                    <div key={i} className="flex flex-col items-center">
                      <span className="size-7 rounded-full bg-white/15" />
                      <span className="mt-1 h-10 w-16 rounded-t-[2rem] bg-white/10" />
                    </div>
                  ))}
                  <span className="absolute right-2 top-2 rounded bg-black/40 px-1.5 py-0.5 text-[10px] font-semibold text-white/80">
                    16:9
                  </span>
                </div>
              </div>

              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#6a4dff]/10 text-[#6a4dff]">
                <ArrowRight size={18} />
              </span>

              <div className="w-28 shrink-0 sm:w-32">
                <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wider text-[#6a4dff]">
                  Your clip
                </p>
                <ClipCard
                  duration="0:47"
                  caption="9:16 vertical"
                  tone="bg-gradient-to-b from-[#6a4dff] to-[#3b2a99]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= Languages ================= */}
      <section className="surface-background border-y border-color px-6 py-20 sm:py-24">
        <div className="center-section">
          <div className="mx-auto max-w-3xl text-center">
            <span className="mx-auto mb-5 flex size-12 items-center justify-center rounded-2xl bg-[#6a4dff]/10 text-[#6a4dff]">
              <Languages size={22} />
            </span>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#6a4dff]">
              50+ languages
            </p>
            <h2 className="heading-color text-3xl font-bold tracking-tight sm:text-4xl">
              Record in your language. We&apos;ll find the moment.
            </h2>
            <p className="secondary-text-color mt-4 leading-7">
              PromptShorts understands episodes in more than 50 languages, so
              you can describe the moment you want and extract clips from
              podcasts and interviews in the language your audience speaks.
            </p>
          </div>

          <div className="mx-auto mt-10 flex max-w-3xl flex-wrap justify-center gap-2.5">
            {languageExamples.map((language) => (
              <span
                key={language}
                className="heading-color rounded-full border border-color px-4 py-2 text-sm font-medium transition hover:border-[#6a4dff]/40 hover:text-[#6a4dff]"
              >
                {language}
              </span>
            ))}
            <span className="rounded-full bg-[#6a4dff]/10 px-4 py-2 text-sm font-semibold text-[#6a4dff]">
              + 40 more
            </span>
          </div>
        </div>
      </section>

      {/* ================= Final CTA ================= */}
      <section className="px-6 pb-24 sm:pb-28">
        <div className="center-section">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#6a4dff] via-[#5a3df0] to-[#3b2a99] px-6 py-16 text-center shadow-2xl shadow-[#6a4dff]/30 sm:px-12 sm:py-20">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-30 [background-image:radial-gradient(rgba(255,255,255,0.25)_1px,transparent_1px)] [background-size:18px_18px]"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-white/10 blur-3xl"
            />

            <div className="relative">
              <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-5xl">
                Your next viral clip is already in your last episode.
              </h2>

              <p className="mx-auto mt-5 max-w-xl leading-7 text-white/80">
                Upload it, write one prompt, and post today. Start free, no
                video editor required.
              </p>

              <Link
                href="/auth/login"
                className="mt-9 inline-flex items-center gap-2 rounded-xl bg-white px-8 py-3.5 font-semibold text-[#6a4dff] shadow-lg transition hover:bg-white/90"
              >
                Get started free
                <ArrowRight size={18} />
              </Link>

              <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm text-white/80">
                <span className="inline-flex items-center gap-2">
                  <FileVideo size={15} /> MP4, MOV, WebM, MKV, M4V, AVI
                </span>
                <span className="inline-flex items-center gap-2">
                  <Download size={15} /> Download all clips at once
                </span>
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck size={15} /> Uploads deleted after 24 hours
                </span>
                <span className="inline-flex items-center gap-2">
                  <Languages size={15} /> 50+ languages
                </span>
                <span className="inline-flex items-center gap-2">
                  <Clock3 size={15} /> Minutes, not hours
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
