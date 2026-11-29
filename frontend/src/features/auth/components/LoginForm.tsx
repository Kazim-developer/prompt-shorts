"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "react-toastify";

import GoogleButton from "./GoogleButton";
import LineDivider from "./LineDivider";
import ShowPasswordCheckbox from "./ShowPasswordCheckbox";

import { postData } from "@/lib/api/postData";
import { hasErrors } from "@/lib/utils/hasErrors.util";
import type { LoginData } from "../schemas/login.schema";
import type { AuthUser } from "@/types/auth.type";

type LoginResponse = {
  account: AuthUser;
  expiresAt: string;
};

export default function LoginForm() {
  const [formData, setFormData] = useState<LoginData>({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);

  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    emailRef.current?.focus();
  }, []);

  const { mutate, isPending } = useMutation<LoginResponse, unknown, LoginData>({
    mutationFn: (data) =>
      postData<LoginData, LoginResponse>("auth/login", data),

    onSuccess: (data) => {
      queryClient.setQueryData(["auth", "me"], data.account);

      toast.success("Login successful.");

      const params = new URLSearchParams(window.location.search);
      const callbackUrl = params.get("callbackUrl");

      const redirectTo =
        callbackUrl &&
        callbackUrl.startsWith("/") &&
        !callbackUrl.startsWith("//") &&
        !callbackUrl.includes("\\")
          ? callbackUrl
          : "/";

      router.replace(redirectTo);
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

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (isPending) return;

    mutate(formData);
  };

  return (
    <section className="login-form w-[80%] min-w-[300px] max-w-[500px] rounded-xl border p-5 shadow-md">
      <h1 className="mb-6 text-center text-2xl font-medium">
        Login with your account
      </h1>

      <GoogleButton text="Login" />

      <LineDivider />

      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <input
          ref={emailRef}
          type="email"
          placeholder="Email"
          autoComplete="email"
          value={formData.email}
          onChange={(e) =>
            setFormData((prev) => ({
              ...prev,
              email: e.target.value,
            }))
          }
          className="rounded-lg border border-gray-300 p-2 focus:border-black focus:outline-none"
          required
        />

        <input
          type={showPassword ? "text" : "password"}
          placeholder="Password"
          autoComplete="current-password"
          value={formData.password}
          onChange={(e) =>
            setFormData((prev) => ({
              ...prev,
              password: e.target.value,
            }))
          }
          className="rounded-lg border border-gray-300 p-2 focus:border-black focus:outline-none"
          required
        />

        <ShowPasswordCheckbox
          showPassword={showPassword}
          setShowPassword={setShowPassword}
        />

        <Link href="/forgot-password" className="text-blue-800">
          Forgot Password?
        </Link>

        <button
          type="submit"
          disabled={isPending}
          className="cursor-pointer rounded-lg bg-black p-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Logging in..." : "Login"}
        </button>
      </form>

      <p className="mt-4">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="text-blue-800">
          Sign Up
        </Link>
      </p>
    </section>
  );
}
