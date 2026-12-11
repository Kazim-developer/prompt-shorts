"use client";

import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { toast } from "react-toastify";
import { ArrowLeft, LoaderCircle, Mail } from "lucide-react";

import { postData } from "@/lib/api/postData";
import { hasErrors } from "@/lib/utils/hasErrors.util";
import type { ForgotPassword } from "@/features/auth/schemas/forgotPassword.schema";

type ForgotPasswordResponse = {
  message: string;
};

const inputClass =
  "w-full rounded-xl border border-color surface-background px-4 py-3 text-sm heading-color outline-none transition placeholder:text-gray-400 focus:border-[#6a4dff] focus:ring-4 focus:ring-[#6a4dff]/10";

export default function ForgotPasswordForm() {
  const emailRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const { register, handleSubmit } = useForm<ForgotPassword>({
    defaultValues: {
      email: "",
    },
  });

  useEffect(() => {
    emailRef.current?.focus();
  }, []);

  const { mutate, isPending } = useMutation<
    ForgotPasswordResponse,
    unknown,
    ForgotPassword
  >({
    mutationFn: (data) =>
      postData<ForgotPassword, ForgotPasswordResponse>(
        "auth/request-password-reset",
        data,
      ),

    onSuccess: (data) => {
      toast.success(data.message);
      router.replace("/login");
    },

    onError: (error: unknown) => {
      if (hasErrors(error)) {
        const messages = Array.isArray(error.message)
          ? error.message
          : [error.message];

        messages.forEach((message) => {
          toast.error(message);
        });
      } else {
        toast.error(
          error instanceof Error
            ? error.message
            : "Something went wrong. Please try again.",
        );
      }
    },
  });

  const onSubmit = (data: ForgotPassword) => {
    if (isPending) return;
    mutate(data);
  };

  const emailRegistration = register("email", {
    required: "Email is required",
  });

  return (
    <section className="forget-password-form relative m-5 w-[90%] min-w-[300px] max-w-[460px] overflow-hidden rounded-3xl border border-color surface-background shadow-2xl shadow-[#6a4dff]/[0.08]">
      <div className="h-[3px] bg-gradient-to-r from-transparent via-[#6a4dff] to-transparent" />

      <div className="p-6 sm:p-8">
        {/* Brand */}
        <div className="mb-7 flex justify-center">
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
        </div>

        <div className="mb-6 text-center">
          <h1 className="text-2xl font-semibold tracking-tight heading-color">
            Get reset password link
          </h1>
          <p className="mt-2 text-sm leading-6 secondary-text-color">
            Enter the email linked to your account and we&apos;ll send you a
            link to reset your password.
          </p>
        </div>

        <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
          <div className="relative">
            <Mail
              size={16}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 secondary-text-color"
            />
            <input
              {...emailRegistration}
              ref={(element) => {
                emailRegistration.ref(element);
                emailRef.current = element;
              }}
              type="email"
              placeholder="Enter email"
              autoComplete="email"
              className={`${inputClass} pl-10`}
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
              "Get Link"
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
            Back to log in
          </Link>
        </div>
      </div>
    </section>
  );
}
