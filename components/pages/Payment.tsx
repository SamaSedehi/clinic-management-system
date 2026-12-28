"use client";
import { FormEvent, useEffect, useState } from "react";
import { cacheRows, read } from "../../lib/client-data";
import { appointmentDateLabel, fa, toman } from "../../lib/display";
import { type Row } from "../../lib/seed";
import { Alert, CardField, Title } from "../common";

// پرداخت آزمایشی است؛ شماره کارت و CVV به سرور فرستاده نمی‌شوند.
export function Payment({ onNavigate }: { onNavigate: (s: string) => void }) {
  const [draft, setDraft] = useState<Row | null>(null);
  const [method, setMethod] = useState("Card");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    try {
      setDraft(
        JSON.parse(localStorage.getItem("clinic-draft-appointment") || "null"),
      );
    } catch {}
  }, []);
  const doctor = read("doctors").find((d) => d.name === draft?.doctor);
  const amount = Number(doctor?.fee || 0);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!draft || done || busy) return;
    setError("");
    if (method === "Card") {
      const fd = new FormData(e.currentTarget);
      if (
        !/^\d{16}$/.test(String(fd.get("card"))) ||
        !/^\d{3,4}$/.test(String(fd.get("cvv"))) ||
        !/^(0[1-9]|1[0-2])$/.test(String(fd.get("month"))) ||
        !/^\d{2}$/.test(String(fd.get("year")))
      ) {
        setError(
          "شماره کارت ۱۶ رقم، CVV2 سه یا چهار رقم و ماه و سال دو رقمی معتبر وارد کنید.",
        );
        return;
      }
    }
    setBusy(true);
    try {
      const response = await fetch("/api/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "pay",
          appointmentId: draft.id,
          method,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error);
        return;
      }
      cacheRows("payments", [data.payment, ...read("payments")]);
    } catch {
      setError("پرداخت ثبت نشد؛ دوباره تلاش کنید.");
      return;
    } finally {
      setBusy(false);
    }
    setDone(true);
    setTimeout(
      () => onNavigate(method === "Card" ? "myAppointment" : "paymentHistory"),
      900,
    );
  }
  return (
    <>
      <Title icon="credit-card">پرداخت نوبت</Title>
      {error && <Alert kind="danger">{error}</Alert>}
      {done && <Alert>پرداخت با موفقیت ثبت شد.</Alert>}
      <div className="row justify-content-center">
        <div className="col-md-8">
          <div className="card mb-4">
            <div className="card-header bg-white">
              <h5>
                <i className="bi bi-info-circle ms-2 text-primary" />
                جزئیات نوبت
              </h5>
            </div>
            <div className="card-body">
              <div className="row g-3">
                {[
                  ["شماره نوبت", draft?.id ?? "—"],
                  ["پزشک", draft?.doctor ?? "—"],
                  ["تخصص", doctor?.speciality ?? "—"],
                  [
                    "تاریخ و ساعت",
                    `${draft?.date ? appointmentDateLabel(draft.date) : "—"} — ${fa(draft?.time || "—")}`,
                  ],
                  [
                    "اولویت",
                    draft?.priority === "Emergency" ? "اورژانسی" : "عادی",
                  ],
                ].map(([k, v]) => (
                  <div className="col-md-6" key={String(k)}>
                    <small className="text-muted d-block">{k}</small>
                    <strong>{fa(v)}</strong>
                  </div>
                ))}
              </div>
              <hr />
              <div className="d-flex justify-content-between">
                <span>مبلغ ویزیت</span>
                <strong className="text-primary fs-5">{toman(amount)}</strong>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-header bg-white">
              <h5>
                <i className="bi bi-wallet2 ms-2" />
                انتخاب روش پرداخت
              </h5>
            </div>
            <div className="card-body p-4">
              <form onSubmit={submit}>
                <label className="form-label">روش پرداخت</label>
                <div className="row g-2 mb-3">
                  <div className="col-6">
                    <button
                      type="button"
                      className={`btn w-100 py-3 ${method === "Card" ? "btn-primary" : "btn-outline-primary"}`}
                      onClick={() => setMethod("Card")}
                    >
                      💳 پرداخت آنلاین با کارت
                    </button>
                  </div>
                  <div className="col-6">
                    <button
                      type="button"
                      className={`btn w-100 py-3 ${method === "Cash" ? "btn-success" : "btn-outline-success"}`}
                      onClick={() => setMethod("Cash")}
                    >
                      💵 پرداخت نقدی
                    </button>
                  </div>
                </div>
                {method === "Card" && (
                  <>
                    <CardField
                      label="شماره کارت (۱۶ رقم)"
                      name="card"
                      min={16}
                      max={16}
                    />
                    <div className="row">
                      <div className="col-6">
                        <div className="row">
                          <div className="col-6">
                            <CardField
                              label="ماه انقضا"
                              name="month"
                              min={2}
                              max={2}
                              pattern="(0[1-9]|1[0-2])"
                            />
                          </div>
                          <div className="col-6">
                            <CardField
                              label="سال انقضا"
                              name="year"
                              min={2}
                              max={2}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="col-6">
                        <CardField label="CVV2" name="cvv" min={3} max={4} />
                      </div>
                    </div>
                  </>
                )}
                <button
                  disabled={busy || done || !draft}
                  className="btn btn-primary w-100 py-3"
                >
                  <i className="bi bi-lock-fill ms-2" />
                  پرداخت {toman(amount)}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
