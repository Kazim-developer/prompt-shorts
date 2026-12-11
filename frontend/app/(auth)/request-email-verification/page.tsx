"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { toast } from "react-toastify";
import { ArrowLeft, LoaderCircle, Mail } from "lucide-react";

import { postData } from "@/lib/api/postData";

type RequestVerificationResponse = {
  message: string;
};

export default function RequestVerificationPage() {
  const [email, setEmail] = useState("");

  const emailRef = useRef<HTMLInputElement>(null);

  const { mutate, isPending } = useMutation<
    RequestVerificationResponse,
    unknown,
    { email: string }
  >({
    mutationFn: (data) =>
      postData<{ email: string }, RequestVerificationResponse>(
        "auth/request-email-verification",
        data,
      ),

    onSuccess: (data) => {
      toast.success(data.message);
      setEmail("");
    },

    onError: () => {
      toast.error("Something went wrong. Please try again.");
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (isPending) return;

    mutate({ email });
  };

  useEffect(() => {
    emailRef.current?.focus();
  }, []);

  return (
    <main className="app-background relative flex min-h-screen items-center justify-center overflow-hidden p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[820px] max-w-full -translate-x-1/2 rounded-full bg-[#6a4dff]/[0.12] blur-[120px]"
      />

      <section className="relative w-full max-w-md overflow-hidden rounded-3xl border border-color surface-background shadow-2xl shadow-[#6a4dff]/[0.08]">
        <div className="h-[3px] bg-gradient-to-r from-transparent via-[#6a4dff] to-transparent" />

        <div className="p-6 sm:p-8">
          {/* Brand */}
          <div className="mb-7 flex justify-center">
            <Link
              href="/"
              aria-label="PromptShorts home"
              className="inline-flex"
            >
              <Image
                src="/assets/logo.png"
                alt="PromptShorts"
                width={200}
                height={48}
                priority
                className="h-10 w-auto transition hover:opacity-80"
              />
            </Link>
          </div>

          <div className="mb-6 text-center">
            <h1 className="text-2xl font-semibold tracking-tight heading-color">
              Request verification email
            </h1>
            <p className="mt-2 text-sm leading-6 secondary-text-color">
              Enter your registered email address. If your account is not
              verified, we will send you a new verification link.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="relative">
              <Mail
                size={16}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 secondary-text-color"
              />
              <input
                type="email"
                placeholder="Email address"
                autoComplete="email"
                value={email}
                ref={emailRef}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-color surface-background py-3 pl-10 pr-4 text-sm heading-color outline-none transition placeholder:text-gray-400 focus:border-[#6a4dff] focus:ring-4 focus:ring-[#6a4dff]/10"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6a4dff] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#6a4dff]/20 transition hover:bg-[#5638e8] hover:shadow-[#6a4dff]/30 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
            >
              {isPending ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
                  Sending...
                </>
              ) : (
                "Request Verification Email"
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              href="/login"
              className="group inline-flex items-center gap-1.5 text-sm font-medium secondary-text-color transition hover:text-[#6a4dff]"
            >
              <ArrowLeft
                size={15}
                className="transition group-hover:-translate-x-0.5"
              />
              Back to Login
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
