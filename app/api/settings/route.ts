import { NextResponse } from "next/server";
import { getSettings } from "@/lib/db";
import { normalizeInstagram } from "@/lib/format";
import { withErrors } from "@/lib/http";
import { vapidPublicKey } from "@/lib/notify";
import { settingsSchema } from "@/lib/schemas";
import { requireAdmin } from "@/lib/session";

function present(settings: Awaited<ReturnType<typeof getSettings>>) {
  return {
    studioName: settings.studioName,
    studioAddress: settings.studioAddress,
    agreementClauses: settings.agreementClauses,
    reminders: settings.reminders,
    socialLinks: settings.socialLinks,
    theme: settings.theme,
    email: settings.admin.email,
    vapidPublicKey: vapidPublicKey(),
  };
}

export const GET = withErrors(async () => {
  await requireAdmin();
  return NextResponse.json(present(await getSettings()));
});

export const PATCH = withErrors(async (request: Request) => {
  await requireAdmin();
  const body = settingsSchema.parse(await request.json());
  const settings = await getSettings();
  if (body.studioName !== undefined) settings.studioName = body.studioName;
  if (body.studioAddress !== undefined) settings.studioAddress = body.studioAddress;
  if (body.agreementClauses) settings.agreementClauses = body.agreementClauses;
  if (body.reminders) settings.reminders = body.reminders;
  if (body.theme) settings.theme = body.theme;
  if (body.socialLinks) {
    settings.socialLinks = {
      instagram: normalizeInstagram(body.socialLinks.instagram || ""),
      email: (body.socialLinks.email || "").trim().toLowerCase(),
    };
  }
  await settings.save();
  return NextResponse.json(present(settings));
});
