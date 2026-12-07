import { toIsoDate } from "@/lib/format";

export type ServiceLine = { makeup: boolean; hair: boolean; saree: boolean; count: number };

export type WorkDay = {
  eventDate: string;
  readyBy: string;
  location: string;
  mapUrl: string;
  serviceLines: ServiceLine[];
};

type RawDay = {
  eventDate: Date | string;
  readyBy: string;
  location: string;
  mapUrl?: string;
  serviceLines?: ServiceLine[];
};

function cleanLine(line: ServiceLine): ServiceLine {
  return {
    makeup: Boolean(line.makeup),
    hair: Boolean(line.hair),
    saree: Boolean(line.saree),
    count: line.count,
  };
}

export function workDays(booking: RawDay & { days?: RawDay[] | null }): WorkDay[] {
  const source = booking.days?.length ? booking.days : [booking];
  return source
    .map((day) => ({
      eventDate: toIsoDate(day.eventDate),
      readyBy: day.readyBy,
      location: day.location,
      mapUrl: day.mapUrl || "",
      serviceLines: (day.serviceLines || []).map(cleanLine),
    }))
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate) || a.readyBy.localeCompare(b.readyBy));
}
