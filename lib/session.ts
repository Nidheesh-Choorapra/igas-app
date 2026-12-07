import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { HttpError } from "@/lib/http";

export type SessionData = {
  admin?: boolean;
  email?: string;
};

function sessionOptions(maxAge?: number): SessionOptions {
  const password = process.env.SESSION_SECRET;
  if (!password || password.length < 32) {
    throw new Error("SESSION_SECRET must be at least 32 characters.");
  }
  return {
    password,
    cookieName: "iga_session",
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      ...(maxAge ? { maxAge } : {}),
    },
  };
}

const THIRTY_DAYS = 60 * 60 * 24 * 30;

export async function getSession() {
  const store = await cookies();
  return getIronSession<SessionData>(store, sessionOptions(THIRTY_DAYS));
}

export async function startSession(remember: boolean) {
  const store = await cookies();
  return getIronSession<SessionData>(store, sessionOptions(remember ? THIRTY_DAYS : undefined));
}

export async function requireAdmin() {
  const session = await getSession();
  if (!session.admin || !session.email) throw new HttpError(401, "Sign in to continue.");
  return session;
}

export async function requirePage() {
  const session = await getSession();
  if (!session.admin || !session.email) redirect("/login");
  return session;
}
