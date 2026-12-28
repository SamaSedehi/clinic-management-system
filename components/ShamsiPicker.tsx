"use client";
// تقویم شمسی فرم رزرو؛ نام ماه‌ها و روزها فارسی است.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  isoToJalali,
  jalaliToIso,
  latinDigits,
  todayIso,
} from "../lib/calendar";
const months = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];
const fa = (n: unknown) =>
  String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
export default function ShamsiPicker({
  value,
  onChange,
  disabled = false,
  presenceDates = [],
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  presenceDates?: string[];
}) {
  const [open, setOpen] = useState(false),
    [year, setYear] = useState(0),
    [month, setMonth] = useState(1);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const source = jalaliToIso(value) ? value : isoToJalali(todayIso());
    const [y, m] = latinDigits(source).split("/").map(Number);
    setYear(y);
    setMonth(m);
  }, [value]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  const cells = useMemo(() => {
    if (!year) return [];
    const first = jalaliToIso(`${year}/${month}/1`);
    if (!first) return [];
    const offset = (new Date(first + "T12:00:00Z").getUTCDay() + 1) % 7;
    const days = Array.from({ length: 31 }, (_, i) => ({
      day: i + 1,
      iso: jalaliToIso(`${year}/${month}/${i + 1}`),
    })).filter((d) => d.iso);
    return [...Array.from({ length: offset }, () => null), ...days];
  }, [year, month]);
  function move(delta: number) {
    let m = month + delta,
      y = year;
    if (m === 0) {
      m = 12;
      y--;
    }
    if (m === 13) {
      m = 1;
      y++;
    }
    setMonth(m);
    setYear(y);
  }
  return (
    <div className="shamsi-picker mb-3" ref={root}>
      <label className="form-label" htmlFor="appointment-date">
        تاریخ نوبت (شمسی)
      </label>
      <div className="date-input-group">
        <input
          id="appointment-date"
          name="appointmentDate"
          className="form-control"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          readOnly={disabled}
          placeholder="۱۴۰۵/۰۷/۲۷"
          dir="ltr"
          inputMode="numeric"
          required
        />
        <button
          className="calendar-trigger"
          type="button"
          onClick={() => setOpen(!open)}
          disabled={disabled}
          aria-label="باز کردن تقویم شمسی"
          aria-expanded={open}
        >
          <i className="bi bi-calendar3" /> تقویم
        </button>
      </div>
      {open && (
        <div className="calendar-popover" role="dialog" aria-label="تقویم شمسی">
          <div className="calendar-month">
            <button type="button" onClick={() => move(-1)} aria-label="ماه قبل">
              ‹
            </button>
            <strong>
              {months[month - 1]} {fa(year)}
            </strong>
            <button type="button" onClick={() => move(1)} aria-label="ماه بعد">
              ›
            </button>
          </div>
          <div className="calendar-grid">
            {["ش", "ی", "د", "س", "چ", "پ", "ج"].map((d, i) => (
              <span className="calendar-weekday" key={i}>
                {d}
              </span>
            ))}
            {cells.map((d, i) =>
              d ? (
                <button
                  key={d.iso}
                  type="button"
                  disabled={String(d.iso) < todayIso()}
                  className={[
                    presenceDates.includes(String(d.iso)) ? "presence-day" : "",
                    d.iso === jalaliToIso(value) ? "selected-day" : "",
                    d.iso === todayIso() ? "today-day" : "",
                  ].join(" ")}
                  onClick={() => {
                    onChange(isoToJalali(String(d.iso)));
                    setOpen(false);
                  }}
                  aria-label={isoToJalali(String(d.iso))}
                >
                  {fa(d.day)}
                </button>
              ) : (
                <span key={"empty" + i} />
              ),
            )}
          </div>
          <p className="small text-muted mb-0 mt-3">
            روزهای سبز: برنامهٔ حضور پزشک
          </p>
          <button
            className="btn btn-sm btn-outline-success mt-2"
            type="button"
            onClick={() => {
              onChange(isoToJalali(todayIso()));
              setOpen(false);
            }}
          >
            امروز
          </button>
        </div>
      )}
    </div>
  );
}
