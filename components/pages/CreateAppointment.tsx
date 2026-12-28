"use client";
import { FormEvent, useEffect, useState } from "react";
import { useRows } from "../../hooks/useRows";
import {
  currentTime,
  isoToJalali,
  jalaliToIso,
  latinDigits,
  todayIso,
} from "../../lib/calendar";
import { cacheRows, getSessionName } from "../../lib/client-data";
import { compareDates } from "../../lib/date-order";
import { appointmentDateLabel, fa, toman } from "../../lib/display";
import { type Row } from "../../lib/seed";
import { Alert, Title } from "../common";
import ShamsiPicker from "../ShamsiPicker";

// تاریخ و ساعت انتخابی به سرور ارسال می‌شود؛ کنترل تداخل در سرور است.
export function CreateAppointment({
  onNavigate,
}: {
  onNavigate: (s: string) => void;
}) {
  const [selected, setSelected] = useState<Row | null>(null),
    [doctors] = useRows("doctors"),
    [schedules] = useRows("schedules"),
    [appointments] = useRows("appointments");
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [rawDate, setRawDate] = useState(""),
    [hour, setHour] = useState(""),
    [minute, setMinute] = useState(""),
    [priority, setPriority] = useState("Normal");
  useEffect(() => {
    try {
      setSelected(
        JSON.parse(localStorage.getItem("clinic-selected-doctor") || "null"),
      );
      setPriority(localStorage.getItem("clinic-booking-priority") || "Normal");
    } catch {}
  }, []);
  const currentDoctor = doctors.find(
    (d) => String(d.id) === String(selected?.id),
  );
  // اطلاعات تازهٔ سرور اولویت دارد؛ عکس ذخیره‌شده در انتخاب اولیه نیز
  // در صورت نبودن عکس در پاسخ فهرست، حفظ می‌شود.
  const doctor: Row | null = currentDoctor
    ? { ...selected, ...currentDoctor, photo: currentDoctor.photo || selected?.photo || "" }
    : selected;
  const iso = jalaliToIso(rawDate),
    own = schedules
      .filter((s) => s.doctor === doctor?.name)
      .sort((a, b) =>
        compareDates(
          a.availableDate,
          b.availableDate,
          a.availableTime,
          b.availableTime,
        ),
      );
  const myAppointments = appointments.filter(
    (a) => a.patient === getSessionName(),
  );
  const available = own.filter(
    (s) =>
      s.status === "Available" &&
      (String(s.availableDate) > todayIso() ||
        (s.availableDate === todayIso() &&
          String(s.availableTime) > currentTime())) &&
      !myAppointments.some(
        (a) =>
          jalaliToIso(String(a.date)) === s.availableDate &&
          (a.doctor === doctor?.name ||
            latinDigits(String(a.time)) === s.availableTime),
      ),
  );
  const first = available[0];
  useEffect(() => {
    if (priority === "Emergency") {
      setRawDate(first ? isoToJalali(String(first.availableDate)) : "");
      const time = String(first?.availableTime || "").split(":");
      setHour(time[0] || "");
      setMinute(time[1] || "");
    }
  }, [priority, first?.id]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !doctor) return;
    setError("");
    if (!iso) {
      setError("تاریخ شمسی معتبر انتخاب کنید.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "book",
          doctorId: doctor.id,
          date: iso,
          time: hour + ":" + minute,
          priority,
          notes: new FormData(e.currentTarget).get("notes"),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(fa(data.error || "ثبت نوبت انجام نشد."));
        const fresh = await fetch("/api/schedules").then((r) => r.json());
        if (fresh.schedules) cacheRows("schedules", fresh.schedules);
        return;
      }
      cacheRows("schedules", data.schedules);
      cacheRows("appointments", [data.appointment, ...appointments]);
      localStorage.setItem(
        "clinic-draft-appointment",
        JSON.stringify(data.appointment),
      );
      onNavigate("payment");
    } catch {
      setError("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
    } finally {
      setBusy(false);
    }
  }
  const daySlots = own.filter((s) => s.availableDate === iso);
  return (
    <>
      <Title icon="calendar-check">رزرو نوبت</Title>
      {!doctor ? (
        <Alert kind="warning">ابتدا پزشک انتخاب کنید.</Alert>
      ) : (
        <div className="booking-layout">
          <div className="card doctor-summary">
            <div className="card-body p-4">
              <div className="doctor-avatar doctor-avatar-large">
                {doctor.photo ? (
                  <img
                    src={String(doctor.photo)}
                    alt={"عکس " + String(doctor.name)}
                    className="doctor-avatar-image"
                  />
                ) : (
                  "👨‍⚕️"
                )}
              </div>
              <h5 className="mt-3">{String(doctor.name)}</h5>
              <span className="badge bg-success">
                {String(doctor.speciality)}
              </span>
              <hr />
              <p>روزهای حضور: {String(doctor.availableDays || "—")}</p>
              <p>
                ساعت‌های حضور: <b>{fa(doctor.availableTimes || "—")}</b>
              </p>
              <p>تعرفهٔ ویزیت: {toman(doctor.fee)}</p>
              {(doctor.doctorAbout || doctor.floor || doctor.unit) && (
                <>
                  <hr />
                  <h6 className="fw-bold">درباره این پزشک</h6>
                  {doctor.doctorAbout && (
                    <p className="text-muted">{String(doctor.doctorAbout)}</p>
                  )}
                  {(doctor.floor || doctor.unit) && (
                    <p className="mb-0">
                      <i className="bi bi-geo-alt ms-1" />
                      {doctor.floor ? `طبقه ${String(doctor.floor)}` : ""}
                      {doctor.floor && doctor.unit ? "، " : ""}
                      {doctor.unit ? `واحد ${String(doctor.unit)}` : ""}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="card booking-form-card">
            <div className="card-body p-4">
              {error && <Alert kind="danger">{error}</Alert>}
              <form onSubmit={submit}>
                <fieldset className="priority-options mb-4">
                  <legend>اولویت نوبت</legend>
                  {[
                    ["Normal", "عادی"],
                    ["Emergency", "اورژانسی"],
                  ].map(([v, label]) => (
                    <label key={v} className={priority === v ? "chosen" : ""}>
                      <input
                        type="radio"
                        name="priority"
                        value={v}
                        checked={priority === v}
                        onChange={() => {
                          setPriority(v);
                          setError("");
                        }}
                      />
                      {label}
                    </label>
                  ))}
                </fieldset>
                {priority === "Emergency" && (
                  <Alert kind={first ? "info" : "warning"}>
                    {first
                      ? `اولین نوبت آزاد مناسب شما: ${appointmentDateLabel(first.availableDate)} — ${fa(first.availableTime)}`
                      : "نوبت آزاد سازگار با نوبت‌های فعلی شما وجود ندارد."}
                  </Alert>
                )}
                <ShamsiPicker
                  value={rawDate}
                  onChange={(v) => {
                    setRawDate(v);
                    setError("");
                  }}
                  disabled={priority === "Emergency"}
                  presenceDates={[
                    ...new Set(own.map((s) => String(s.availableDate))),
                  ]}
                />
                {iso && (
                  <p className="small text-success">
                    {appointmentDateLabel(iso)}
                  </p>
                )}
                <div className="time-select-row" dir="rtl">
                  <div>
                    <label className="form-label" htmlFor="booking-hour">
                      ساعت
                    </label>
                    <select
                      id="booking-hour"
                      className="form-select"
                      value={hour}
                      onChange={(e) => setHour(e.target.value)}
                      disabled={priority === "Emergency"}
                      required
                    >
                      <option value="">ساعت</option>
                      {Array.from({ length: 24 }, (_, i) =>
                        String(i).padStart(2, "0"),
                      ).map((x) => (
                        <option key={x} value={x}>
                          {fa(x)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <span>:</span>
                  <div>
                    <label className="form-label" htmlFor="booking-minute">
                      دقیقه
                    </label>
                    <select
                      id="booking-minute"
                      className="form-select"
                      value={minute}
                      onChange={(e) => setMinute(e.target.value)}
                      disabled={priority === "Emergency"}
                      required
                    >
                      <option value="">دقیقه</option>
                      {[0, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]
                        .map((i) => String(i).padStart(2, "0"))
                        .map((x) => (
                          <option key={x} value={x}>
                            {fa(x)}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
                {priority === "Normal" && iso && (
                  <div className="slot-hints">
                    <small>
                      {daySlots.length
                        ? "ساعت‌های حضور در روز انتخاب‌شده:"
                        : "پزشک برای این روز برنامهٔ حضور ندارد."}
                    </small>
                    <div>
                      {daySlots.map((s) => (
                        <button
                          className={s.status === "Booked" ? "slot-booked" : ""}
                          key={String(s.id)}
                          type="button"
                          disabled={s.status === "Booked"}
                          onClick={() => {
                            const [h, m] = String(s.availableTime).split(":");
                            setHour(h);
                            setMinute(m);
                            setError("");
                          }}
                        >
                          {fa(s.availableTime)}
                          {s.status === "Booked" ? " · رزرو شده" : ""}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <label className="form-label mt-3">
                  شرح حال یا یادداشت (اختیاری)
                </label>
                <textarea name="notes" className="form-control mb-4" rows={3} />
                <button
                  className="btn btn-success w-100 py-3"
                  disabled={busy || (priority === "Emergency" && !first)}
                >
                  {busy ? "در حال ثبت…" : "ثبت نوبت و ادامه به پرداخت"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
