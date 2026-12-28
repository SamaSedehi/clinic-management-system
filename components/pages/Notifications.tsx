"use client";
import { useRows } from "../../hooks/useRows";
import { compareDates, compareIds } from "../../lib/date-order";
import { appointmentDateLabel, notificationDate } from "../../lib/display";
import { Title } from "../common";

// اعلان‌های همین حساب از جدید به قدیم نمایش داده می‌شوند.
export function Notifications() {
  const [rows] = useRows("notifications");
  const me = JSON.parse(
    typeof window !== "undefined"
      ? localStorage.getItem("clinic-session") || "{}"
      : "{}",
  );
  const visible = rows.filter(
    (r) =>
      (r.patientId === me.id || (!r.patientId && r.patient === me.name)) &&
      Number(r.createdAt || 0) >= Number(me.createdAt || 0),
  );
  return (
    <>
      <Title icon="bell">اعلان‌ها</Title>
      <div className="row g-3">
        {[...visible]
          .sort(
            (a, b) =>
              compareDates(
                notificationDate(a),
                notificationDate(b),
                "",
                "",
                true,
              ) || compareIds(a.id, b.id, true),
          )
          .map((r) => (
            <div className="col-12" key={String(r.id)}>
              <div className="card">
                <div className="card-body">
                  <div className="d-flex justify-content-between">
                    <strong>
                      <i className="bi bi-bell text-primary ms-2" />
                      {String(r.message || "").includes("به سامانه نوبت") &&
                      String(r.message || "").includes("خوش آمدید")
                        ? "ورود به سایت"
                        : String(r.title || r.type)}
                    </strong>
                    <small className="text-muted">
                      {appointmentDateLabel(notificationDate(r))}
                    </small>
                  </div>
                  <p className="mb-0 mt-2">{String(r.message)}</p>
                </div>
              </div>
            </div>
          ))}
        {visible.length === 0 && (
          <div className="text-muted">اعلانی ثبت نشده است.</div>
        )}
      </div>
    </>
  );
}
