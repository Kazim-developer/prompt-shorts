"use client";

import { useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";

import { postData } from "@/lib/api/postData";
import { hasErrors } from "@/lib/utils/hasErrors.util";
import type { ForgotPassword } from "@/features/auth/schemas/forgotPassword.schema";

type ForgotPasswordResponse = {
  message: string;
};

export default function ForgotPasswordForm() {
  const emailRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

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
        error.message.forEach((message) => {
          toast.error(message);
        });
      } else {
        const message =
          typeof error === "object" &&
          error !== null &&
          "message" in error &&
          typeof error.message === "string"
            ? error.message
            : error instanceof Error
              ? error.message
              : "Something went wrong. Please try again.";

        toast.error(message);
      }
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const email = emailRef.current?.value;

    if (!email || isPending) return;

    mutate({ email });
  };

  return (
    <section className="forget-password-form w-[50%] min-w-[300px] max-w-[400px] rounded-xl border p-5">
      <h1 className="mb-6 text-center text-2xl font-medium">
        Get Reset Password Link
      </h1>

      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <input
          ref={emailRef}
          type="email"
          placeholder="Enter email"
          autoComplete="email"
          className="w-full rounded-lg border border-gray-300 p-2 focus:border-black focus:outline-none"
          required
        />

        <button
          type="submit"
          disabled={isPending}
          className="cursor-pointer rounded-lg bg-black p-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Sending..." : "Get Link"}
        </button>
      </form>
    </section>
  );
}
