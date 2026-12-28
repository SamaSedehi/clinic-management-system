"use client";
import { useEffect, useState } from "react";
import { applyTheme } from "../../lib/client-data";
import { postJson } from "../../lib/http";
import { Alert, Field, Title } from "../common";

// مدیر نام، تلفن، آدرس و رنگ اصلی سایت را در سرور ذخیره می‌کند.
export function Settings() {
  const [settings, setSettings] = useState({
    clinicName: "پروژه نوبت دهی",
    clinicPhone: "",
    clinicAddr: "",
    clinicColor: "#560326",
  });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      setSettings({
        ...settings,
        ...JSON.parse(localStorage.getItem("clinic-settings") || "{}"),
      });
    } catch {}
  }, []);
  return (
    <>
      <Title icon="gear">تنظیمات سایت</Title>
      {saved && <Alert>تنظیمات ذخیره شد.</Alert>}
      {error && <Alert kind="danger">{error}</Alert>}
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card">
            <div className="card-body p-4">
              <form
                key={settings.clinicName + settings.clinicColor}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget),
                    v = {
                      clinicName: String(fd.get("clinicName")),
                      clinicPhone: String(fd.get("clinicPhone")),
                      clinicAddr: String(fd.get("clinicAddr")),
                      clinicColor: String(fd.get("clinicColor")),
                    };
                  setSaved(false);
                  setError("");
                  try {
                    const data = await postJson("/api/settings", v);
                    localStorage.setItem(
                      "clinic-settings",
                      JSON.stringify(data.settings),
                    );
                    setSettings(data.settings);
                    applyTheme();
                    setSaved(true);
                  } catch (error) {
                    setError(
                      error instanceof Error
                        ? error.message
                        : "ذخیره انجام نشد.",
                    );
                  }
                }}
              >
                <Field
                  label="نام کلینیک"
                  name="clinicName"
                  defaultValue={settings.clinicName}
                />
                <Field
                  label="شماره تماس"
                  name="clinicPhone"
                  defaultValue={settings.clinicPhone}
                  placeholder="مثلاً: ۰۲۱-۱۲۳۴۵۶۷۸"
                  required={false}
                />
                <label className="form-label">آدرس کلینیک</label>
                <textarea
                  className="form-control mb-3"
                  name="clinicAddr"
                  rows={2}
                  defaultValue={settings.clinicAddr}
                  placeholder="آدرس کلینیک..."
                />
                <label className="form-label">رنگ اصلی سایت</label>
                <div className="d-flex gap-2 align-items-center mb-4">
                  <input
                    type="color"
                    name="clinicColor"
                    className="form-control form-control-color"
                    defaultValue={settings.clinicColor}
                  />
                  <small className="text-muted">
                    رنگ نوار ناوبری و عناصر اصلی سایت
                  </small>
                </div>
                <button className="btn btn-primary w-100">
                  <i className="bi bi-save ms-2" />
                  ذخیره تنظیمات
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
