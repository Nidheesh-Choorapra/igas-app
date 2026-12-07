import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { getSettings } from "@/lib/db";
import { withErrors } from "@/lib/http";
import { passwordChangeSchema } from "@/lib/schemas";
import { requireAdmin } from "@/lib/session";

export const POST = withErrors(async (request: Request) => {
  const session = await requireAdmin();
  const body = passwordChangeSchema.parse(await request.json());
  const settings = await getSettings();
  const current = await bcrypt.compare(body.currentPassword, settings.admin.passwordHash);
  if (!current || session.email !== settings.admin.email) {
    return NextResponse.json({ error: "The current password isn't right." }, { status: 400 });
  }
  settings.admin.passwordHash = await bcrypt.hash(body.newPassword, 12);
  settings.admin.resetTokenHash = "";
  settings.admin.resetExpires = undefined;
  await settings.save();
  return NextResponse.json({ ok: true });
});
