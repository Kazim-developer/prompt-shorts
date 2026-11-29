import type { ApiError } from "@/lib/api/api-error";

export function hasErrors(
  error: unknown,
): error is ApiError & { message: string[] } {
  return (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    Array.isArray(error.message) &&
    error.message.every((item) => typeof item === "string")
  );
}
