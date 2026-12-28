"use client";
import { useEffect, useState } from "react";
import { useRows } from "../../hooks/useRows";
import {
  currentTime,
  inCurrentPeriod,
  jalaliToIso,
  todayIso,
} from "../../lib/calendar";
import { cacheRows, getSessionName } from "../../lib/client-data";
import { compareDates, compareIds } from "../../lib/date-order";
import { appointmentDateLabel, fa } from "../../lib/display";
import { type Role, type Row } from "../../lib/seed";
import { Alert, Modal, Status, Title } from "../common";
import ShamsiPicker from "../ShamsiPicker";

// فهرست نوبت‌ها؛ بیمار امتیاز می‌دهد و پزشک فقط ویزیت را تکمیل می‌کند.
export function Appointments({ role }: { role: Role }) {
  const [rows] = useRows("appointments");
  const [schedules] = useRows("schedules");
  const [rescheduleRow, setRescheduleRow] = useState<Row | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [filter, setFilter] = useState(""),
    [period, setPeriod] = useState(""),
    [doctorFilter, setDoctorFilter] = useState("");
  const [allDoctors] = useRows("doctors");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("pending"))
      setFilter("pending");
  }, []);
  const myName = getSessionName();
  const shown = rows
    .filter(
      (r) =>
        (!period || inCurrentPeriod(String(r.date), period)) &&
        (!doctorFilter || r.doctor === doctorFilter) &&
        (role !== "patient" || r.patient === myName) &&
        (role !== "doctor" || r.doctor === myName) &&
        (!filter ||
          (filter === "pending" || filter === "Pending"
            ? r.status !== "Completed" && r.status !== "Cancelled"
            : r.status === filter)),
    )
    .sort(
      (a, b) =>
        (role === "admin"
          ? Number(b.priority === "Emergency") -
            Number(a.priority === "Emergency")
          : 0) ||
        compareDates(a.date, b.date, a.time, b.time) ||
        compareIds(a.id, b.id),
    );
  async function update(row: Row, status: string) {
    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "تکمیل نوبت انجام نشد.");
      cacheRows("appointments", data.appointments || []);
    } catch (error) {
      window.alert(
        error instanceof Error ? error.message : "تکمیل نوبت انجام نشد.",
      );
    }
  }
  const patient = role === "patient",
    doctor = role === "doctor";

  async function cancelAppointment(row: Row) {
    if (
      !window.confirm(
        "آیا از لغو این نوبت مطمئن هستید؟ در صورت پرداخت آنلاین، درخواست بازپرداخت برای پیگیری مدیر ثبت می‌شود.",
      )
    )
      return;
    setActionBusy(true);
    setActionError("");
    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", id: row.id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "لغو نوبت انجام نشد.");
      cacheRows("appointments", data.appointments || []);
      cacheRows("schedules", data.schedules || []);
      if (data.payments) cacheRows("payments", data.payments);
      window.alert(
        "نوبت لغو شد. ساعت آن آزاد شد." +
          (data.payments?.some((p: Row) => String(p.appointmentId) === String(row.id) && p.status === "RefundPending")
            ? " بازپرداخت وجه پرداخت‌شده در انتظار بررسی مدیر است."
            : ""),
      );
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "لغو نوبت انجام نشد.",
      );
    } finally {
      setActionBusy(false);
    }
  }

  async function openReschedule(row: Row) {
    setActionError("");
    setRescheduleRow(row);
    setRescheduleDate("");
    setRescheduleTime("");
    try {
      const response = await fetch("/api/schedules", { cache: "no-store" });
      const data = await response.json();
      if (response.ok && Array.isArray(data.schedules))
        cacheRows("schedules", data.schedules);
    } catch {
      setActionError("دریافت ساعت‌های آزاد انجام نشد.");
    }
  }

  const selectedIso = jalaliToIso(rescheduleDate);
  const freeSlots = schedules
    .filter(
      (slot) =>
        slot.doctor === rescheduleRow?.doctor &&
        slot.availableDate === selectedIso &&
        slot.status === "Available" &&
        (String(slot.availableDate) > todayIso() ||
          (String(slot.availableDate) === todayIso() &&
            String(slot.availableTime) > currentTime())) &&
        !rows.some(
          (appointment) =>
            String(appointment.id) !== String(rescheduleRow?.id) &&
            appointment.status !== "Cancelled" &&
            appointment.patient === myName &&
            jalaliToIso(String(appointment.date)) === String(slot.availableDate) &&
            (appointment.doctor === rescheduleRow?.doctor ||
              String(appointment.time) === String(slot.availableTime)),
        ),
    )
    .sort((a, b) =>
      String(a.availableTime).localeCompare(String(b.availableTime)),
    );

  async function submitReschedule() {
    if (!rescheduleRow || !selectedIso || !rescheduleTime || actionBusy) return;
    setActionBusy(true);
    setActionError("");
    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reschedule",
          id: rescheduleRow.id,
          date: rescheduleDate,
          time: rescheduleTime,
        }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "تغییر زمان نوبت انجام نشد.");
      cacheRows("appointments", data.appointments || []);
      cacheRows("schedules", data.schedules || []);
      if (data.payments) cacheRows("payments", data.payments);
      setRescheduleRow(null);
      window.alert("زمان نوبت با موفقیت تغییر کرد.");
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "تغییر زمان انجام نشد.",
      );
    } finally {
      setActionBusy(false);
    }
  }
  return (
    <>
      <Title
        icon={
          patient ? "calendar3" : doctor ? "calendar-check" : "calendar3-week"
        }
      >
        {patient
          ? "نوبت‌های من"
          : doctor
            ? filter === "pending"
              ? "نوبت‌های در انتظار"
              : "مدیریت نوبت‌ها"
            : "همه نوبت‌ها"}
      </Title>
      {doctor && (
        <div className="d-flex gap-2 mb-4">
          <button
            className={`btn btn-sm ${!filter ? "btn-primary" : "btn-outline-primary"}`}
            onClick={() => setFilter("")}
          >
            همه
          </button>
          <button
            className={`btn btn-sm ${filter === "pending" ? "btn-warning" : "btn-outline-warning"}`}
            onClick={() => setFilter(filter === "pending" ? "" : "pending")}
          >
            در انتظار
          </button>
        </div>
      )}
      {!patient && !doctor && (
        <div className="card mb-4">
          <div className="card-body row align-items-end">
            <div className="col-md-4">
              <label className="form-label">فیلتر بر اساس وضعیت</label>
              <select
                className="form-select"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="">همه</option>
                <option value="Pending">در انتظار</option>
                <option value="Completed">تکمیل شده</option>
                <option value="Cancelled">لغو شده</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">بازهٔ زمانی</label>
              <select
                aria-label="بازهٔ زمانی"
                className="form-select"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
              >
                <option value="">همهٔ تاریخ‌ها</option>
                <option value="month">نوبت‌های این ماه (شمسی)</option>
                <option value="week">نوبت‌های این هفته</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">پزشک</label>
              <select
                aria-label="فیلتر پزشک"
                className="form-select"
                value={doctorFilter}
                onChange={(e) => setDoctorFilter(e.target.value)}
              >
                <option value="">همهٔ پزشکان</option>
                {allDoctors.map((d) => (
                  <option key={String(d.id)} value={String(d.name)}>
                    {String(d.name)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}
      {patient && (
        <Alert kind="info">
          لغو یا جابه‌جایی نوبت تا حداقل ۲۴ ساعت پیش از زمان ویزیت امکان‌پذیر است. در صورت پرداخت قبلی، بازپرداخت نیازمند پیگیری مدیر است.
        </Alert>
      )}
      {patient && (
        <button
          className="btn btn-success mb-3"
          onClick={() => location.assign("/patient/bookAppointment")}
        >
          <i className="bi bi-calendar-plus ms-1" />
          رزرو نوبت جدید
        </button>
      )}
      {patient && actionError && <Alert kind="danger">{actionError}</Alert>}
      {patient && rescheduleRow && (
        <Modal
          title={`تغییر زمان نوبت با ${String(rescheduleRow.doctor)}`}
          onClose={() => {
            if (!actionBusy) {
              setRescheduleRow(null);
              setActionError("");
            }
          }}
        >
          {actionError && <Alert kind="danger">{actionError}</Alert>}
          <p className="text-muted small">
            جابه‌جایی فقط تا ۲۴ ساعت پیش از زمان فعلی و به ساعت آزاد همان پزشک امکان‌پذیر است.
          </p>
          <ShamsiPicker
            value={rescheduleDate}
            onChange={(value) => {
              setRescheduleDate(value);
              setRescheduleTime("");
              setActionError("");
            }}
            presenceDates={[
              ...new Set(
                schedules
                  .filter((slot) => slot.doctor === rescheduleRow.doctor)
                  .map((slot) => String(slot.availableDate)),
              ),
            ]}
          />
          <label className="form-label">ساعت‌های آزاد</label>
          <select
            className="form-select mb-3"
            value={rescheduleTime}
            onChange={(event) => setRescheduleTime(event.target.value)}
            disabled={!selectedIso || freeSlots.length === 0}
          >
            <option value="">
              {!selectedIso
                ? "ابتدا تاریخ را انتخاب کنید"
                : freeSlots.length
                  ? "انتخاب ساعت"
                  : "برای این تاریخ ساعت آزادی وجود ندارد"}
            </option>
            {freeSlots.map((slot) => (
              <option key={String(slot.id)} value={String(slot.availableTime)}>
                {String(slot.availableTime)}
              </option>
            ))}
          </select>
          <button
            className="btn btn-primary w-100"
            disabled={actionBusy || !rescheduleTime || !selectedIso}
            onClick={submitReschedule}
          >
            {actionBusy ? "در حال ذخیره…" : "ثبت زمان جدید"}
          </button>
        </Modal>
      )}
      <div className="card">
        <div className="card-body p-0 table-responsive">
          <table className="table table-hover mb-0">
            <thead>
              <tr>
                {patient ? (
                  <>
                    <th>#</th>
                    <th>پزشک</th>
                    <th>تاریخ</th>
                    <th>ساعت</th>
                    <th>وضعیت</th>
                    <th>اولویت</th>
                    <th>یادداشت</th>
                    <th>امتیازدهی</th>
                    <th>عملیات</th>
                  </>
                ) : (
                  <>
                    <th>#</th>
                    {!doctor && <th>بیمار</th>}
                    <th>{doctor ? "نام بیمار" : "پزشک"}</th>
                    <th>تاریخ</th>
                    <th>ساعت</th>
                    <th>وضعیت</th>
                    <th>اولویت</th>
                    {doctor && <th>عملیات</th>}
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {shown.map((a, i) => (
                <tr key={String(a.id)}>
                  <td>{i + 1}</td>
                  {patient ? (
                    <>
                      <td>{String(a.doctor)}</td>
                      <td>{appointmentDateLabel(a.date)}</td>
                      <td>{fa(a.time)}</td>
                      <td>
                        <Status value={a.status} />
                      </td>
                      <td>
                        {a.priority === "Emergency" ? (
                          <span className="badge bg-danger">🚨 اورژانسی</span>
                        ) : (
                          <span className="badge bg-success">عادی</span>
                        )}
                      </td>
                      <td>{String(a.notes || "—")}</td>
                      <td>
                        {a.status === "Completed" ? (
                          <RateForm appointment={a} />
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>
                        {a.status === "Pending" ? (
                          <div className="d-flex flex-wrap gap-1">
                            <button
                              className="btn btn-outline-primary btn-sm"
                              disabled={actionBusy}
                              onClick={() => openReschedule(a)}
                            >
                              تغییر زمان
                            </button>
                            <button
                              className="btn btn-outline-danger btn-sm"
                              disabled={actionBusy}
                              onClick={() => cancelAppointment(a)}
                            >
                              لغو نوبت
                            </button>
                          </div>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    </>
                  ) : (
                    <>
                      {!doctor && <td>{String(a.patient)}</td>}
                      <td>{String(doctor ? a.patient : a.doctor)}</td>
                      <td>{appointmentDateLabel(a.date)}</td>
                      <td>{fa(a.time)}</td>
                      <td>
                        <Status value={a.status} />
                      </td>
                      <td>
                        {a.priority === "Emergency" ? (
                          <span className="badge bg-danger">🚨 اورژانسی</span>
                        ) : (
                          <span className="badge bg-success">عادی</span>
                        )}
                      </td>
                      {doctor && (
                        <td>
                          <div className="d-flex gap-1">
                            {a.status !== "Completed" && (
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => update(a, "Completed")}
                              >
                                تکمیل
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {shown.length === 0 && (
            <div className="text-center text-muted py-4">
              هیچ نوبتی یافت نشد.
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export function RateForm({ appointment }: { appointment: Row }) {
  const [show, setShow] = useState(false),
    [rating, setRating] = useState(0),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [rows, save] = useRows("ratings");
  const hasRated = rows.some(
    (r) => String(r.appointmentId) === String(appointment.id),
  );
  if (hasRated)
    return <span className="rating-thanks">با تشکر از نظر شما</span>;
  return (
    <>
      <button className="btn btn-warning btn-sm" onClick={() => setShow(true)}>
        ★ امتیاز بدهید
      </button>
      {show && (
        <Modal title="امتیازدهی به پزشک" onClose={() => setShow(false)}>
          <h5 className="text-center">{String(appointment.doctor)}</h5>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!rating) {
                setError("تعداد ستاره‌ها را انتخاب کنید.");
                return;
              }
              setBusy(true);
              try {
                const response = await fetch("/api/data", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    action: "rate",
                    appointmentId: appointment.id,
                    stars: rating,
                    comment: new FormData(e.currentTarget).get("comment"),
                  }),
                });
                const data = await response.json();
                if (!response.ok) {
                  setError(data.error);
                  return;
                }
                save(data.rows);
                setShow(false);
              } catch {
                setError("امتیاز ثبت نشد؛ دوباره تلاش کنید.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <div className="rating-input" dir="ltr">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  className={n <= rating ? "selected" : ""}
                  aria-label={`${n} ستاره`}
                  onClick={() => setRating(n)}
                >
                  ★
                </button>
              ))}
            </div>
            {error && <Alert kind="danger">{error}</Alert>}
            <label className="form-label">نظر شما (اختیاری)</label>
            <textarea name="comment" className="form-control mb-3" />
            <button disabled={busy} className="btn btn-success w-100">
              ثبت امتیاز
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
