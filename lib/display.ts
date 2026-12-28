import {
  isoToJalali,
  jalaliToIso,
  latinDigits,
  weekdayOfIso,
} from "./calendar";
import { type Row } from "./seed";

export function appointmentDateLabel(value: unknown) {
  const v = String(value || "");
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : jalaliToIso(v);
  return iso ? `${weekdayOfIso(iso)} ${isoToJalali(iso)}` : v;
}

export function toman(v: unknown) {
  return Number(v || 0).toLocaleString("fa-IR") + " تومان";
}

export function statusFa(x: unknown) {
  return (
    (
      {
        Pending: "در انتظار",
        Approved: "در انتظار",
        Completed: "تکمیل شده",
        Cancelled: "لغو شده",
        RefundPending: "در انتظار بازپرداخت",
        Refunded: "بازپرداخت انجام شد",
        Paid: "پرداخت شده",
        Available: "آزاد",
        Booked: "رزرو شده",
      } as Record<string, string>
    )[String(x)] || String(x || "—")
  );
}

export function fa(value: unknown) {
  return String(value ?? "").replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

export function notificationDate(row: Row) {
  const value = latinDigits(String(row.date || ""))
    .replace(/[\u200e\u200f\u061c]/g, "")
    .trim();
  if (value === "امروز") {
    const id = Number(row.id);
    const date =
      id >= 1000000000000 && id <= Date.now() ? new Date(id) : new Date();
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Tehran",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      })
        .formatToParts(date)
        .map((p) => [p.type, p.value]),
    );
    return `${parts.year}-${parts.month}-${parts.day}`;
  }
  const match = value.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (!match) return value;
  return Number(match[1]) < 1700
    ? jalaliToIso(value) || value
    : `${match[1]}-${match[2].padStart(2, "0")}-${match[3].padStart(2, "0")}`;
}
