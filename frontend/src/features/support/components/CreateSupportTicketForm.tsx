"use client";

import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";

import { useSupportActions } from "../hooks/useSupportActions";
import type {
  CreateSupportTicketInput,
  SupportTicketCategory,
} from "../types/support.type";

const categories: {
  value: SupportTicketCategory;
  label: string;
}[] = [
  { value: "TECHNICAL_ISSUE", label: "Technical issue" },
  { value: "BILLING", label: "Billing" },
  { value: "FEATURE_REQUEST", label: "Feature request" },
  { value: "BUG_REPORT", label: "Bug report" },
  { value: "GENERAL_QUESTION", label: "General question" },
];

export default function CreateSupportTicketForm() {
  const router = useRouter();
  const { createTicket, isCreating } = useSupportActions();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateSupportTicketInput>({
    defaultValues: {
      category: "GENERAL_QUESTION",
      subject: "",
      message: "",
    },
  });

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
    <section className="center-section rounded-xl border border-gray-200 p-6">
      <h1 className="mb-2 text-2xl font-semibold">Contact Support</h1>

      <p className="mb-6 text-sm text-gray-600">
        Describe your issue and our support team will get back to you.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <div>
          <label htmlFor="category" className="mb-2 block text-sm font-medium">
            Category
          </label>

          <select
            id="category"
            {...register("category", { required: "Select a category" })}
            className="w-full rounded-lg border border-gray-300 p-3 focus:border-[#6a4dff] focus:outline-none"
          >
            {categories.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>

          {errors.category && (
            <p className="mt-1 text-sm text-red-600">
              {errors.category.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="subject" className="mb-2 block text-sm font-medium">
            Subject
          </label>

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
            className="w-full rounded-lg border border-gray-300 p-3 focus:border-[#6a4dff] focus:outline-none"
          />

          {errors.subject && (
            <p className="mt-1 text-sm text-red-600">
              {errors.subject.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="message" className="mb-2 block text-sm font-medium">
            Message
          </label>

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
            placeholder="Explain the issue in detail..."
            className="w-full resize-y rounded-lg border border-gray-300 p-3 focus:border-[#6a4dff] focus:outline-none"
          />

          {errors.message && (
            <p className="mt-1 text-sm text-red-600">
              {errors.message.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isCreating}
          className="rounded-lg bg-[#6a4dff] px-5 py-3 font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isCreating ? "Submitting..." : "Submit Ticket"}
        </button>
      </form>
    </section>
  );
}
