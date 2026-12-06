import type { ApiError } from "@/lib/api/api-error";

export function hasErrors(error: unknown): error is ApiError {
  return (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    ((typeof error.message === "string" && error.message.trim().length > 0) ||
      (Array.isArray(error.message) &&
        error.message.length > 0 &&
        error.message.every(
          (item) => typeof item === "string" && item.trim().length > 0,
        )))
  );
}
