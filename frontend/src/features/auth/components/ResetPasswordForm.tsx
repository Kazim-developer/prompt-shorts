"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { toast } from "react-toastify";
import { LoaderCircle, Lock, Mail, XCircle } from "lucide-react";

import ShowPasswordCheckbox from "./ShowPasswordCheckbox";
import { postData } from "@/lib/api/postData";
import { hasErrors } from "@/lib/utils/hasErrors.util";
import type { ResetPassword } from "@/features/auth/schemas/resetPassword.schema";

type ResetPasswordResponse = {
  message: string;
};

type PasswordResetInfoResponse = {
  email: string;
};

type ResetPasswordFormData = {
  newPassword: string;
};

const cardClass =
  "reset-password-form relative m-5 w-[90%] min-w-[300px] max-w-[460px] overflow-hidden rounded-3xl border border-color surface-background shadow-2xl shadow-[#6a4dff]/[0.08]";

const inputClass =
  "w-full rounded-xl border border-color surface-background px-4 py-3 text-sm heading-color outline-none transition placeholder:text-gray-400 focus:border-[#6a4dff] focus:ring-4 focus:ring-[#6a4dff]/10";

// Display-only helpers (same card chrome for every state)
function AccentLine() {
  return (
    <div className="h-[3px] bg-gradient-to-r from-transparent via-[#6a4dff] to-transparent" />
  );
}

function BrandLogo() {
  return (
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
  );
}

export default function ResetPasswordForm({ token }: { token: string }) {
  const newPasswordRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);

  const { register, handleSubmit } = useForm<ResetPasswordFormData>({
    defaultValues: {
      newPassword: "",
    },
  });

  const {
    data: resetInfo,
    isLoading: isLoadingResetInfo,
    isError: isResetInfoError,
  } = useQuery<PasswordResetInfoResponse>({
    queryKey: ["auth", "password-reset-info", token],
    queryFn: () =>
      postData<{ token: string }, PasswordResetInfoResponse>(
        "auth/password-reset-info",
        { token },
      ),
    enabled: Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (resetInfo) {
      newPasswordRef.current?.focus();
    }
  }, [resetInfo]);

  const { mutate, isPending } = useMutation<
    ResetPasswordResponse,
    unknown,
    ResetPassword
  >({
    mutationFn: (data) =>
      postData<ResetPassword, ResetPasswordResponse>(
        "auth/reset-password",
        data,
      ),

    onSuccess: () => {
      toast.success("Password updated successfully. Please log in.");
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

  const onSubmit = (data: ResetPasswordFormData) => {
    if (isPending || !resetInfo) return;

    mutate({
      token,
      newPassword: data.newPassword,
    });
  };

  const newPasswordRegistration = register("newPassword");

  if (isLoadingResetInfo) {
    return (
      <section className={cardClass}>
        <AccentLine />

        <div className="p-8 text-center sm:p-10">
          <BrandLogo />

          <span className="relative mx-auto flex size-16 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-[#6a4dff]/15 [animation-duration:2s]" />
            <span className="relative flex size-16 items-center justify-center rounded-full bg-[#6a4dff]/10 text-[#6a4dff]">
              <LoaderCircle size={28} className="animate-spin" />
            </span>
          </span>

          <p
            role="status"
            aria-live="polite"
            className="mt-6 text-sm secondary-text-color"
          >
            Validating reset link...
          </p>
        </div>
      </section>
    );
  }

  if (isResetInfoError || !resetInfo) {
    return (
      <section className={cardClass}>
        <AccentLine />

        <div className="p-8 text-center sm:p-10">
          <BrandLogo />

          <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-red-500/10">
            <XCircle size={30} className="text-red-500" />
          </span>

          <h1 className="mt-6 text-2xl font-semibold tracking-tight heading-color">
            Invalid or expired link
          </h1>

          <p className="mt-3 text-sm leading-6 secondary-text-color">
            This password reset link is invalid or has expired.
          </p>

          <Link
            href="/forgot-password"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#6a4dff] px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#6a4dff]/20 transition hover:bg-[#5638e8]"
          >
            Request another reset link
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className={cardClass}>
      <AccentLine />

      <div className="p-6 sm:p-8">
        <BrandLogo />

        <div className="mb-6 text-center">
          <h1 className="text-2xl font-semibold tracking-tight heading-color">
            Reset password
          </h1>
          <p className="mt-2 text-sm secondary-text-color">
            Choose a new password for your account.
          </p>
        </div>

        <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
          <div className="relative">
            <Mail
              size={16}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 secondary-text-color"
            />
            <input
              type="email"
              value={resetInfo.email}
              readOnly
              aria-label="Account email"
              className="w-full cursor-not-allowed rounded-xl border border-color bg-[#6a4dff]/[0.04] py-3 pl-10 pr-4 text-sm secondary-text-color outline-none"
            />
          </div>

          <div className="relative">
            <Lock
              size={16}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 secondary-text-color"
            />
            <input
              {...newPasswordRegistration}
              ref={(element) => {
                newPasswordRegistration.ref(element);
                newPasswordRef.current = element;
              }}
              type={showPassword ? "text" : "password"}
              placeholder="Enter new password"
              autoComplete="new-password"
              className={`${inputClass} pl-10`}
              required
            />
          </div>

          <ShowPasswordCheckbox
            showPassword={showPassword}
            setShowPassword={setShowPassword}
          />

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6a4dff] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#6a4dff]/20 transition hover:bg-[#5638e8] hover:shadow-[#6a4dff]/30 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
          >
            {isPending ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                Updating Password...
              </>
            ) : (
              "Update Password"
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm secondary-text-color">
          Link invalid or expired?{" "}
          <Link
            href="/forgot-password"
            className="font-semibold text-[#6a4dff] hover:underline"
          >
            Get again
          </Link>
        </p>
      </div>
    </section>
  );
}
