"use client";
import { FormEvent, useState } from "react";
import { latinDigits } from "../../lib/calendar";
import { cacheRows } from "../../lib/client-data";
import { slotsFromAvailability } from "../../lib/client-schedules";
import { requestJson } from "../../lib/http";
import { days } from "../../lib/navigation";
import { type Row } from "../../lib/seed";
import { Alert, Field, Title } from "../common";

// ابتدا حساب پزشک و سپس برنامهٔ حضور او ثبت می‌شود.
export function AddDoctor({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [photo, setPhoto] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget),
      form = Object.fromEntries(fd),
      dayText = fd.getAll("days").map(String).join("، "),
      hours = String(fd.get("availableTimes") || "");
    if (
      !dayText ||
      !hours
        .split(/[،,]/)
        .every((t) => /^([01]?\d|2[0-3]):[0-5]\d$/.test(latinDigits(t.trim())))
    ) {
      setError("روزهای حضور و ساعت‌های معتبر مانند ۰۹:۰۰، ۱۱:۰۰ وارد کنید.");
      return;
    }
    setBusy(true);
    try {
      const photoFile = fd.get("photo");
      if (photoFile instanceof File && photoFile.size > 0) {
        if (
          !["image/jpeg", "image/png", "image/webp"].includes(photoFile.type) ||
          photoFile.size > 2 * 1024 * 1024
        ) {
          setError("عکس PNG، JPG یا WebP با حجم حداکثر ۲ مگابایت انتخاب کنید.");
          return;
        }
      }
      let uploadedPhoto = "";
      if (photoFile instanceof File && photoFile.size > 0) {
        uploadedPhoto = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("خواندن فایل عکس انجام نشد."));
          reader.readAsDataURL(photoFile);
        });
      }
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          role: "doctor",
          ...form,
          photo: uploadedPhoto || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error);
        return;
      }
      const ds = await fetch("/api/data?key=doctors").then((r) => r.json());
      const doctor = ds.rows.find((d: Row) => d.email === data.user.email);
      if (doctor) {
        Object.assign(doctor, {
          availableDays: dayText,
          availableTimes: hours,
          fee: Number(fd.get("fee") || 0),
        });
        await requestJson("/api/data", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: "doctors", rows: ds.rows }),
        });
        cacheRows("doctors", ds.rows);
      }
      const slots = slotsFromAvailability(
        String(form.name),
        dayText,
        hours,
        `new-${Date.now()}`,
      );
      const result = await fetch("/api/schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doctor: String(form.name), schedules: slots }),
      }).then((r) => r.json());
      if (result.error) {
        setError(result.error);
        return;
      }
      cacheRows("schedules", result.schedules);
      cacheRows("users", data.users);
      onDone();
    } catch {
      setError("ثبت پزشک انجام نشد.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Title icon="person-plus">افزودن پزشک</Title>
      {error && <Alert kind="danger">{error}</Alert>}
      <div className="card form-card">
        <div className="card-body p-4">
          <form onSubmit={submit}>
            <Field label="نام و نام خانوادگی" name="name" />
            <Field label="ایمیل" name="email" type="email" />
            <Field label="شماره موبایل" name="phone" />
            <Field label="رمز عبور" name="password" type="password" />
            <Field label="تخصص" name="speciality" />
            <label className="form-label">درباره پزشک</label>
            <textarea className="form-control mb-3" name="doctorAbout" rows={3}
              placeholder="توضیح کوتاهی درباره پزشک، سوابق و زمینه فعالیت..." />
            <div className="row">
              <div className="col-md-6"><Field label="طبقه" name="floor" required={false} placeholder="مثلاً ۲" /></div>
              <div className="col-md-6"><Field label="واحد" name="unit" required={false} placeholder="مثلاً ۵" /></div>
            </div>
            <label className="form-label" htmlFor="doctor-photo">
              عکس پزشک (اختیاری)
            </label>
            <input
              id="doctor-photo"
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="form-control mb-2"
              disabled={busy}
              onChange={async (event) => {
                const file = event.target.files?.[0];
                setPhoto("");
                if (!file) return;
                if (
                  !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
                  file.size > 2 * 1024 * 1024
                ) {
                  setError("عکس PNG، JPG یا WebP با حجم حداکثر ۲ مگابایت انتخاب کنید.");
                  event.target.value = "";
                  return;
                }
                setError("");
                const reader = new FileReader();
                reader.onload = () => setPhoto(String(reader.result || ""));
                reader.onerror = () => setError("خواندن فایل عکس انجام نشد.");
                reader.readAsDataURL(file);
              }}
            />
            {photo && (
              <img
                src={photo}
                alt="پیش‌نمایش عکس پزشک"
                className="profile-photo-preview"
              />
            )}
            <small className="text-muted d-block mb-3">
              فرمت PNG، JPG یا WebP؛ حداکثر ۲ مگابایت
            </small>
            <label className="form-label">روزهای حضور</label>
            <div className="time-grid mb-3">
              {days.map((day) => (
                <label key={day}>
                  <input type="checkbox" name="days" value={day} /> {day}
                </label>
              ))}
            </div>
            <Field
              label="ساعت‌های حضور (با ویرگول جدا کنید)"
              name="availableTimes"
              placeholder="۰۹:۰۰، ۱۱:۰۰، ۱۴:۰۰"
            />
            <Field label="تعرفه ویزیت (تومان)" name="fee" type="number" />
            <button disabled={busy} className="btn btn-success w-100">
              ثبت پزشک
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
