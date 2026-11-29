"use client";

import { useEffect, useRef, useState } from "react";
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
  const [formData, setFormData] = useState<SignupData>({
    name: "",
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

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
    <section className="signup-form w-[80%] min-w-[300px] max-w-[500px] rounded-lg border p-5 shadow-md">
      <h1 className="mb-6 text-center text-2xl font-medium">
        Create your account
      </h1>

      <GoogleButton text="Sign up" />

      <LineDivider />

      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <input
          ref={nameRef}
          type="text"
          placeholder="Full name"
          autoComplete="name"
          value={formData.name}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, name: e.target.value }))
          }
          className="rounded-lg border border-[#ccc] p-2 focus:outline-none"
          required
        />

        <input
          type="email"
          placeholder="Email"
          autoComplete="email"
          value={formData.email}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, email: e.target.value }))
          }
          className="rounded-lg border border-[#ccc] p-2 focus:outline-none"
          required
        />

        <input
          type={showPassword ? "text" : "password"}
          placeholder="Password"
          autoComplete="new-password"
          value={formData.password}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, password: e.target.value }))
          }
          className="rounded-lg border border-[#ccc] p-2 focus:outline-none"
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
