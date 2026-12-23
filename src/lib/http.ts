import { NextResponse } from "next/server";
import { randomToken } from "./crypto";

export class HttpError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(status: number, message: string, errors?: Record<string, string[]>) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.errors = errors;
  }
}

export function requestId(): string {
  return `req_${randomToken(9)}`;
}

export function ok<T>(data: T, meta: Record<string, unknown> = {}, status = 200): NextResponse {
  return NextResponse.json({ data, meta: { request_id: requestId(), ...meta } }, { status });
}

export function fail(message: string, status = 400, errors?: Record<string, string[]>, meta: Record<string, unknown> = {}): NextResponse {
  return NextResponse.json({ message, ...(errors ? { errors } : {}), meta: { request_id: requestId(), ...meta } }, { status });
}

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof HttpError) return fail(error.message, error.status, error.errors);
  const message = error instanceof Error ? error.message : "Unexpected server error.";
  if (/UNIQUE constraint failed/i.test(message)) return fail("A record with these details already exists.", 409);
  console.error("[api] unhandled error:", message);
  return fail("Something went wrong on our side. Please try again.", 500);
}

export async function readJson<T = Record<string, unknown>>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new HttpError(400, "Request body must be valid JSON.");
  }
}

export function requireString(value: unknown, field: string, opts: { min?: number; max?: number } = {}): string {
  const text = typeof value === "string" ? value.trim() : "";
  const min = opts.min ?? 1;
  const max = opts.max ?? 500;
  if (text.length < min) throw new HttpError(422, `The ${field} field is required.`, { [field]: [`The ${field} field is required.`] });
  if (text.length > max) throw new HttpError(422, `The ${field} field is too long.`, { [field]: [`The ${field} field may not exceed ${max} characters.`] });
  return text;
}

export function optionalString(value: unknown, max = 500): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text ? text.slice(0, max) : null;
}
