import { jalaliToIso, latinDigits, todayIso } from "./calendar";

// Compare actual calendar dates rather than the Persian display strings.
function moment(value: unknown, time: unknown = ""): number | null {
  const text = latinDigits(String(value ?? ""))
    .replace(/[\u200e\u200f\u061c]/g, "")
    .trim();
  const match = text.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})(?:$|[ T])/);
  let iso: string | null = null;
  if (text === "امروز") iso = todayIso();
  else if (match) {
    const year = Number(match[1]);
    iso =
      year < 1700
        ? jalaliToIso(`${match[1]}/${match[2]}/${match[3]}`)
        : `${match[1]}-${match[2].padStart(2, "0")}-${match[3].padStart(2, "0")}`;
  }
  if (!iso) return null;
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  )
    return null;
  const rawTime = latinDigits(
    String(time || text.match(/[ T](\d{1,2}:\d{2}(?::\d{2})?)/)?.[1] || ""),
  );
  const clock = rawTime.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (
    clock &&
    Number(clock[1]) < 24 &&
    Number(clock[2]) < 60 &&
    Number(clock[3] || 0) < 60
  )
    date.setUTCHours(Number(clock[1]), Number(clock[2]), Number(clock[3] || 0));
  return date.getTime();
}
export function compareDates(
  a: unknown,
  b: unknown,
  aTime: unknown = "",
  bTime: unknown = "",
  newestFirst = false,
) {
  const left = moment(a, aTime),
    right = moment(b, bTime);
  // Missing dates stay at the bottom in either direction.
  if (left === null) return right === null ? 0 : 1;
  if (right === null) return -1;
  return newestFirst ? right - left : left - right;
}
export function compareIds(a: unknown, b: unknown, newestFirst = false) {
  const left = Number(a),
    right = Number(b);
  return Number.isFinite(left) && Number.isFinite(right)
    ? newestFirst
      ? right - left
      : left - right
    : 0;
}
