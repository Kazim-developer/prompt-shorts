"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { toast } from "react-toastify";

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
    <main className="flex min-h-screen items-center justify-center p-6">
      <section className="w-full max-w-md rounded-xl border p-8 shadow-md">
        <h1 className="mb-3 text-center text-2xl font-semibold">
          Request Verification Email
        </h1>

        <p className="mb-6 text-center text-gray-600">
          Enter your registered email address. If your account is not verified,
          we will send you a new verification link.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="email"
            placeholder="Email address"
            autoComplete="email"
            value={email}
            ref={emailRef}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-gray-300 p-3 focus:border-black focus:outline-none"
            required
          />

          <button
            type="submit"
            disabled={isPending}
            className="cursor-pointer rounded-lg bg-black p-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Sending..." : "Request Verification Email"}
          </button>
        </form>

        <p className="mt-5 text-center">
          <Link href="/login" className="text-blue-800">
            Back to Login
          </Link>
        </p>
      </section>
    </main>
  );
}
