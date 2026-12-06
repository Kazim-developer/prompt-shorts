"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";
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

type PasswordResetInfoResponse = {
  email: string;
};

type ResetPasswordFormData = {
  newPassword: string;
};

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
      <section className="reset-password-form w-[50%] min-w-[300px] max-w-[400px] rounded-xl border p-5">
        <p className="text-center">Validating reset link...</p>
      </section>
    );
  }

  if (isResetInfoError || !resetInfo) {
    return (
      <section className="reset-password-form w-[50%] min-w-[300px] max-w-[400px] rounded-xl border p-5 m-5">
        <h1 className="mb-6 text-center text-2xl font-medium">
          Invalid or Expired Link
        </h1>

        <p className="text-center">
          This password reset link is invalid or has expired.
        </p>

        <p className="mt-6 text-center">
          <Link href="/forgot-password" className="text-blue-800">
            Request another reset link
          </Link>
        </p>
      </section>
    );
  }

  return (
    <section className="reset-password-form w-[50%] min-w-[300px] max-w-[400px] rounded-xl border p-5">
      <h1 className="mb-6 text-center text-2xl font-medium">Reset Password</h1>

      <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
        <input
          type="email"
          value={resetInfo.email}
          readOnly
          className="w-full cursor-not-allowed rounded-lg border border-gray-300 bg-gray-100 p-2 text-gray-600"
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
