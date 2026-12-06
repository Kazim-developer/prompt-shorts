"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { toast } from "react-toastify";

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
        toast.error("Something went wrong. Please try again.");
      }
    },
  });

  const onSubmit = (data: SignupData) => {
    if (isPending) return;

    mutate(data);
  };

  return (
    <section className="signup-form w-[80%] min-w-[300px] max-w-[500px] rounded-lg border p-5 m-5 shadow-md">
      <h1 className="mb-6 text-center text-2xl font-medium">
        Create your account
      </h1>

      <GoogleButton text="Sign up" />

      <LineDivider />

      <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
        <input
          {...register("name")}
          ref={(element) => {
            register("name").ref(element);
            nameRef.current = element;
          }}
          type="text"
          placeholder="Full name"
          autoComplete="name"
          className="rounded-lg border border-[#ccc] p-2 focus:border-black focus:outline-none"
          required
        />

        <input
          {...register("email")}
          type="email"
          placeholder="Email"
          autoComplete="email"
          className="rounded-lg border border-[#ccc] p-2 focus:border-black focus:outline-none"
          required
        />

        <input
          {...register("password")}
          type={showPassword ? "text" : "password"}
          placeholder="Password"
          autoComplete="new-password"
          className="rounded-lg border border-[#ccc] p-2 focus:border-black focus:outline-none"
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
          {isPending ? "Creating account..." : "Sign Up"}
        </button>
      </form>

      <p className="mt-4">
        Already have an account?{" "}
        <Link href="/login" className="text-blue-800">
          Login
        </Link>
      </p>
    </section>
  );
}
