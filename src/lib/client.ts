"use client";

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(status: number, message: string, errors?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }

  /** First validation message for a field, if the API returned one. */
  fieldError(field: string): string | undefined {
    return this.errors?.[field]?.[0];
  }
}

type ApiOptions = {
  method?: string;
  body?: unknown;
  formData?: FormData;
  signal?: AbortSignal;
};

/**
 * Small fetch wrapper for MaroPrasang's JSON API.
 * Unwraps the `{ data, meta }` envelope and throws ApiError with field errors on failure.
 */
export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const method = options.method ?? (options.body !== undefined || options.formData ? "POST" : "GET");
  const init: RequestInit = { method, credentials: "same-origin", signal: options.signal, cache: "no-store" };
  if (options.formData) {
    init.body = options.formData;
  } else if (options.body !== undefined) {
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(path, init);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "Could not reach the server. Check your connection and try again.");
  }

  type Envelope = { data?: T; message?: string; errors?: Record<string, string[]> };
  let payload: Envelope | null = null;
  try {
    payload = (await response.json()) as Envelope;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const fallback = response.status === 401 ? "Please sign in to continue." : "Something went wrong. Please try again.";
    throw new ApiError(response.status, payload?.message ?? fallback, payload?.errors);
  }
  return (payload?.data ?? (payload as unknown)) as T;
}

/** Tells the app shell to refresh the credit balance / user chip. */
export function notifyUserChanged(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("mp:refresh-user"));
}

export function errorText(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof ApiError || error instanceof Error) return error.message || fallback;
  return fallback;
}
