"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";

import { logoutUser } from "@/features/auth/api/logout";
import { hasErrors } from "@/lib/utils/hasErrors.util";

export default function Logout() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { mutate: logout, isPending } = useMutation({
    mutationFn: logoutUser,

    onSuccess: async () => {
      await queryClient.cancelQueries();
      queryClient.clear();

      toast.success("Logged out successfully.");

      router.replace("/");
      router.refresh();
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
            : "Unable to log out. Please try again.",
        );
      }
    },
  });

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => logout()}
      className="cursor-pointer rounded-[10px] bg-red-100 px-4 py-1 font-medium text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {isPending ? "Logging out..." : "Logout"}
    </button>
  );
}
