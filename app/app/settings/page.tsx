import { SettingsForm } from "@/components/settings-form";
import { getSettings } from "@/lib/db";
import { vapidPublicKey } from "@/lib/notify";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await getSettings();
  return (
    <SettingsForm
      initial={{
        studioName: settings.studioName,
        studioAddress: settings.studioAddress || "",
        agreementClauses: settings.agreementClauses?.length ? [...settings.agreementClauses] : [""],
        reminders: {
          dayBeforeAt: settings.reminders?.dayBeforeAt || "19:00",
          morningOfAt: settings.reminders?.morningOfAt || "05:00",
          leadAfterDays: settings.reminders?.leadAfterDays || 3,
          balanceDue: settings.reminders?.balanceDue !== false,
        },
        socialLinks: {
          instagram: settings.socialLinks?.instagram || "",
          email: settings.socialLinks?.email || "",
        },
        theme: settings.theme || "dark",
        email: settings.admin.email,
        vapidPublicKey: vapidPublicKey(),
      }}
    />
  );
}
