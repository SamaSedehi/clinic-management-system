"use client";
import { FormEvent, useState } from "react";
import { useRows } from "../../hooks/useRows";
import {
  isoToJalali,
  jalaliToIso,
  latinDigits,
  todayIso,
  upcomingIsoDates,
  weekdayOfIso,
} from "../../lib/calendar";
import { getSessionName } from "../../lib/client-data";
import { syncAvailability } from "../../lib/client-schedules";
import { compareDates, compareIds } from "../../lib/date-order";
import { fa } from "../../lib/display";
import { days } from "../../lib/navigation";
import { type Row } from "../../lib/seed";
import { Alert, DataTable, Status, Title } from "../common";

// پزشک می‌تواند روز و ساعت حضور خود را اضافه یا حذف کند.
export function Schedule() {
  const [rows, save] = useRows("schedules");
  const [type, setType] = useState("date");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const me = getSessionName();
  const own = rows
    .filter((r) => r.doctor === me)
    .sort(
      (a, b) =>
        compareDates(
          a.availableDate,
          b.availableDate,
          a.availableTime,
          b.availableTime,
        ) || compareIds(a.id, b.id),
    );
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setNotice("");
    const form = e.currentTarget,
      fd = new FormData(form),
      times = [
        ...new Set(fd.getAll("times").map((x) => latinDigits(String(x)))),
      ];
    const custom = latinDigits(String(fd.get("customTime") || "")).trim();
    if (custom && !times.includes(custom)) times.push(custom);
    if (times.some((t) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(t))) {
      setError("ساعت معتبر وارد کنید؛ مانند ۱۴:۳۰.");
      return;
    }
    if (times.length === 0) {
      setError("حداقل یک ساعت حضور انتخاب کنید.");
      return;
    }
    let dates: string[] = [];
    if (type === "weekly") {
      const day = String(fd.get("weekday") || "شنبه");
      dates = upcomingIsoDates(day, 4);
      if (!dates.length) {
        setError("روز انتخاب‌شده معتبر نیست.");
        return;
      }
    } else {
      const raw = String(fd.get("availableDate") || "");
      const iso = jalaliToIso(raw);
      if (!iso) {
        setError("تاریخ شمسی معتبر وارد کنید؛ مانند ۱۴۰۵/۰۷/۲۰.");
        return;
      }
      if (iso < todayIso()) {
        setError("تاریخ حضور نمی‌تواند در گذشته باشد.");
        return;
      }
      dates = [iso];
    }
    const duplicate = dates.some((date) =>
      times.some((time) =>
        rows.some(
          (s) =>
            s.doctor === me &&
            s.availableDate === date &&
            latinDigits(String(s.availableTime)) === time,
        ),
      ),
    );
    if (duplicate) {
      setError("یکی از ساعت‌های انتخابی برای این تاریخ قبلاً ثبت شده است.");
      return;
    }
    const additions = dates.flatMap((date) =>
      times.map((time) => ({
        id: `slot-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        doctor: me,
        availableDate: date,
        availableTime: time,
        status: "Available",
      })),
    );
    const next = [...additions, ...rows];
    try {
      const saved = await save(next);
      await syncAvailability(me, saved);
      setNotice(
        type === "weekly"
          ? "زمان‌بندی هفتگی برای چهار هفتهٔ آینده ثبت شد."
          : "زمان‌بندی با موفقیت ذخیره شد.",
      );
      form.reset();
    } catch (error) {
      setError(error instanceof Error ? error.message : "ذخیره انجام نشد.");
    }
  }
  async function remove(slot: Row) {
    const next = rows.filter((x) => x.id !== slot.id);
    try {
      const saved = await save(next);
      await syncAvailability(me, saved);
      setNotice("زمان‌بندی حذف شد.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "حذف انجام نشد.");
    }
  }
  return (
    <>
      <Title icon="calendar-plus">مدیریت زمان‌بندی</Title>
      {notice && <Alert>{notice}</Alert>}
      {error && <Alert kind="danger">{error}</Alert>}
      <div className="row g-4">
        <div className="col-lg-5">
          <div className="card">
            <div className="card-header bg-white">
              <h5>
                <i className="bi bi-plus-circle ms-2 text-warning" />
                افزودن زمان جدید
              </h5>
            </div>
            <div className="card-body p-4">
              <form onSubmit={add}>
                <label className="form-label">نوع برنامه</label>
                <div className="d-flex flex-wrap gap-4 mb-3">
                  <label>
                    <input
                      type="radio"
                      name="scheduleType"
                      value="date"
                      checked={type === "date"}
                      onChange={() => setType("date")}
                      className="ms-2"
                    />
                    تاریخ مشخص
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="scheduleType"
                      value="weekly"
                      checked={type === "weekly"}
                      onChange={() => setType("weekly")}
                      className="ms-2"
                    />
                    روز هفته (تکرار هفتگی)
                  </label>
                </div>
                {type === "date" ? (
                  <div className="mb-3">
                    <label className="form-label">تاریخ شمسی</label>
                    <input
                      className="form-control"
                      name="availableDate"
                      placeholder="۱۴۰۵/۰۷/۲۰"
                      dir="ltr"
                      inputMode="numeric"
                      required
                    />
                    <small className="text-muted">
                      تاریخ را به‌شکل سال/ماه/روز وارد کنید.
                    </small>
                  </div>
                ) : (
                  <>
                    <label className="form-label">روز هفته</label>
                    <select className="form-select mb-2" name="weekday">
                      {days.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                    <small className="text-muted">
                      برای چهار نوبت بعدی این روز برنامه ساخته می‌شود.
                    </small>
                  </>
                )}
                <label className="form-label mt-3">ساعت‌های ویزیت</label>
                <div className="time-grid">
                  {[
                    "09:00",
                    "10:00",
                    "11:00",
                    "12:00",
                    "14:00",
                    "15:00",
                    "16:00",
                    "17:00",
                    "18:00",
                    "19:00",
                  ].map((t) => (
                    <label className="form-check" key={t}>
                      <input
                        className="form-check-input ms-2"
                        type="checkbox"
                        name="times"
                        value={t}
                      />
                      {fa(t)}
                    </label>
                  ))}
                </div>
                <label className="form-label mt-3">یا ساعت دلخواه</label>
                <input
                  name="customTime"
                  className="form-control mb-3"
                  dir="ltr"
                  inputMode="numeric"
                  placeholder="۱۴:۳۰"
                  pattern="[۰-۹0-9]{2}:[۰-۹0-9]{2}"
                />
                <button className="btn btn-warning text-dark w-100">
                  <i className="bi bi-plus-circle ms-2" />
                  ذخیره زمان‌بندی
                </button>
              </form>
            </div>
          </div>
        </div>
        <div className="col-lg-7">
          <div className="card">
            <div className="card-header bg-white">
              <h5>
                <i className="bi bi-calendar3 ms-2 text-primary" />
                زمان‌بندی‌های ثبت‌شده
              </h5>
            </div>
            <div className="card-body p-0">
              <DataTable
                columns={["روز", "تاریخ شمسی", "ساعت", "وضعیت", "حذف"]}
                rows={own.map((s) => [
                  weekdayOfIso(String(s.availableDate)),
                  isoToJalali(String(s.availableDate)),
                  fa(s.availableTime),
                  <Status value={s.status} />,
                  s.status === "Available" ? (
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => remove(s)}
                    >
                      <i className="bi bi-trash" />
                    </button>
                  ) : (
                    <span className="text-muted small">—</span>
                  ),
                ])}
              />
              {own.length === 0 && (
                <div className="text-center text-muted py-4">
                  هنوز زمان‌بندی ثبت نشده است
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
