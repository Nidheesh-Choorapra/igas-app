import { workDays } from "@/lib/days";
import { db, getSettings } from "@/lib/db";
import {
  addDays,
  CATEGORY_LABEL,
  formatINR,
  formatReadyBy,
  formatShortDate,
  hasReached,
  kolkataStart,
  minutesOf,
  nowParts,
  serviceTotals,
  toIsoDate,
} from "@/lib/format";
import { Agreement, Booking, Client, Notification, one, rows, type AgreementDoc, type BookingDoc, type ClientDoc } from "@/lib/models";
import { notify } from "@/lib/notify";

const globalFlag = globalThis as unknown as { igaCron?: boolean };

async function claim(collection: "booking" | "agreement", id: unknown, key: string) {
  const model = collection === "booking" ? Booking : Agreement;
  const result = await model.updateOne(
    { _id: id, [`sentReminders.${key}`]: { $exists: false } },
    { $set: { [`sentReminders.${key}`]: new Date().toISOString() } },
  );
  return result.modifiedCount === 1;
}

export async function runReminders() {
  await db();
  const now = nowParts();
  const settingsDoc = await getSettings();
  const reminders = settingsDoc.reminders;
  const dayBeforeAt = minutesOf(reminders.dayBeforeAt || "19:00");
  const morningAt = minutesOf(reminders.morningOfAt || "05:00");
  const leadDays = reminders.leadAfterDays || 3;
  const balanceOn = reminders.balanceDue !== false;

  const horizonStart = kolkataStart(addDays(now.date, -3));
  const horizonEnd = kolkataStart(addDays(now.date, 3));
  const bookings = rows<BookingDoc>(await Booking.find({
    $or: [
      { status: "lead" },
      {
        status: { $in: ["advance", "confirmed"] },
        $or: [
          { eventDate: { $gte: horizonStart, $lt: horizonEnd } },
          { "days.eventDate": { $gte: horizonStart, $lt: horizonEnd } },
        ],
      },
    ],
  }).lean());
  const clientIds = bookings.map((booking) => booking.clientId);
  const clients = rows<ClientDoc>(await Client.find({ _id: { $in: clientIds } }).lean());
  const clientName = new Map(clients.map((client) => [client._id.toString(), client.name]));

  for (const booking of bookings) {
    const name = clientName.get(booking.clientId.toString()) || "A client";
    const days = workDays(booking);
    const eventDate = days[0]?.eventDate || toIsoDate(booking.eventDate);
    const lastDate = days.at(-1)?.eventDate || eventDate;
    const id = booking._id.toString();
    const active = booking.status === "advance" || booking.status === "confirmed";

    for (const day of days) {
      const dayBefore = addDays(day.eventDate, -1);
      const people = serviceTotals(day.serviceLines).persons;
      if (active && hasReached(now, dayBefore, dayBeforeAt) && now.date < day.eventDate) {
        const key = `dayBefore:${day.eventDate}`;
        if (await claim("booking", booking._id, key)) {
          await notify({
            type: "upcoming_work",
            bookingId: id,
            title: `Tomorrow: ${name}`,
            body: `${CATEGORY_LABEL[booking.category]} · ${people} ${people === 1 ? "person" : "persons"} · ready by ${formatReadyBy(day.readyBy)} · ${day.location}`,
          });
        }
      }

      if (active && now.date === day.eventDate && now.minutes >= morningAt) {
        const key = `morningOf:${day.eventDate}`;
        if (await claim("booking", booking._id, key)) {
          const balance =
            booking.balanceDue > 0
              ? `Balance ${formatINR(booking.balanceDue)} to collect.`
              : "Nothing left to collect.";
          await notify({
            type: "upcoming_work",
            bookingId: id,
            title: `Today: ${name}`,
            body: `Ready by ${formatReadyBy(day.readyBy)}. ${balance}`,
          });
        }
      }
    }

    const dayAfter = addDays(lastDate, 1);
    if (
      balanceOn &&
      active &&
      booking.balanceDue > 0 &&
      hasReached(now, dayAfter, minutesOf("10:00")) &&
      now.date <= addDays(dayAfter, 2)
    ) {
      const key = `balanceDue:${lastDate}`;
      if (await claim("booking", booking._id, key)) {
        await notify({
          type: "balance_due",
          bookingId: id,
          title: "Balance not recorded",
          body: `${formatINR(booking.balanceDue)} from ${name} not recorded yet`,
        });
      }
    }

    if (booking.status === "lead" && booking.createdAt) {
      const followDate = addDays(toIsoDate(booking.createdAt), leadDays);
      if (hasReached(now, followDate, minutesOf("10:00"))) {
        const key = "leadFollowUp";
        if (await claim("booking", booking._id, key)) {
          await notify({
            type: "lead_created",
            bookingId: id,
            title: `${name} is still a lead`,
            body: `For ${formatShortDate(eventDate)}, no advance after ${leadDays} days. Follow up?`,
          });
        }
      }
    }
  }

  const agreements = rows<AgreementDoc>(
    await Agreement.find({ status: "sent", expiresAt: { $gt: new Date() } }).lean(),
  );
  for (const agreement of agreements) {
    const expiry = toIsoDate(agreement.expiresAt);
    const warnDate = addDays(expiry, -2);
    if (!hasReached(now, warnDate, minutesOf("09:00"))) continue;
    const booking = bookings.find((item) => item._id.toString() === agreement.bookingId.toString());
    const loaded = booking || one<BookingDoc>(await Booking.findById(agreement.bookingId).lean());
    if (!loaded || loaded.status === "cancelled" || loaded.status === "completed") continue;
    if (await claim("agreement", agreement._id, "expiring")) {
      const name =
        clientName.get(loaded.clientId.toString()) ||
        (await Client.findById(loaded.clientId).lean())?.name ||
        "A client";
      await notify({
        type: "agreement_expiring",
        bookingId: loaded._id.toString(),
        title: `${name} hasn't signed yet`,
        body: "Agreement link expires in 2 days.",
      });
    }
  }

  const cutoff = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
  await Notification.deleteMany({ createdAt: { $lt: cutoff } });
}

const FIVE_MINUTES = 5 * 60 * 1000;

export function startScheduler() {
  if (globalFlag.igaCron) return;
  globalFlag.igaCron = true;
  const tick = () => {
    void runReminders().catch((error) => {
      console.error(error instanceof Error ? error.message : "Reminder run failed");
    });
  };
  setInterval(tick, FIVE_MINUTES);
  setTimeout(tick, 4000);
}
