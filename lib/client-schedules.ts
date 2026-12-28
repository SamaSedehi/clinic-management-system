import {
  latinDigits,
  todayIso,
  upcomingIsoDates,
  weekdayOfIso,
} from "./calendar";
import { cacheRows, read, write } from "./client-data";
import { days } from "./navigation";
import { type Row } from "./seed";

export async function syncAvailability(name: string, schedules: Row[]) {
  const doctor = read("doctors").find((d) => d.name === name);
  if (!doctor) return;
  const own = schedules.filter(
    (s) => s.doctor === name && String(s.availableDate) >= todayIso(),
  );
  const weekdayNames = [
    ...new Set(own.map((s) => weekdayOfIso(String(s.availableDate)))),
  ].filter(Boolean);
  const times = [...new Set(own.map((s) => String(s.availableTime)))];
  await write(
    "doctors",
    read("doctors").map((d) =>
      d.name === name
        ? {
            ...d,
            availableDays: weekdayNames.join("، "),
            availableTimes: times.join("، "),
          }
        : d,
    ),
  );
}

export function daysFromText(value: string) {
  const text = value.trim();
  const range = text.split(" تا ");
  if (range.length === 2) {
    const a = days.indexOf(range[0]),
      b = days.indexOf(range[1]);
    if (a >= 0 && b >= 0) {
      const out: string[] = [];
      for (let i = a; ; i = (i + 1) % 7) {
        out.push(days[i]);
        if (i === b) break;
      }
      return out;
    }
  }
  return text
    .split(/[،,]/)
    .map((x) => x.trim())
    .filter((x) => days.includes(x));
}

export function slotsFromAvailability(
  name: string,
  dayText: string,
  timeText: string,
  prefix: string,
): Row[] {
  const times = [
    ...new Set(
      timeText
        .split(/[،,]/)
        .map((x) => latinDigits(x.trim()))
        .filter(Boolean),
    ),
  ];
  const slots: Row[] = [];
  for (const day of daysFromText(dayText)) {
    for (const date of upcomingIsoDates(day, 4)) {
      for (const time of times) {
        slots.push({
          id: `${prefix}-${date}-${time}-${Math.random().toString(36).slice(2)}`,
          doctor: name,
          availableDate: date,
          availableTime: time,
          status: "Available",
        });
      }
    }
  }
  return slots;
}

export async function publishSchedules(rows: Row[], doctor?: string) {
  const response = await fetch("/api/schedules", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ schedules: rows, doctor }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "ذخیرهٔ برنامه انجام نشد.");
  cacheRows("schedules", data.schedules);
}

export async function replaceFutureSlots(
  name: string,
  dayText: string,
  timeText: string,
) {
  const data = await fetch("/api/schedules", { cache: "no-store" }).then((r) =>
    r.json(),
  );
  const keep = (data.schedules as Row[]).filter(
    (s) =>
      s.doctor === name &&
      (s.status === "Booked" || String(s.availableDate) < todayIso()),
  );
  await publishSchedules(
    [
      ...slotsFromAvailability(name, dayText, timeText, `admin-${name}`),
      ...keep,
    ],
    name,
  );
}
