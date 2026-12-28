"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { latinDigits } from "../lib/calendar";
export default function Home() {
  const [settings, setSettings] = useState({
    clinicName: "نوبت‌دهی آنلاین",
    clinicPhone: "",
    clinicAddr: "",
  });
  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (data.settings) setSettings(data.settings);
      })
      .catch(() => {});
  }, []);
  return (
    <main className="welcome-screen">
      <div className="welcome-content">
        <div className="welcome-icon">♡</div>
        <h1>{settings.clinicName}</h1>
        <h2>زندگی سالم با یک انتخاب درست</h2>
        <p>رزرو نوبت از بهترین پزشکان متخصص تنها با چند کلیک</p>
        <Link
          href="/login"
          className="btn btn-success btn-lg px-5 welcome-button"
        >
          ورود به سیستم
        </Link>
        <section className="clinic-contact" aria-label="اطلاعات کلینیک">
          <h3>
            <i className="bi bi-hospital" /> اطلاعات کلینیک
          </h3>
          <dl>
            <div>
              <dt>نام کلینیک:</dt>
              <dd>{settings.clinicName}</dd>
            </div>
            <div>
              <dt>
                <i className="bi bi-telephone" /> تلفن:
              </dt>
              <dd>
                {settings.clinicPhone ? (
                  <a
                    href={
                      "tel:" +
                      latinDigits(settings.clinicPhone).replace(/\s/g, "")
                    }
                    dir="ltr"
                  >
                    {settings.clinicPhone}
                  </a>
                ) : (
                  "ثبت نشده"
                )}
              </dd>
            </div>
            <div>
              <dt>
                <i className="bi bi-geo-alt" /> آدرس:
              </dt>
              <dd>{settings.clinicAddr || "ثبت نشده"}</dd>
            </div>
          </dl>
        </section>
      </div>
    </main>
  );
}
