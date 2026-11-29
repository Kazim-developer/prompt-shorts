"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "react-toastify";

import ShowPasswordCheckbox from "./ShowPasswordCheckbox";
import { postData } from "@/lib/api/postData";
import { hasErrors } from "@/lib/utils/hasErrors.util";
import type { ResetPassword } from "@/features/auth/schemas/resetPassword.schema";

type ResetPasswordResponse = {
  message: string;
};

export default function ResetPasswordForm({ token }: { token: string }) {
  const newPasswordRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    newPasswordRef.current?.focus();
  }, []);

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
        error.message.forEach((message) => {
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

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (isPending) return;

    mutate({
      token,
      newPassword,
    });
  };

  return (
    <section className="reset-password-form w-[50%] min-w-[300px] max-w-[400px] rounded-xl border p-5">
      <h1 className="mb-6 text-center text-2xl font-medium">Reset Password</h1>

      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <input
          ref={newPasswordRef}
          type={showPassword ? "text" : "password"}
          placeholder="Enter new password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="w-full rounded-lg border border-gray-300 p-2 focus:border-black focus:outline-none"
          required
        />

        <ShowPasswordCheckbox
          showPassword={showPassword}
          setShowPassword={setShowPassword}
        />

        <button
          type="submit"
          disabled={isPending}
          className="cursor-pointer rounded-lg bg-black p-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Updating Password..." : "Update Password"}
        </button>
      </form>

      <p className="mt-6">
        Link invalid or expired?{" "}
        <Link href="/forgot-password" className="text-blue-800">
          Get again
        </Link>
      </p>
    </section>
  );
}
