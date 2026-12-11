"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { toast } from "react-toastify";
import { LoaderCircle } from "lucide-react";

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

const inputClass =
  "w-full rounded-xl border border-color surface-background px-4 py-3 text-sm heading-color outline-none transition placeholder:text-gray-400 focus:border-[#6a4dff] focus:ring-4 focus:ring-[#6a4dff]/10";

export default function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);

  const router = useRouter();
  const queryClient = useQueryClient();

  const { register, handleSubmit } = useForm<LoginData>({
    defaultValues: {
      email: "",
      password: "",
    },
  });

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
        const messages = Array.isArray(error.message)
          ? error.message
          : [error.message];

        messages.forEach((message) => {
          toast.error(message);
        });
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    },
  });

  const onSubmit = (data: LoginData) => {
    if (isPending) return;

    mutate(data);
  };

  return (
    <section className="login-form relative m-5 w-[90%] min-w-[300px] max-w-[460px] overflow-hidden rounded-3xl border border-color surface-background shadow-2xl shadow-[#6a4dff]/[0.08]">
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
            Login with your account
          </h1>
          <p className="mt-2 text-sm secondary-text-color">
            Welcome back. Pick up where you left off.
          </p>
        </div>

        <GoogleButton text="Login" />

        <LineDivider />

        <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
          <input
            {...register("email")}
            ref={(element) => {
              register("email").ref(element);
              emailRef.current = element;
            }}
            type="email"
            placeholder="Email"
            autoComplete="email"
            className={inputClass}
            required
          />

          <input
            {...register("password")}
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            autoComplete="current-password"
            className={inputClass}
            required
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <ShowPasswordCheckbox
              showPassword={showPassword}
              setShowPassword={setShowPassword}
            />

            <Link
              href="/forgot-password"
              className="text-sm font-semibold text-[#6a4dff] hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#6a4dff] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#6a4dff]/20 transition hover:bg-[#5638e8] hover:shadow-[#6a4dff]/30 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
          >
            {isPending ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                Logging in...
              </>
            ) : (
              "Login"
            )}
          </button>
        </form>

        <div className="mt-6 space-y-2 text-center text-sm secondary-text-color">
          <p>
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="font-semibold text-[#6a4dff] hover:underline"
            >
              Sign Up
            </Link>
          </p>

          <p>
            Is Email not verified?{" "}
            <Link
              href="/request-email-verification"
              className="font-semibold text-[#6a4dff] hover:underline"
            >
              Click here
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
