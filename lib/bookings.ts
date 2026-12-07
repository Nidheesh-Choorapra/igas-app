import { Types } from "mongoose";
import { workDays, type WorkDay } from "@/lib/days";
import {
  activeAgreement,
  createAgreementLink,
  revokeAgreement,
  snapshotChanged,
} from "@/lib/agreements";
import { db } from "@/lib/db";
import {
  addDays,
  balanceOf,
  type Category,
  CATEGORY_LABEL,
  formatShortDate,
  kolkataStart,
  normalizeInstagram,
  personsLabel,
  safeHttpUrl,
  serviceTotals,
  type Status,
  todayIso,
  toIsoDate,
} from "@/lib/format";
import { HttpError } from "@/lib/http";
import { Booking, Client, one, rows, type BookingDoc, type ClientDoc } from "@/lib/models";
import { notify } from "@/lib/notify";
import type { BookingCreateInput, BookingUpdateInput, ClientInput } from "@/lib/schemas";
import { serializeBooking, serializeClient, type BookingView, type ClientView } from "@/lib/serialize";

function cleanClient(input: ClientInput) {
  return {
    name: input.name.trim(),
    phone: (input.phone || "").trim(),
    instagram: normalizeInstagram(input.instagram || ""),
    email: (input.email || "").trim().toLowerCase(),
    address: (input.address || "").trim(),
    notes: (input.notes || "").trim(),
  };
}

function assertMap(mapUrl: string | undefined) {
  const value = (mapUrl || "").trim();
  if (!value) return "";
  const safe = safeHttpUrl(value);
  if (!safe) throw new HttpError(400, "The map link needs to start with http or https.");
  return safe;
}

async function nextRef(eventDate: string) {
  const [year, month] = eventDate.split("-");
  const prefix = `IM-${year.slice(2)}${month}-`;
  const latest = one<BookingDoc>(
    await Booking.findOne({ ref: new RegExp(`^${prefix}`) })
      .sort({ ref: -1 })
      .lean(),
  );
  const sequence = latest ? Number(String(latest.ref).slice(prefix.length)) + 1 : 1;
  return `${prefix}${String(sequence).padStart(3, "0")}`;
}

function applyAutoStatus(
  status: Status,
  payments: { kind: string; amount: number }[],
  balanceDue: number,
  lastDate: string,
) {
  if (status === "cancelled" || status === "completed") return status;
  let next: Status = status;
  if (next === "lead" && payments.some((payment) => payment.kind === "advance" && payment.amount > 0)) {
    next = "advance";
  }
  if (next === "confirmed" && balanceDue <= 0 && lastDate <= todayIso()) next = "completed";
  return next;
}

function storedDays(days: (Omit<WorkDay, "mapUrl"> & { mapUrl?: string })[]) {
  const sorted = [...days].sort((a, b) => a.eventDate.localeCompare(b.eventDate) || a.readyBy.localeCompare(b.readyBy));
  const saved = sorted.map((day) => ({
    eventDate: kolkataStart(day.eventDate),
    readyBy: day.readyBy,
    location: day.location.trim(),
    mapUrl: assertMap(day.mapUrl),
    serviceLines: day.serviceLines,
  }));
  const first = saved[0];
  return {
    days: saved,
    eventDate: first.eventDate,
    readyBy: first.readyBy,
    location: first.location,
    mapUrl: first.mapUrl,
    serviceLines: first.serviceLines,
    persons: serviceTotals(first.serviceLines).persons,
  };
}

async function clientMap(ids: Types.ObjectId[]) {
  const clients = rows<ClientDoc>(await Client.find({ _id: { $in: ids } }).lean());
  return new Map(clients.map((client) => [client._id.toString(), client]));
}

export async function saveClient(input: ClientInput, clientId?: string) {
  await db();
  const data = cleanClient(input);
  if (clientId) {
    if (!Types.ObjectId.isValid(clientId)) throw new HttpError(404, "That client wasn't found.");
    const client = await Client.findByIdAndUpdate(clientId, data, { new: true });
    if (!client) throw new HttpError(404, "That client wasn't found.");
    return client;
  }
  return Client.create(data);
}

export async function clientChoices() {
  await db();
  const clients = rows<ClientDoc>(
    await Client.find().sort({ name: 1 }).limit(200).select("name phone instagram email address notes createdAt").lean(),
  );
  return clients.map((client) => serializeClient(client));
}

export async function listClients(query: string) {
  await db();
  const q = query.trim();
  const filter = q
    ? {
        $or: [
          { name: new RegExp(escapeRegex(q), "i") },
          { instagram: new RegExp(escapeRegex(q.replace(/^@/, "")), "i") },
          { email: new RegExp(escapeRegex(q), "i") },
        ],
      }
    : {};
  const clients = rows<ClientDoc>(await Client.find(filter).sort({ name: 1 }).limit(200).lean());
  const ids = clients.map((client) => client._id);
  const bookings = rows<BookingDoc>(
    await Booking.find({ clientId: { $in: ids } })
      .sort({ eventDate: 1 })
      .lean(),
  );
  const today = todayIso();
  return clients.map((client) => {
    const own = bookings.filter((booking) => booking.clientId.toString() === client._id.toString());
    const active = own.filter((booking) => booking.status !== "cancelled" && booking.status !== "completed");
    const next = active.find((booking) => toIsoDate(booking.eventDate) >= today) || active[0];
    let nextLabel = "";
    if (next) {
      const when = formatShortDate(toIsoDate(next.eventDate));
      nextLabel = next.status === "lead" ? `Lead ${when}` : `Next ${when}`;
    }
    return {
      ...serializeClient(client),
      bookingCount: own.filter((booking) => booking.status !== "cancelled").length,
      nextLabel,
    };
  });
}

export async function getClient(id: string) {
  await db();
  if (!Types.ObjectId.isValid(id)) throw new HttpError(404, "That client wasn't found.");
  const client = one<ClientDoc>(await Client.findById(id).lean());
  if (!client) throw new HttpError(404, "That client wasn't found.");
  const bookings = rows<BookingDoc>(await Booking.find({ clientId: client._id }).sort({ eventDate: -1 }).lean());
  const views = bookings.map((booking) => serializeBooking(booking, client, null));
  return { client: serializeClient(client), bookings: views };
}

export async function createClient(input: ClientInput) {
  const client = await saveClient(input);
  return serializeClient(client);
}

export async function updateClient(id: string, input: ClientInput) {
  const client = await saveClient(input, id);
  return serializeClient(client.toObject());
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function listBookings(filters: {
  status?: string;
  category?: string;
  from?: string;
  to?: string;
  q?: string;
  page?: number;
}) {
  await db();
  const page = Math.max(1, filters.page || 1);
  const pageSize = 50;
  const query: Record<string, unknown> = {};
  const status = filters.status || "upcoming";
  if (status === "upcoming") query.status = { $in: ["lead", "advance", "confirmed"] };
  else if (status !== "all") query.status = status;
  if (filters.category && filters.category !== "all") query.category = filters.category;
  if (filters.from || filters.to) {
    const range = {
      ...(filters.from ? { $gte: kolkataStart(filters.from) } : {}),
      ...(filters.to ? { $lt: kolkataStart(addDays(filters.to, 1)) } : {}),
    };
    query.$or = [{ eventDate: range }, { "days.eventDate": range }];
  }
  if (filters.q?.trim()) {
    const clients = rows<Pick<ClientDoc, "_id">>(
      await Client.find({ name: new RegExp(escapeRegex(filters.q.trim()), "i") })
        .select("_id")
        .lean(),
    );
    query.clientId = { $in: clients.map((client) => client._id) };
  }
  const sort = status === "upcoming" || status === "lead" || status === "advance" || status === "confirmed"
    ? { eventDate: 1 as const, readyBy: 1 as const }
    : { eventDate: -1 as const, readyBy: 1 as const };
  const [total, bookingRows] = await Promise.all([
    Booking.countDocuments(query),
    rows<BookingDoc>(
      await Booking.find(query)
        .sort(sort)
        .skip((page - 1) * pageSize)
        .limit(pageSize)
        .lean(),
    ),
  ]);
  const clients = await clientMap(bookingRows.map((row) => row.clientId));
  const items = bookingRows
    .map((row) => {
      const client = clients.get(row.clientId.toString());
      if (!client) return null;
      return serializeBooking(row, client, null);
    })
    .filter((item): item is BookingView => Boolean(item));
  return { items, total, page, pageSize };
}

export async function calendarMonth(month: string) {
  await db();
  if (!/^\d{4}-\d{2}$/.test(month)) throw new HttpError(400, "Choose a month.");
  const [year, mon] = month.split("-").map(Number);
  const nextMonth = mon === 12 ? `${year + 1}-01-01` : `${year}-${String(mon + 1).padStart(2, "0")}-01`;
  const range = { $gte: kolkataStart(`${month}-01`), $lt: kolkataStart(nextMonth) };
  const monthRows = rows<BookingDoc>(
    await Booking.find({
      status: { $ne: "cancelled" },
      $or: [{ eventDate: range }, { "days.eventDate": range }],
    })
      .sort({ eventDate: 1, readyBy: 1 })
      .lean(),
  );
  const clients = await clientMap(monthRows.map((row) => row.clientId));
  return monthRows.flatMap((row) => {
    const client = clients.get(row.clientId.toString());
    if (!client) return [];
    const view = serializeBooking(row, client, null);
    return view.days
      .filter((day) => day.eventDate.startsWith(month))
      .map((day, session) => ({
        id: view.id,
        session,
        eventDate: day.eventDate,
        clientName: client.name,
        status: view.status,
        readyBy: day.readyBy,
        category: view.category,
        persons: serviceTotals(day.serviceLines).persons,
        location: day.location,
        serviceLines: day.serviceLines,
        balanceDue: view.balanceDue,
      }));
  });
}

export async function getBooking(id: string) {
  await db();
  if (!Types.ObjectId.isValid(id)) throw new HttpError(404, "That booking wasn't found.");
  const booking = one<BookingDoc>(await Booking.findById(id).lean());
  if (!booking) throw new HttpError(404, "That booking wasn't found.");
  const [clientRow, agreement] = await Promise.all([
    Client.findById(booking.clientId).lean(),
    activeAgreement(id),
  ]);
  const client = one<ClientDoc>(clientRow);
  if (!client) throw new HttpError(404, "That client wasn't found.");
  return serializeBooking(booking, client, agreement);
}

async function resolveClient(input: { clientId?: string; client?: ClientInput }) {
  if (input.clientId) {
    if (input.client) await saveClient(input.client, input.clientId);
    const client = await Client.findById(input.clientId);
    if (!client) throw new HttpError(404, "That client wasn't found.");
    return client;
  }
  if (!input.client) throw new HttpError(400, "Choose a client or enter a new name.");
  return saveClient(input.client);
}

export async function createBooking(input: BookingCreateInput) {
  await db();
  const client = await resolveClient({ clientId: input.clientId || undefined, client: input.client });
  const saved = storedDays(input.days);
  const payments =
    input.advance && input.advance.amount > 0
      ? [
          {
            kind: "advance" as const,
            amount: input.advance.amount,
            mode: input.advance.mode,
            paidOn: kolkataStart(input.advance.paidOn),
            reference: input.advance.reference || "",
          },
        ]
      : [];
  const balanceDue = balanceOf(input.totalAmount, payments);
  const lastDate = toIsoDate(saved.days[saved.days.length - 1].eventDate);
  const status = applyAutoStatus(input.status, payments, balanceDue, lastDate);
  const ref = await nextRef(toIsoDate(saved.eventDate));
  const booking = await Booking.create({
    ref,
    clientId: client._id,
    status,
    category: input.category,
    ...saved,
    totalAmount: input.totalAmount,
    payments,
    balanceDue,
    notes: input.notes || "",
  });
  if (status === "lead") {
    await notify({
      type: "lead_created",
      bookingId: booking._id.toString(),
      title: `New lead: ${client.name}`,
      body: `${CATEGORY_LABEL[input.category as Category]} · ${formatShortDate(toIsoDate(saved.eventDate))} · ${saved.location}`,
    });
  }
  let agreementUrl: string | undefined;
  if (input.createAgreement) {
    const link = await createAgreementLink(booking._id.toString());
    agreementUrl = link.url;
  }
  const view = await getBooking(booking._id.toString());
  return { booking: view, agreementUrl };
}

export async function updateBooking(id: string, input: BookingUpdateInput) {
  await db();
  if (!Types.ObjectId.isValid(id)) throw new HttpError(404, "That booking wasn't found.");
  const booking = await Booking.findById(id);
  if (!booking) throw new HttpError(404, "That booking wasn't found.");
  const before = booking.toObject();
  if (input.clientId || input.client) {
    const client = await resolveClient({
      clientId: input.clientId || booking.clientId.toString(),
      client: input.client,
    });
    booking.clientId = client._id;
  }
  if (input.category) booking.category = input.category;
  if (input.days) Object.assign(booking, storedDays(input.days));
  if (input.totalAmount !== undefined) booking.totalAmount = input.totalAmount;
  if (input.notes !== undefined) booking.notes = input.notes;
  booking.balanceDue = balanceOf(booking.totalAmount, booking.payments);
  const lastDate = workDays(booking.toObject()).at(-1)?.eventDate || toIsoDate(booking.eventDate);
  booking.status = applyAutoStatus(booking.status, booking.payments, booking.balanceDue, lastDate);
  await booking.save();

  const agreement = await activeAgreement(id);
  let agreementUrl: string | undefined;
  let signedWarning = false;
  const changed = snapshotChanged(before, booking.toObject());
  if (agreement?.status === "sent" && changed) {
    const link = await createAgreementLink(id);
    agreementUrl = link.url;
  } else if (agreement?.status === "signed" && changed) {
    signedWarning = true;
  } else if (input.createAgreement && agreement?.status !== "signed" && agreement?.status !== "sent") {
    const link = await createAgreementLink(id);
    agreementUrl = link.url;
  }
  const view = await getBooking(id);
  return { booking: view, agreementUrl, signedWarning };
}

export async function setBookingStatus(id: string, status: Status, reason?: string) {
  await db();
  if (!Types.ObjectId.isValid(id)) throw new HttpError(404, "That booking wasn't found.");
  const booking = await Booking.findById(id);
  if (!booking) throw new HttpError(404, "That booking wasn't found.");
  if (status === "cancelled" && booking.status === "completed") {
    throw new HttpError(400, "A completed booking can't be cancelled.");
  }
  booking.status = status;
  if (status === "cancelled") {
    booking.cancelledReason = (reason || "").trim();
    await revokeAgreement(id);
  } else {
    booking.cancelledReason = "";
  }
  await booking.save();
  return getBooking(id);
}

export async function addPayment(
  id: string,
  payment: { kind: "advance" | "balance" | "other"; amount: number; mode: "upi" | "cash" | "bank"; paidOn: string; reference?: string },
) {
  await db();
  if (!Types.ObjectId.isValid(id)) throw new HttpError(404, "That booking wasn't found.");
  const booking = await Booking.findById(id);
  if (!booking) throw new HttpError(404, "That booking wasn't found.");
  if (booking.status === "cancelled") throw new HttpError(400, "This booking is cancelled.");
  booking.payments.push({
    kind: payment.kind,
    amount: payment.amount,
    mode: payment.mode,
    paidOn: kolkataStart(payment.paidOn),
    reference: payment.reference || "",
  });
  booking.balanceDue = balanceOf(booking.totalAmount, booking.payments);
  const lastDate = workDays(booking.toObject()).at(-1)?.eventDate || toIsoDate(booking.eventDate);
  booking.status = applyAutoStatus(booking.status, booking.payments, booking.balanceDue, lastDate);
  await booking.save();
  return getBooking(id);
}

export async function removePayment(id: string, paymentId: string) {
  await db();
  if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(paymentId)) {
    throw new HttpError(404, "That payment wasn't found.");
  }
  const booking = await Booking.findById(id);
  if (!booking) throw new HttpError(404, "That booking wasn't found.");
  const before = booking.payments.length;
  booking.payments.pull({ _id: paymentId });
  if (booking.payments.length === before) throw new HttpError(404, "That payment wasn't found.");
  booking.balanceDue = balanceOf(booking.totalAmount, booking.payments);
  await booking.save();
  return getBooking(id);
}

export type { ClientView };
