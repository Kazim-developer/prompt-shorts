"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { LoaderCircle } from "lucide-react";

import GoogleButton from "./GoogleButton";
import LineDivider from "./LineDivider";
import ShowPasswordCheckbox from "./ShowPasswordCheckbox";
import { postData } from "@/lib/api/postData";
import { hasErrors } from "@/lib/utils/hasErrors.util";
import type { SignupData } from "../schemas/signup.schema";

type SignupResponse = {
  id: string;
  email: string;
  name: string | null;
  provider: "CREDENTIALS" | "GOOGLE";
  createdAt: string;
};

const inputClass =
  "w-full rounded-xl border border-color surface-background px-4 py-3 text-sm heading-color outline-none transition placeholder:text-gray-400 focus:border-[#6a4dff] focus:ring-4 focus:ring-[#6a4dff]/10";

export default function SignupForm() {
  const [showPassword, setShowPassword] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const { register, handleSubmit } = useForm<SignupData>({
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  const { mutate, isPending } = useMutation<
    SignupResponse,
    unknown,
    SignupData
  >({
    mutationFn: (data) =>
      postData<SignupData, SignupResponse>("auth/register", data),

    onSuccess: () => {
      toast.success("Account created successfully. Please verify your email.");
      router.replace("/auth/login");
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

  const onSubmit = (data: SignupData) => {
    if (isPending) return;

    mutate({
      ...data,
      name: data.name.trim(),
    });
  };

  return (
    <section className="signup-form relative mx-auto my-5 w-[90%] min-w-[300px] max-w-[460px] rounded-3xl border border-color surface-background shadow-2xl shadow-[#6a4dff]/[0.08]">
      <div className="h-[3px] bg-gradient-to-r from-transparent via-[#6a4dff] to-transparent" />

      <div className="p-6 sm:p-8">
        {/* Brand */}
        <div className="mb-7 flex justify-center">
          <Image
            src="/assets/logo.png"
            alt="PromptShorts"
            width={200}
            height={48}
            priority
            className="h-10 w-auto transition"
          />
        </div>

        <div className="mb-6 text-center">
          <h1 className="text-2xl font-semibold tracking-tight heading-color">
            Create your account
          </h1>
          <p className="mt-2 text-sm secondary-text-color">
            Start turning your podcasts into vertical clips.
          </p>
        </div>

        <GoogleButton text="Sign up" />

        <LineDivider />

        <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
          <input
            {...register("name", {
              required: "Full name is required",
              validate: (value) =>
                value.trim().length > 0 || "Full name is required",
              maxLength: {
                value: 100,
                message: "Name cannot exceed 100 characters",
              },
            })}
            ref={(element) => {
              register("name").ref(element);
              nameRef.current = element;
            }}
            type="text"
            placeholder="Full name"
            autoComplete="name"
            className={inputClass}
            required
          />

          <input
            {...register("email")}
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
            autoComplete="new-password"
            className={inputClass}
            required
          />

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
                Creating account...
              </>
            ) : (
              "Sign Up"
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm secondary-text-color">
          Already have an account?{" "}
          <Link
            href="/auth/login"
            className="font-semibold text-[#6a4dff] hover:underline"
          >
            Login
          </Link>
        </p>
      </div>
    </section>
  );
}
