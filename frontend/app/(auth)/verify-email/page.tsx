"use client";

import { useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { toast } from "react-toastify";

import { postData } from "@/lib/api/postData";

type VerifyEmailResponse = {
  message: string;
};

export default function VerifyEmailPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const hasSubmitted = useRef(false);

  const mutation = useMutation<VerifyEmailResponse, unknown, { token: string }>(
    {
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
    },
  );

  useEffect(() => {
    if (!token || hasSubmitted.current) return;

    hasSubmitted.current = true;
    mutation.mutate({ token });
  }, [token, mutation.mutate]);

  const message = !token
    ? "Verification token is missing."
    : mutation.isPending
      ? "Verifying your email..."
      : mutation.isSuccess
        ? mutation.data.message
        : mutation.isError
          ? "Email verification failed. Your link may be invalid or expired."
          : "Preparing email verification...";

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <section className="w-full max-w-md rounded-xl border p-8 text-center shadow-md">
        <h1 className="mb-4 text-2xl font-semibold">Email Verification</h1>

        <p>{message}</p>
      </section>
    </main>
  );
}
