"use client";
import { useState } from "react";
import { useDoctorPatients } from "../../hooks/useDoctorPatients";
import { useRows } from "../../hooks/useRows";
import { isoToJalali, todayIso } from "../../lib/calendar";
import { getSessionName } from "../../lib/client-data";
import { saveClinicalRow } from "../../lib/clinical-data";
import { compareDates, compareIds } from "../../lib/date-order";
import { type Role } from "../../lib/seed";
import { Alert, DataTable, DoctorPatientSelect, Title } from "../common";
import { ClinicalHistory } from "../ClinicalHistory";
import { ExportActions } from "../ExportActions";
import { appointmentDateLabel } from "../../lib/display";

// فقط بیمار نوبت‌گرفته از این پزشک در فهرست انتخاب قرار می‌گیرد.
export function MedicalRecords({ role }: { role: Role }) {
  const [rows] = useRows("records");
  const [notice, setNotice] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const {
    patients,
    loading,
    error: patientsError,
  } = useDoctorPatients(role === "doctor");
  if (role === "doctor")
    return (
      <>
        <Title icon="clipboard2-plus">ثبت پرونده پزشکی</Title>
        {notice && <Alert>{notice}</Alert>}
        {error && <Alert kind="danger">{error}</Alert>}
        <div className="row justify-content-center">
          <div className="col-md-7">
            <div className="card">
              <div className="card-body p-4">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (busy) return;
                    const form = e.currentTarget,
                      fd = new FormData(form),
                      patient = patients.find(
                        (p) => String(p.id) === String(fd.get("patient")),
                      );
                    setNotice("");
                    setError("");
                    if (!patient) {
                      setError(
                        "بیماری را انتخاب کنید که از شما نوبت گرفته است.",
                      );
                      return;
                    }
                    setBusy(true);
                    try {
                      await saveClinicalRow("records", {
                        id: Date.now(),
                        patientId: String(patient.id),
                        patient: String(patient.name),
                        doctor: getSessionName(),
                        date: isoToJalali(todayIso()),
                        diagnosis: String(fd.get("diagnosis")),
                        treatments: String(fd.get("treatments") || ""),
                        notes: String(fd.get("notes") || ""),
                      });
                      form.reset();
                      setNotice("پروندهٔ پزشکی با موفقیت ثبت شد.");
                    } catch (error) {
                      setError(
                        error instanceof Error
                          ? error.message
                          : "ثبت پرونده انجام نشد.",
                      );
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <DoctorPatientSelect
                    patients={patients}
                    loading={loading}
                    error={patientsError}
                  />
                  <label className="form-label">تشخیص</label>
                  <textarea
                    className="form-control mb-3"
                    name="diagnosis"
                    rows={3}
                    required
                    placeholder="تشخیص پزشک..."
                  />
                  <label className="form-label">درمان</label>
                  <textarea
                    className="form-control mb-3"
                    name="treatments"
                    rows={3}
                    placeholder="روش درمان..."
                  />
                  <label className="form-label">یادداشت</label>
                  <textarea
                    className="form-control mb-3"
                    name="notes"
                    rows={2}
                    placeholder="یادداشت اضافی..."
                  />
                  <button
                    disabled={
                      busy ||
                      loading ||
                      Boolean(patientsError) ||
                      patients.length === 0
                    }
                    className="btn btn-info text-white w-100"
                  >
                    ذخیره پرونده پزشکی
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
        <ExportActions
          title="گزارش پرونده‌های پزشکی پزشک"
          columns={["بیمار", "تاریخ", "تشخیص", "درمان", "یادداشت"]}
          rows={rows
            .filter((row) => row.doctor === getSessionName())
            .map((row) => [
              String(row.patient || ""),
              appointmentDateLabel(row.date),
              String(row.diagnosis || ""),
              String(row.treatments || ""),
              String(row.notes || ""),
            ])}
        />
        <ClinicalHistory kind="records" rows={rows} />
      </>
    );
  const visible = (
    role === "patient"
      ? rows.filter((r) => r.patient === getSessionName())
      : [...rows]
  ).sort(
    (a, b) =>
      compareDates(a.date, b.date, "", "", true) ||
      compareIds(a.id, b.id, true),
  );
  return (
    <>
      <Title icon="clipboard2-pulse">پرونده پزشکی</Title>
      <ExportActions
        title="گزارش پرونده‌های پزشکی"
        columns={["تاریخ", "نام پزشک", "تشخیص", "درمان", "یادداشت"]}
        rows={visible.map((row) => [
          appointmentDateLabel(row.date),
          String(row.doctor || ""),
          String(row.diagnosis || ""),
          String(row.treatments || ""),
          String(row.notes || ""),
        ])}
      />
      <DataTable
        columns={["تاریخ", "نام دکتر", "تشخیص", "درمان", "یادداشت"]}
        rows={visible.map((r) => [
          r.date,
          r.doctor,
          r.diagnosis,
          r.treatments,
          r.notes,
        ])}
      />
    </>
  );
}
