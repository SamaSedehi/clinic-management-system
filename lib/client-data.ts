// دادهٔ اصلی در سرور است. localStorage فقط یک نسخهٔ کمکی برای نمایش سریع است.
import { postJson } from "./http";
import { seed, type Row } from "./seed";

export function read(key: string): Row[] {
  try {
    const raw = localStorage.getItem("clinic-" + key);
    if (raw) {
      const stored = JSON.parse(raw);
      return Array.isArray(stored) ? stored : [];
    }
    if (key === "doctors" || key === "schedules") return seed[key] || [];
    return [];
  } catch {
    return [];
  }
}

export function cacheRows(key: string, rows: Row[]) {
  localStorage.setItem("clinic-" + key, JSON.stringify(rows));
  window.dispatchEvent(new CustomEvent("clinic-data", { detail: key }));
}

// فقط بعد از تأیید سرور، نسخهٔ مرورگر به‌روز می‌شود.
export async function write(key: string, rows: Row[]): Promise<Row[]> {
  let saved = rows;
  if (["doctors", "payments", "records", "prescriptions"].includes(key)) {
    const data = await postJson("/api/data", { key, rows });
    saved = data.rows;
  }
  cacheRows(key, saved);
  return saved;
}

export function getSessionName() {
  try {
    return (
      JSON.parse(localStorage.getItem("clinic-session") || "{}").name ||
      "بیمار نمونه"
    );
  } catch {
    return "بیمار نمونه";
  }
}

export function applyTheme() {
  try {
    const color = JSON.parse(
      localStorage.getItem("clinic-settings") || "{}",
    ).clinicColor;
    if (/^#[0-9a-f]{6}$/i.test(color || "")) {
      document.documentElement.style.setProperty("--clinic-color", color);
      document.documentElement.dataset.customTheme = "true";
    }
  } catch {}
}
