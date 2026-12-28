"use client";
import { FormEvent, useEffect, useState } from "react";
import { useRows } from "../../hooks/useRows";
import { latinDigits } from "../../lib/calendar";
import { cacheRows, read } from "../../lib/client-data";
import { daysFromText, replaceFutureSlots } from "../../lib/client-schedules";
import { type Row } from "../../lib/seed";
import { Field, Modal, Title, stars } from "../common";

// جست‌وجو و ویرایش پزشکان در پنل مدیر.
export function Doctors({ onNavigate }: { onNavigate: (s: string) => void }) {
  const [rows, save] = useRows("doctors");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const q = localStorage.getItem("clinic-search");
    if (q !== null) {
      setSearch(q);
      localStorage.removeItem("clinic-search");
    }
    function updateSearch(event: Event) {
      setSearch(String((event as CustomEvent).detail || ""));
      localStorage.removeItem("clinic-search");
    }
    window.addEventListener("clinic-search", updateSearch);
    return () => window.removeEventListener("clinic-search", updateSearch);
  }, []);
  const [edit, setEdit] = useState<Row | null>(null);
  const filtered = rows.filter((d) =>
    `${d.name} ${d.speciality}`.toLowerCase().includes(search.toLowerCase()),
  );
  async function update(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget),
      oldName = String(edit?.name || ""),
      nextName = String(fd.get("name")),
      availDays = String(fd.get("availableDays")),
      availTimes = String(fd.get("availableTimes"));
    if (
      !daysFromText(availDays).length ||
      !availTimes
        .split(/[،,]/)
        .every((t) => /^([01]?\d|2[0-3]):[0-5]\d$/.test(latinDigits(t.trim())))
    ) {
      window.alert(
        "روزهای حضور و ساعت‌ها را معتبر وارد کنید؛ مانند ۰۹:۰۰، ۱۱:۰۰.",
      );
      return;
    }
    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "admin-update",
          email: edit?.email,
          name: nextName,
          phone: edit?.phone,
          speciality: fd.get("speciality"),
          doctorAbout: fd.get("doctorAbout"),
          floor: fd.get("floor"),
          unit: fd.get("unit"),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        window.alert(result.error);
        return;
      }
      await save(
        rows.map((d) =>
          d.id === edit?.id
            ? {
                ...d,
                name: nextName,
                speciality: String(fd.get("speciality")),
                doctorAbout: String(fd.get("doctorAbout") || ""),
                floor: String(fd.get("floor") || ""),
                unit: String(fd.get("unit") || ""),
                availableDays: availDays,
                availableTimes: availTimes,
                fee: Number(fd.get("fee")),
              }
            : d,
        ),
      );
      await replaceFutureSlots(nextName, availDays, availTimes);
      if (oldName !== nextName) {
        const ap = read("appointments").map((a) =>
          a.doctor === oldName ? { ...a, doctor: nextName } : a,
        );
        cacheRows("appointments", ap);
      }
      setEdit(null);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "ذخیره انجام نشد.");
    }
  }
  return (
    <>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
        <Title icon="person-badge">مدیریت پزشکان</Title>
        <button
          className="btn btn-success"
          onClick={() => onNavigate("addDoctor")}
        >
          <i className="bi bi-plus-circle ms-2" />
          افزودن پزشک جدید
        </button>
      </div>
      <div className="card mb-4">
        <div className="card-body">
          <input
            className="form-control"
            placeholder="جست‌وجو بر اساس نام یا تخصص"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>
      <div className="card">
        <div className="card-body p-0 table-responsive">
          <table className="table table-hover mb-0">
            <thead>
              <tr>
                <th>#</th>
                <th>عکس</th>
                <th>نام</th>
                <th>تخصص</th>
                <th>روزهای کاری</th>
                <th>امتیاز</th>
                <th>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d, i) => (
                <tr key={String(d.id)}>
                  <td>{i + 1}</td>
                  <td>
                    <div className="doctor-avatar doctor-avatar-small">
                      {d.photo ? (
                        <img
                          src={String(d.photo)}
                          alt={"عکس " + String(d.name)}
                          className="doctor-avatar-image"
                        />
                      ) : (
                        "👨‍⚕️"
                      )}
                    </div>
                  </td>
                  <td>{String(d.name)}</td>
                  <td>
                    <span className="badge bg-info text-dark">
                      {String(d.speciality)}
                    </span>
                  </td>
                  <td>
                    <small>{String(d.availableDays || "—")}</small>
                  </td>
                  <td>
                    {Number(d.rating || 0) ? (
                      <>
                        {stars(Number(d.rating))}
                        <small className="text-muted me-2">
                          ({d.rating} — {d.ratingCount})
                        </small>
                      </>
                    ) : (
                      <small className="text-muted">بدون امتیاز</small>
                    )}
                  </td>
                  <td>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => setEdit(d)}
                    >
                      <i className="bi bi-pencil ms-1" />
                      ویرایش
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {edit && (
        <Modal title="ویرایش اطلاعات پزشک" onClose={() => setEdit(null)}>
          <form onSubmit={update}>
            <Field
              label="نام کامل"
              name="name"
              defaultValue={String(edit.name)}
            />
            <Field
              label="تخصص"
              name="speciality"
              defaultValue={String(edit.speciality)}
            />
            <div className="mb-3">
              <label className="form-label" htmlFor="admin-doctor-about">درباره پزشک</label>
              <textarea id="admin-doctor-about" className="form-control" name="doctorAbout"
                rows={3} defaultValue={String(edit.doctorAbout || "")}
                placeholder="توضیح درباره پزشک و زمینه فعالیت..." />
            </div>
            <div className="row">
              <div className="col-md-6">
                <Field label="طبقه" name="floor" defaultValue={String(edit.floor || "")} required={false} />
              </div>
              <div className="col-md-6">
                <Field label="واحد" name="unit" defaultValue={String(edit.unit || "")} required={false} />
              </div>
            </div>
            <Field
              label="روزهای کاری"
              name="availableDays"
              defaultValue={String(edit.availableDays || "")}
              placeholder="مثلاً: شنبه تا چهارشنبه"
            />
            <Field
              label="ساعت کاری"
              name="availableTimes"
              defaultValue={String(edit.availableTimes || "")}
              placeholder="۰۹:۰۰، ۱۱:۰۰، ۱۴:۰۰"
            />
            <Field
              label="مبلغ ویزیت (تومان)"
              name="fee"
              type="number"
              defaultValue={String(edit.fee || 0)}
            />
            <button className="btn btn-primary w-100">ذخیره تغییرات</button>
          </form>
        </Modal>
      )}
    </>
  );
}
