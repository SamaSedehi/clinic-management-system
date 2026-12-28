// تبدیل تاریخ شمسی و میلادی؛ این بخش برای صحت روزها با آزمون بررسی می‌شود.
const faCalendar = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  weekday: "long",
});
const faCalendarNumeric = new Intl.DateTimeFormat("en-u-ca-persian-nu-latn", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
});
const dayIndexes: Record<string, number> = {
  یکشنبه: 0,
  دوشنبه: 1,
  سه‌شنبه: 2,
  "سه شنبه": 2,
  چهارشنبه: 3,
  پنجشنبه: 4,
  جمعه: 5,
  شنبه: 6,
};

export function latinDigits(value: string) {
  return value.replace(/[۰-۹٠-٩]/g, (d) =>
    String(
      "۰۱۲۳۴۵۶۷۸۹".indexOf(d) >= 0
        ? "۰۱۲۳۴۵۶۷۸۹".indexOf(d)
        : "٠١٢٣٤٥٦٧٨٩".indexOf(d),
    ),
  );
}
function parts(date: Date) {
  const p = Object.fromEntries(
    faCalendarNumeric.formatToParts(date).map((x) => [x.type, x.value]),
  );
  return { year: Number(p.year), month: Number(p.month), day: Number(p.day) };
}
function localIso(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function jalaliToIso(value: string): string | null {
  const m = latinDigits(value.trim()).match(
    /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/,
  );
  if (!m) return null;
  const jy = Number(m[1]),
    jm = Number(m[2]),
    jd = Number(m[3]);
  if (jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;
  const gy = jy + 621 + (jm >= 11 ? 1 : 0),
    gm = (jm + 1) % 12;
  const guess = new Date(gy, gm, jd, 12);
  for (let offset = -40; offset <= 40; offset++) {
    const candidate = new Date(guess);
    candidate.setDate(guess.getDate() + offset);
    const p = parts(candidate);
    if (p.year === jy && p.month === jm && p.day === jd)
      return localIso(candidate);
  }
  return null;
}
export function isoToJalali(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return value;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    12,
  );
  const p = Object.fromEntries(
    faCalendar.formatToParts(date).map((x) => [x.type, x.value]),
  );
  return `${p.year}/${p.month}/${p.day}`;
}

export function weekdayOfIso(value: string) {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return "";
  return new Intl.DateTimeFormat("fa-IR", { weekday: "long" }).format(
    new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12),
  );
}
export function upcomingIsoDates(
  day: string,
  count = 4,
  from = new Date(todayIso() + "T12:00:00"),
) {
  const target = dayIndexes[day.trim()];
  if (target === undefined) return [];
  const cursor = new Date(
      from.getFullYear(),
      from.getMonth(),
      from.getDate(),
      12,
    ),
    out: string[] = [];
  for (
    let i = 0;
    i < 90 && out.length < count;
    i++, cursor.setDate(cursor.getDate() + 1)
  )
    if (cursor.getDay() === target) out.push(localIso(cursor));
  return out;
}
export function todayIso() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
export function currentTime() {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tehran",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
}

export function jalaliMonthKey(value: string) {
  const iso = /^\d{4}-\d{2}-\d{2}/.test(value) ? value : jalaliToIso(value);
  return iso
    ? latinDigits(isoToJalali(iso)).split("/").slice(0, 2).join("/")
    : "";
}
export function inCurrentPeriod(value: string, period: string) {
  const iso = /^\d{4}-\d{2}-\d{2}/.test(value) ? value : jalaliToIso(value);
  if (!iso) return false;
  if (period === "month")
    return jalaliMonthKey(iso) === jalaliMonthKey(todayIso());
  if (period === "week") {
    const today = new Date(todayIso() + "T12:00:00Z");
    const start = new Date(today);
    start.setUTCDate(start.getUTCDate() - ((today.getUTCDay() + 1) % 7));
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 7);
    const date = new Date(iso + "T12:00:00Z");
    return date >= start && date < end;
  }
  return true;
}
