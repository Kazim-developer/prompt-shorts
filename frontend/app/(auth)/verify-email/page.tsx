"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { CheckCircle2, LoaderCircle, MailCheck, XCircle } from "lucide-react";

import { postData } from "@/lib/api/postData";

type VerifyEmailResponse = {
  message: string;
};

export default function VerifyEmailPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const hasSubmitted = useRef(false);

  const { mutate, isPending, isSuccess, data, isError } = useMutation<
    VerifyEmailResponse,
    unknown,
    { token: string }
  >({
    mutationFn: (data) =>
      postData<{ token: string }, VerifyEmailResponse>(
        "auth/verify-email",
        data,
      ),

    onSuccess: (data) => {
      toast.success(data.message || "Email verified successfully.");

      setTimeout(() => {
        router.replace("/login");
      }, 2000);
    },
  });

  useEffect(() => {
    if (!token || hasSubmitted.current) return;

    hasSubmitted.current = true;
    mutate({ token });
  }, [token, mutate]);

  const message = !token
    ? "Verification token is missing."
    : isPending
      ? "Verifying your email..."
      : isSuccess
        ? data.message
        : isError
          ? "Email verification failed. Your link may be invalid or expired."
          : "Preparing email verification...";

  // Display-only: which visual state to show
  const hasFailed = !token || isError;

  return (
    <main className="app-background relative flex min-h-screen items-center justify-center overflow-hidden p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[820px] max-w-full -translate-x-1/2 rounded-full bg-[#6a4dff]/[0.12] blur-[120px]"
      />

      <section className="relative w-full max-w-md overflow-hidden rounded-3xl border border-color surface-background text-center shadow-2xl shadow-[#6a4dff]/[0.08]">
        <div className="h-[3px] bg-gradient-to-r from-transparent via-[#6a4dff] to-transparent" />

        <div className="p-8 sm:p-10">
          {/* Brand */}
          <Link href="/" aria-label="PromptShorts home" className="inline-flex">
            <Image
              src="/assets/logo.png"
              alt="PromptShorts"
              width={200}
              height={48}
              priority
              className="h-10 w-auto transition hover:opacity-80"
            />
          </Link>

          {/* Status icon */}
          <div className="mt-8 flex justify-center">
            {hasFailed ? (
              <span className="flex size-16 items-center justify-center rounded-full bg-red-500/10">
                <XCircle size={30} className="text-red-500" />
              </span>
            ) : isSuccess ? (
              <span className="flex size-16 items-center justify-center rounded-full bg-emerald-500/10">
                <CheckCircle2 size={30} className="text-emerald-500" />
              </span>
            ) : (
              <span className="relative flex size-16 items-center justify-center">
                <span className="absolute inset-0 animate-ping rounded-full bg-[#6a4dff]/15 [animation-duration:2s]" />
                <span className="relative flex size-16 items-center justify-center rounded-full bg-[#6a4dff]/10 text-[#6a4dff]">
                  {isPending ? (
                    <LoaderCircle size={28} className="animate-spin" />
                  ) : (
                    <MailCheck size={28} />
                  )}
                </span>
              </span>
            )}
          </div>

          <h1 className="mt-6 text-2xl font-semibold tracking-tight heading-color">
            Email verification
          </h1>

          <p
            role="status"
            aria-live="polite"
            className={`mt-3 text-sm leading-6 ${
              hasFailed ? "text-red-600" : "secondary-text-color"
            }`}
          >
            {message}
          </p>

          {isSuccess && (
            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#6a4dff]/[0.07] px-3 py-1 text-xs font-medium text-[#6a4dff]">
              <LoaderCircle size={12} className="animate-spin" />
              Redirecting you to log in...
            </p>
          )}

          {hasFailed && (
            <Link
              href="/login"
              className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#6a4dff] px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#6a4dff]/20 transition hover:bg-[#5638e8]"
            >
              Back to log in
            </Link>
          )}
        </div>
      </section>
    </main>
  );
}
