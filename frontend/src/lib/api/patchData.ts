import type { ApiError } from "./api-error";

export const patchData = async <TBody, TResponse = unknown>(
  route: string,
  formData: TBody,
): Promise<TResponse> => {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/${route}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(formData),
    credentials: "include",
  });

  const data: unknown = await res.json().catch(() => null);

  if (!res.ok) {
    const errorData =
      typeof data === "object" && data !== null
        ? (data as Record<string, unknown>)
        : {};

    const error: ApiError = {
      statusCode: res.status,
      message:
        typeof errorData.message === "string" ||
        (Array.isArray(errorData.message) &&
          errorData.message.every((item) => typeof item === "string"))
          ? errorData.message
          : "Something went wrong. Please try again.",
      ...(typeof errorData.error === "string" && {
        error: errorData.error,
      }),
    };

    throw error;
  }

  return data as TResponse;
};
