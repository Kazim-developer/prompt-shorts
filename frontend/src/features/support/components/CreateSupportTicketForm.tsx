"use client";

import { useForm, useWatch } from "react-hook-form";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  AlertCircle,
  Bug,
  CreditCard,
  HelpCircle,
  LifeBuoy,
  Lightbulb,
  LoaderCircle,
  Send,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { useSupportActions } from "../hooks/useSupportActions";
import type {
  CreateSupportTicketInput,
  SupportTicketCategory,
} from "../types/support.type";

const categories: {
  value: SupportTicketCategory;
  label: string;
  icon: LucideIcon;
}[] = [
  { value: "TECHNICAL_ISSUE", label: "Technical issue", icon: Wrench },
  { value: "BILLING", label: "Billing", icon: CreditCard },
  { value: "FEATURE_REQUEST", label: "Feature request", icon: Lightbulb },
  { value: "BUG_REPORT", label: "Bug report", icon: Bug },
  { value: "GENERAL_QUESTION", label: "General question", icon: HelpCircle },
];

const inputClass =
  "w-full rounded-xl border border-color surface-background px-4 py-3 text-sm heading-color outline-none transition placeholder:text-gray-400 focus:border-[#6a4dff] focus:ring-4 focus:ring-[#6a4dff]/10";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <p className="mt-2 flex items-center gap-1.5 text-xs text-red-500">
      <AlertCircle size={13} />
      {message}
    </p>
  );
}

export default function CreateSupportTicketForm() {
  const router = useRouter();
  const { createTicket, isCreating } = useSupportActions();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<CreateSupportTicketInput>({
    defaultValues: {
      category: "GENERAL_QUESTION",
      subject: "",
      message: "",
    },
  });

  // Display-only: live values for the selected card and character counters
  const selectedCategory = useWatch({ control, name: "category" });
  const subject = useWatch({ control, name: "subject" }) ?? "";
  const message = useWatch({ control, name: "message" }) ?? "";

  const onSubmit = (data: CreateSupportTicketInput) => {
    if (isCreating) return;

    createTicket(data, {
      onSuccess: (response) => {
        toast.success(response.message);
        router.push(`/support/${response.ticket.id}`);
      },
      onError: (error) => {
        const message =
          typeof error === "object" && error !== null && "message" in error
            ? error.message
            : "Something went wrong. Please try again.";

        if (Array.isArray(message)) {
          message.forEach((item) => toast.error(String(item)));
        } else {
          toast.error(String(message));
        }
      },
    });
  };

  return (
    <section className="center-section">
      {/* Header */}
      <div className="mb-8 flex items-center gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#6a4dff] text-white shadow-lg shadow-[#6a4dff]/25">
          <LifeBuoy size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight heading-color">
            Contact support
          </h1>
          <p className="mt-1 text-sm secondary-text-color">
            Tell us what&apos;s going on and our team will get back to you.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="overflow-hidden rounded-3xl border border-color surface-background shadow-xl shadow-[#6a4dff]/[0.06]"
      >
        <div className="h-[3px] bg-gradient-to-r from-transparent via-[#6a4dff] to-transparent" />

        <div className="flex flex-col gap-7 p-6 sm:p-8">
          {/* Category */}
          <fieldset>
            <legend className="mb-3 text-sm font-semibold heading-color">
              What do you need help with?
            </legend>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {categories.map((category) => {
                const Icon = category.icon;
                const isSelected = selectedCategory === category.value;

                return (
                  <label
                    key={category.value}
                    className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border px-3 py-4 text-center text-xs font-medium transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#6a4dff]/15 ${
                      isSelected
                        ? "border-[#6a4dff] bg-[#6a4dff]/[0.06] text-[#6a4dff]"
                        : "border-color secondary-text-color hover:border-[#6a4dff]/40 hover:bg-[#6a4dff]/[0.02]"
                    }`}
                  >
                    <input
                      type="radio"
                      value={category.value}
                      {...register("category", {
                        required: "Select a category",
                      })}
                      className="sr-only"
                    />
                    <span
                      className={`flex size-9 items-center justify-center rounded-lg transition ${
                        isSelected
                          ? "bg-[#6a4dff] text-white shadow-md shadow-[#6a4dff]/25"
                          : "bg-[#6a4dff]/10 text-[#6a4dff]"
                      }`}
                    >
                      <Icon size={17} />
                    </span>
                    {category.label}
                  </label>
                );
              })}
            </div>

            <FieldError message={errors.category?.message} />
          </fieldset>

          {/* Subject */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="subject"
                className="text-sm font-semibold heading-color"
              >
                Subject
              </label>
              <span className="text-xs tabular-nums secondary-text-color">
                {subject.length}/150
              </span>
            </div>

            <input
              id="subject"
              {...register("subject", {
                required: "Subject is required",
                minLength: {
                  value: 5,
                  message: "Subject must be at least 5 characters",
                },
                maxLength: {
                  value: 150,
                  message: "Subject cannot exceed 150 characters",
                },
              })}
              maxLength={150}
              placeholder="Briefly describe your issue"
              className={inputClass}
            />

            <FieldError message={errors.subject?.message} />
          </div>

          {/* Message */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="message"
                className="text-sm font-semibold heading-color"
              >
                Message
              </label>
              <span className="text-xs tabular-nums secondary-text-color">
                {message.length.toLocaleString()}/5,000
              </span>
            </div>

            <textarea
              id="message"
              {...register("message", {
                required: "Message is required",
                minLength: {
                  value: 20,
                  message: "Message must be at least 20 characters",
                },
                maxLength: {
                  value: 5000,
                  message: "Message cannot exceed 5000 characters",
                },
              })}
              maxLength={5000}
              rows={7}
              placeholder="Explain the issue in detail. Steps to reproduce, what you expected, and what happened instead all help us resolve it faster."
              className={`${inputClass} resize-y leading-6`}
            />

            <FieldError message={errors.message?.message} />
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse items-stretch justify-between gap-4 border-t border-color bg-[#6a4dff]/[0.03] px-6 py-5 sm:flex-row sm:items-center sm:px-8">
          <p className="text-xs secondary-text-color">
            You&apos;ll be able to follow the conversation on your ticket page.
          </p>

          <button
            type="submit"
            disabled={isCreating}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#6a4dff] px-7 py-3 text-sm font-semibold text-white shadow-lg shadow-[#6a4dff]/20 transition hover:bg-[#5638e8] hover:shadow-[#6a4dff]/30 disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
          >
            {isCreating ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Send size={16} />
                Submit ticket
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
