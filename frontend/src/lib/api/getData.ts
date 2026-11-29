import type { ApiError } from "./api-error";

export const getData = async <TResponse = unknown>(
  route: string,
): Promise<TResponse> => {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/${route}`, {
    method: "GET",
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
        typeof errorData.message === "string"
          ? errorData.message
          : "Something went wrong. Please try again.",
      ...(typeof errorData.error === "string" && {
        error: errorData.error,
      }),
      ...(typeof errorData.errors === "object" &&
        errorData.errors !== null && {
          errors: errorData.errors as Record<string, unknown>,
        }),
    };

    throw error;
  }

  return data as TResponse;
};
