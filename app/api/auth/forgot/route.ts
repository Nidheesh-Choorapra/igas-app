import { createHash, randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { getSettings } from "@/lib/db";
import { withErrors } from "@/lib/http";
import { assertRateLimit, clientIp } from "@/lib/rate-limit";
import { forgotSchema } from "@/lib/schemas";

const MESSAGE = "If that email is the studio's, a reset link is on its way. It works for 30 minutes.";

export const POST = withErrors(async (request: Request) => {
  const ip = clientIp(request.headers.get("x-forwarded-for"));
  assertRateLimit(`forgot:${ip}`, 5, 15 * 60 * 1000, "Too many attempts. Try again in a few minutes.");
  const body = forgotSchema.parse(await request.json());
  const settings = await getSettings();
  if (body.email.trim().toLowerCase() === settings.admin.email) {
    const token = randomBytes(32).toString("base64url");
    settings.admin.resetTokenHash = createHash("sha256").update(token).digest("hex");
    settings.admin.resetExpires = new Date(Date.now() + 30 * 60 * 1000);
    await settings.save();
    const base = (process.env.APP_URL || "http://localhost:3001").replace(/\/$/, "");
    console.info(`Password reset link: ${base}/reset/${token}`);
  }
  return NextResponse.json({ message: MESSAGE });
});
