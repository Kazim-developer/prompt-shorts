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
        router.replace("/auth/login");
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
    <section className="relative mx-auto my-5 w-[90%] min-w-[300px] max-w-[460px] rounded-3xl border border-color surface-background shadow-2xl shadow-[#6a4dff]/[0.08]">
      <div className="h-[3px] bg-gradient-to-r from-transparent via-[#6a4dff] to-transparent" />

      <div className="p-6 sm:p-8">
        {/* Brand */}
        <div className="mb-7 flex justify-center">
          <Image
            src="/assets/logo.png"
            alt="PromptShorts"
            width={200}
            height={48}
            priority
            className="h-10 w-auto transition"
          />
        </div>

        {/* Status icon */}
        <div className="mb-6 flex justify-center">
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

        <div className="text-center">
          <h1 className="text-2xl font-semibold tracking-tight heading-color">
            Email verification
          </h1>

          <p
            role="status"
            aria-live="polite"
            className={`mt-2 text-sm leading-6 ${
              hasFailed ? "text-red-600" : "secondary-text-color"
            }`}
          >
            {message}
          </p>
        </div>

        {isSuccess && (
          <div className="mt-6 flex justify-center">
            <p className="inline-flex items-center gap-2 rounded-full bg-[#6a4dff]/[0.07] px-3 py-1 text-xs font-medium text-[#6a4dff]">
              <LoaderCircle size={12} className="animate-spin" />
              Redirecting you to log in...
            </p>
          </div>
        )}

        {hasFailed && (
          <div className="mt-6 flex flex-col">
            <Link
              href="/auth/login"
              className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6a4dff] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#6a4dff]/20 transition hover:bg-[#5638e8] hover:shadow-[#6a4dff]/30"
            >
              Back to log in
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
