"use client";

import { FormEvent, useState } from "react";
import { cacheRows } from "../lib/client-data";
import { type Row } from "../lib/seed";
import { Alert, Modal } from "./common";

type HistoryKind = "records" | "prescriptions";

export function ClinicalHistory({
  kind,
  rows,
}: {
  kind: HistoryKind;
  rows: Row[];
}) {
  const [editing, setEditing] = useState<Row | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isRecord = kind === "records";

  async function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing || busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const fields = isRecord
        ? {
            diagnosis: String(form.get("diagnosis") || ""),
            treatments: String(form.get("treatments") || ""),
            notes: String(form.get("notes") || ""),
          }
        : {
            medicines: String(form.get("medicines") || ""),
            dosage: String(form.get("dosage") || ""),
          };
      const response = await fetch("/api/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "updateClinical",
          key: kind,
          id: editing.id,
          ...fields,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "ویرایش ذخیره نشد.");
      cacheRows(kind, data.rows);
      setEditing(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ذخیره تغییرات انجام نشد.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card mt-4">
      <div className="card-header bg-white">
        <strong>{isRecord ? "تاریخچه پرونده‌های ثبت‌شده" : "تاریخچه نسخه‌ها و داروهای ثبت‌شده"}</strong>
      </div>
      <div className="card-body p-0 table-responsive">
        <table className="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>بیمار</th>
              <th>تاریخ</th>
              {isRecord ? <><th>تشخیص</th><th>درمان</th><th>یادداشت</th></> : <><th>داروها</th><th>دوز مصرف</th></>}
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={String(row.id)}>
                <td>{String(row.patient || "—")}</td>
                <td>{String(row.date || "—")}</td>
                {isRecord ? (
                  <>
                    <td>{String(row.diagnosis || "—")}</td>
                    <td>{String(row.treatments || "—")}</td>
                    <td>{String(row.notes || "—")}</td>
                  </>
                ) : (
                  <>
                    <td>{String(row.medicines || "—")}</td>
                    <td>{String(row.dosage || "—")}</td>
                  </>
                )}
                <td>
                  <button type="button" className="btn btn-outline-primary btn-sm"
                    onClick={() => { setEditing(row); setError(""); }}>
                    <i className="bi bi-pencil ms-1" /> ویرایش
                  </button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={isRecord ? 6 : 5} className="text-center text-muted py-4">
                هنوز سابقه‌ای برای بیماران شما ثبت نشده است.
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
      {editing && (
        <Modal
          title={isRecord ? "ویرایش پرونده پزشکی" : "ویرایش نسخه و داروها"}
          onClose={() => setEditing(null)}
        >
          <form onSubmit={update}>
            <p className="text-muted small mb-3">
              بیمار: {String(editing.patient || "—")} · تاریخ ثبت: {String(editing.date || "—")}
            </p>
            {error && <Alert kind="danger">{error}</Alert>}
            {isRecord ? (
              <>
                <label className="form-label">تشخیص</label>
                <textarea className="form-control mb-3" name="diagnosis" rows={3}
                  required defaultValue={String(editing.diagnosis || "")} />
                <label className="form-label">درمان</label>
                <textarea className="form-control mb-3" name="treatments" rows={3}
                  defaultValue={String(editing.treatments || "")} />
                <label className="form-label">یادداشت</label>
                <textarea className="form-control mb-3" name="notes" rows={2}
                  defaultValue={String(editing.notes || "")} />
              </>
            ) : (
              <>
                <label className="form-label">داروها</label>
                <textarea className="form-control mb-3" name="medicines" rows={3}
                  required defaultValue={String(editing.medicines || "")} />
                <label className="form-label">دوز مصرف و روش استفاده</label>
                <textarea className="form-control mb-3" name="dosage" rows={3}
                  defaultValue={String(editing.dosage || "")} />
              </>
            )}
            <button className="btn btn-primary w-100" disabled={busy}>
              {busy ? "در حال ذخیره…" : "ذخیره تغییرات"}
            </button>
          </form>
        </Modal>
      )}
    </section>
  );
}
