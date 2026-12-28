"use client";
// فرم، جدول و پنجره‌هایی که در چند صفحه استفاده می‌شوند.
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { latinDigits } from "../lib/calendar";
import { appointmentDateLabel, fa, statusFa } from "../lib/display";
import { type Row } from "../lib/seed";

export function stars(rating: number) {
  return (
    <span className="stars">
      {Array.from({ length: 5 }, (_, i) => (
        <span
          className={i < Math.round(rating) ? "star" : "star-empty"}
          key={i}
        >
          ★
        </span>
      ))}
    </span>
  );
}

export function Title({
  icon,
  children,
}: {
  icon: string;
  children: React.ReactNode;
}) {
  return (
    <h4 className="page-title">
      <i className={`bi bi-${icon} ms-2`} />
      {children}
    </h4>
  );
}

export function Alert({
  children,
  kind = "success",
}: {
  children: React.ReactNode;
  kind?: string;
}) {
  return <div className={`alert alert-${kind} rounded-3`}>{children}</div>;
}

export function Field({
  label,
  name,
  type = "text",
  defaultValue,
  placeholder,
  required = true,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div className="mb-3">
      <label className="form-label">{label}</label>
      <input
        className="form-control"
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
      />
    </div>
  );
}

export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", key);
    };
  }, []);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="modal-backdrop-custom" onClick={onClose}>
      <div
        className="modal-card card"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="card-header bg-white d-flex justify-content-between">
          <strong>{title}</strong>
          <button
            className="btn-close me-auto"
            aria-label="بستن پنجره"
            onClick={onClose}
          />
        </div>
        <div className="card-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function DataTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: React.ReactNode[][];
}) {
  return (
    <div className="card">
      <div className="card-body p-0 table-responsive">
        <table className="table table-hover mb-0">
          <thead>
            <tr>
              {columns.map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j}>
                    {typeof c === "string" &&
                    /^[۰-۹0-9]{4}[-/][۰-۹0-9]{1,2}[-/][۰-۹0-9]{1,2}$/.test(c)
                      ? appointmentDateLabel(c)
                      : typeof c === "string" &&
                          /^[۰-۹0-9]{2}:[۰-۹0-9]{2}$/.test(c)
                        ? fa(c)
                        : c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="text-center text-muted py-4">هیچ موردی یافت نشد.</div>
        )}
      </div>
    </div>
  );
}

export function Status({ value, label }: { value: unknown; label?: string }) {
  const v = String(value);
  const cls =
    ["Pending", "Approved"].includes(v)
      ? "warning"
      : ["Cancelled", "RefundPending"].includes(v)
        ? "danger"
        : v === "Paid"
          ? "success"
          : v === "Completed"
            ? "primary"
            : "secondary";
  return (
    <span className={`badge bg-${cls} ${cls === "warning" ? "text-dark" : ""}`}>
      {label || statusFa(v)}
    </span>
  );
}

export function CardField({
  label,
  name,
  min,
  max,
  pattern,
}: {
  label: string;
  name: string;
  min: number;
  max: number;
  pattern?: string;
}) {
  return (
    <div className="mb-3">
      <label className="form-label">{label}</label>
      <input
        className="form-control"
        name={name}
        inputMode="numeric"
        dir="ltr"
        required
        minLength={min}
        maxLength={max}
        pattern={pattern || `[0-9]{${min},${max}}`}
        onChange={(e) => {
          e.target.value = latinDigits(e.target.value)
            .replace(/[^0-9]/g, "")
            .slice(0, max);
        }}
      />
    </div>
  );
}

export function DoctorPatientSelect({
  patients,
  loading,
  error = "",
}: {
  patients: Row[];
  loading: boolean;
  error?: string;
}) {
  return (
    <>
      {error && <Alert kind="danger">{error}</Alert>}
      <label className="form-label">انتخاب بیمار</label>
      <select
        className="form-select mb-3"
        name="patient"
        required
        disabled={loading || Boolean(error) || patients.length === 0}
      >
        <option value="">
          {loading ? "در حال دریافت بیماران…" : "-- بیمار را انتخاب کنید --"}
        </option>
        {patients.map((p) => (
          <option key={String(p.id)} value={String(p.id)}>
            {String(p.name)}
          </option>
        ))}
      </select>
      {!loading && !error && patients.length === 0 && (
        <Alert kind="info">هنوز بیماری از شما نوبت نگرفته است.</Alert>
      )}
    </>
  );
}
