"use client";
import { useEffect, useState } from "react";
import { useRows } from "../../hooks/useRows";
import { weekdayOfIso } from "../../lib/calendar";
import { fa, toman } from "../../lib/display";
import { type Row } from "../../lib/seed";
import { Title, stars } from "../common";

// جست‌وجوی پزشک و انتخاب او برای مرحلهٔ بعدی رزرو.
export function DoctorBooking({
  onNavigate,
}: {
  onNavigate: (s: string) => void;
}) {
  const [doctors] = useRows("doctors");
  const [schedules] = useRows("schedules");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  useEffect(() => {
    const q = localStorage.getItem("clinic-search");
    if (q !== null) {
      setSearch(q);
      setSearchInput(q);
      localStorage.removeItem("clinic-search");
    }
    function updateSearch(event: Event) {
      const value = String((event as CustomEvent).detail || "");
      setSearch(value);
      setSearchInput(value);
      localStorage.removeItem("clinic-search");
    }
    window.addEventListener("clinic-search", updateSearch);
    return () => window.removeEventListener("clinic-search", updateSearch);
  }, []);
  const [priority, setPriority] = useState("Normal");
  const enriched: Row[] = doctors.map((d) => {
    const slots = schedules.filter(
      (s) => s.doctor === d.name && s.status === "Available",
    );
    const daysAvailable = [
      ...new Set(slots.map((s) => weekdayOfIso(String(s.availableDate)))),
    ].filter(Boolean);
    const timesAvailable = [
      ...new Set(slots.map((s) => String(s.availableTime))),
    ];
    return {
      ...d,
      availableDays: daysAvailable.length
        ? daysAvailable.join("، ")
        : d.availableDays,
      availableTimes: timesAvailable.length
        ? timesAvailable.join("، ")
        : d.availableTimes,
    };
  });
  const matches = enriched.filter((d) =>
    `${d.name} ${d.speciality}`.toLowerCase().includes(search.toLowerCase()),
  );
  function reserve(d: Row) {
    localStorage.setItem("clinic-selected-doctor", JSON.stringify(d));
    localStorage.setItem("clinic-booking-priority", priority);
    onNavigate("createAppointment");
  }
  return (
    <>
      <Title icon="calendar-plus">رزرو نوبت</Title>
      <div className="card mb-4">
        <div className="card-body">
          <div className="row g-3 align-items-end">
            <div className="col-md-5">
              <label className="form-label">اولویت نوبت</label>
              <select
                className="form-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="Normal">عادی</option>
                <option value="Emergency">اورژانسی</option>
              </select>
            </div>
            <div className="col-md-5">
              <label className="form-label">جستجو بر اساس تخصص</label>
              <input
                className="form-control"
                placeholder="مثلاً: قلب، عمومی، ارتوپدی..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <div className="col-md-2">
              <button
                className="btn btn-primary w-100"
                type="button"
                onClick={() => setSearch(searchInput.trim())}
              >
                <i className="bi bi-search ms-1" />
                جستجو
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="row g-4">
        {matches.map((d) => (
          <div className="col-md-6 col-lg-4" key={String(d.id)}>
            <div className="card h-100">
              <div className="card-body p-4">
                <div className="d-flex align-items-center mb-3">
                  <div className="doctor-avatar">
                    {d.photo ? (
                      <img src={String(d.photo)} alt={"عکس " + String(d.name)} />
                    ) : (
                      "👨‍⚕️"
                    )}
                  </div>
                  <div className="me-3">
                    <h6 className="mb-0 fw-bold">{String(d.name)}</h6>
                    <small className="text-muted">{String(d.speciality)}</small>
                  </div>
                </div>
                <div className="mb-2">
                  <i className="bi bi-calendar-week text-primary ms-1" />
                  <small>{String(d.availableDays || "—")}</small>
                </div>
                <div className="mb-3">
                  <i className="bi bi-clock text-success ms-1" />
                  <small>{fa(d.availableTimes || "—")}</small>
                </div>
                <div className="mb-2">
                  {Number(d.rating || 0) ? (
                    <>
                      {stars(Number(d.rating))}
                      <small className="text-muted me-2">
                        ({Number(d.rating).toFixed(1)} از {d.ratingCount} نظر)
                      </small>
                    </>
                  ) : (
                    <small className="text-muted">هنوز امتیازی ندارد</small>
                  )}
                </div>
                <div className="text-muted mb-3 small">
                  تعرفه ویزیت: {toman(d.fee)}
                </div>
                <button
                  className="btn btn-success w-100"
                  onClick={() => reserve(d)}
                >
                  <i className="bi bi-calendar-check ms-1" />
                  رزرو نوبت
                </button>
              </div>
            </div>
          </div>
        ))}
        {matches.length === 0 && (
          <div className="col-12 text-center text-muted">
            پزشکی با این تخصص پیدا نشد.
          </div>
        )}
      </div>
    </>
  );
}
