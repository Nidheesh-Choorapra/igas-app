import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function jsonError(error: unknown) {
  if (error instanceof HttpError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof ZodError) {
    return NextResponse.json({ error: error.issues[0]?.message ?? "Check the form and try again." }, { status: 400 });
  }
  console.error(error instanceof Error ? error.message : "Request failed");
  return NextResponse.json({ error: "Something went wrong. Try again." }, { status: 500 });
}

export function withErrors<T extends unknown[]>(handler: (...args: T) => Promise<Response> | Response) {
  return async (...args: T) => {
    try {
      return await handler(...args);
    } catch (error) {
      return jsonError(error);
    }
  };
}
