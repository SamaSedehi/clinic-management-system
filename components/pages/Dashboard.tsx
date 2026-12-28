"use client";
import { useEffect, useState } from "react";
import { useRows } from "../../hooks/useRows";
import { getSessionName } from "../../lib/client-data";
import { compareDates, compareIds } from "../../lib/date-order";
import { appointmentDateLabel, fa, toman } from "../../lib/display";
import { nav } from "../../lib/navigation";
import { type Role } from "../../lib/seed";
import { Alert, Title } from "../common";

// عددهای بالای داشبورد از داده‌های همین حساب محاسبه می‌شوند.
export function Dashboard({
  role,
  onNavigate,
}: {
  role: Role;
  onNavigate: (s: string) => void;
}) {
  const [appointments] = useRows("appointments"),
    [payments] = useRows("payments"),
    [doctors, saveDoctors] = useRows("doctors"),
    [users] = useRows("users");
  const [fee, setFee] = useState("0"),
    [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const name = getSessionName(),
    doctor = doctors.find((d) => d.name === name);
  useEffect(() => {
    if (doctor) setFee(String(doctor.fee || 0));
  }, [doctor?.fee]);
  const ownAppointments =
    role === "doctor"
      ? appointments.filter((a) => a.doctor === name)
      : appointments;
  const patientAppointments =
    role === "patient"
      ? appointments
          .filter(
            (appointment) =>
              appointment.patient === name &&
              appointment.status !== "Cancelled",
          )
          .sort(
            (a, b) =>
              Number(a.status === "Completed") -
                Number(b.status === "Completed") ||
              compareDates(a.date, b.date, a.time, b.time) ||
              compareIds(a.id, b.id),
          )
      : [];
  const ownPayments =
    role === "doctor" ? payments.filter((p) => p.doctor === name) : payments;
  const paid = ownPayments
    .filter((p) => p.status === "Paid")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const tiles =
    role === "admin"
      ? [
          [
            "👥",
            users.filter((u) => u.role === "بیمار").length,
            "بیماران",
            "users",
          ],
          [
            <i
              key="doctor-icon"
              className="bi bi-person-badge-fill"
              aria-hidden="true"
            />,
            doctors.length,
            "پزشکان",
            "doctors",
          ],
          ["📅", appointments.length, "نوبت‌ها", "appointments"],
          ["💳", toman(paid), "درآمد دریافتی", "payments"],
        ]
      : role === "doctor"
        ? [
            ["💳", toman(paid), "درآمد دریافتی", "incomeDetail"],
            ["📋", ownAppointments.length, "کل نوبت‌ها", "appointment"],
            [
              "⏳",
              ownAppointments.filter((a) => a.status !== "Completed").length,
              "در انتظار",
              "appointment?pending",
            ],
          ]
        : [];
  const links =
    role === "patient"
      ? [
          {
            key: "prescriptions",
            label: "نسخه‌ها",
            icon: "file-earmark-medical",
            description: "مشاهده نسخه‌های پزشکی",
          },
          {
            key: "bookAppointment",
            label: "رزرو نوبت",
            icon: "calendar3",
            description: "نوبت جدید بگیرید",
          },
          {
            key: "browseDoctors",
            label: "پزشکان",
            icon: "heart-pulse",
            description: "مشاهده و جستجو",
          },
          {
            key: "notifications",
            label: "اعلان‌ها",
            icon: "bell",
            description: "مشاهده اعلان‌ها",
          },
          {
            key: "paymentHistory",
            label: "تاریخچه پرداخت",
            icon: "wallet2",
            description: "مشاهده و مدیریت",
          },
        ]
      : nav[role]
          .filter((x) => x.key !== "dashboard")
          .map((x) => ({ ...x, description: "مشاهده و مدیریت" }));
  return (
    <>
      {role === "patient" && (
        <p className="patient-welcome">
          <strong>{name}</strong>، خوش آمدید
        </p>
      )}
      <section className="dashboard-hero">
        <div className="hero-copy">
          <p>سلام {name} عزیز!</p>
          <h1>
            <em>زندگی سالم</em> با یک انتخاب درست
          </h1>
          <span>رزرو نوبت از بهترین پزشکان متخصص تنها با چند کلیک</span>
        </div>
      </section>
      <Title icon="speedometer2">
        {role === "admin"
          ? "داشبورد مدیریت"
          : role === "doctor"
            ? "داشبورد پزشک"
            : "داشبورد بیمار"}
      </Title>
      {role === "doctor" && (
        <p className="text-muted">
          تخصص: <strong>{String(doctor?.speciality || "عمومی")}</strong>
        </p>
      )}
      {tiles.length > 0 && (
        <div className="row g-3 mb-4">
          {tiles.map(([icon, value, label, key]) => (
            <div className="col-6 col-xl-3" key={String(key)}>
              <button
                className="card stat-card text-center w-100 h-100"
                onClick={() => onNavigate(String(key))}
              >
                <div className="stat-emoji">{icon}</div>
                <div className="fw-bold fs-5 mt-2">{value}</div>
                <small>{label}</small>
              </button>
            </div>
          ))}
        </div>
      )}
      {role === "patient" && (
        <section className="card mb-4">
          <div className="card-body p-4">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
              <h5 className="mb-0">
                <i className="bi bi-calendar-check ms-2" />
                نوبت‌های رزروشده شما
              </h5>
              <button
                className="btn btn-outline-primary btn-sm"
                onClick={() => onNavigate("appointment")}
              >
                مشاهده همه نوبت‌ها
              </button>
            </div>
            {patientAppointments.length ? (
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead>
                    <tr>
                      <th>نام پزشک</th>
                      <th>تاریخ</th>
                      <th>ساعت</th>
                      <th>وضعیت</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patientAppointments.slice(0, 5).map((appointment) => (
                      <tr key={String(appointment.id)}>
                        <td>{String(appointment.doctor)}</td>
                        <td>{appointmentDateLabel(appointment.date)}</td>
                        <td>{fa(appointment.time)}</td>
                        <td>
                          <span
                            className={`badge ${
                              appointment.status === "Completed"
                                ? "bg-primary"
                                : "bg-warning text-dark"
                            }`}
                          >
                            {appointment.status === "Completed"
                              ? "تکمیل شده"
                              : "در انتظار"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-muted mb-0">
                هنوز نوبت رزروشده‌ای ندارید. برای دریافت نوبت از بخش رزرو نوبت اقدام کنید.
              </p>
            )}
          </div>
        </section>
      )}
      <div
        className={`dashboard-shortcuts ${role === "patient" ? "patient-shortcuts" : ""}`}
      >
        {links.map((x) => (
          <button
            key={x.key}
            className="card menu-card"
            onClick={() => onNavigate(x.key)}
          >
            <span className="menu-emoji">
              <i className={`bi bi-${x.icon}`} />
            </span>
            <span className="menu-text">
              <strong>{x.label}</strong>
              <small>{x.description}</small>
            </span>
            <span className="menu-arrow">←</span>
          </button>
        ))}
      </div>
      {role === "doctor" && (
        <div className="card form-card mt-4">
          <div className="card-body p-4">
            <h5>تعرفه ویزیت</h5>
            {saved && <Alert>تعرفه با موفقیت ذخیره شد.</Alert>}
            {error && <Alert kind="danger">{error}</Alert>}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSaved(false);
                setError("");
                try {
                  await saveDoctors(
                    doctors.map((d) =>
                      d.name === name
                        ? { ...d, fee: Math.max(0, Number(fee)) }
                        : d,
                    ),
                  );
                  setSaved(true);
                } catch (error) {
                  setError(
                    error instanceof Error ? error.message : "ذخیره انجام نشد.",
                  );
                }
              }}
            >
              <label className="form-label">مبلغ ویزیت (تومان)</label>
              <input
                className="form-control mb-3"
                type="number"
                min="0"
                value={fee}
                onChange={(e) => setFee(e.target.value)}
              />
              <button className="btn btn-success">ذخیره تعرفه</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
