"use client";
import { FormEvent, useState } from "react";
import { useRows } from "../../hooks/useRows";
import { fa } from "../../lib/display";
import { type Row } from "../../lib/seed";
import { Alert, DataTable, Field, Modal, Title } from "../common";
import { ExportActions } from "../ExportActions";

// مدیر در این صفحه فقط حساب بیمار می‌سازد یا ویرایش می‌کند.
export function Users() {
  const [rows, save] = useRows("users");
  const [edit, setEdit] = useState<Row | null>(null),
    [show, setShow] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function remove(id: unknown) {
    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", id }),
      });
      const data = await response.json();
      if (response.ok) save(data.users);
      else setError(data.error);
    } catch (error) {
      setError(error instanceof Error ? error.message : "حذف بیمار انجام نشد.");
    }
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const form = Object.fromEntries(new FormData(e.currentTarget));
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          action: edit ? "admin-update" : "create",
          id: edit?.id,
          role: "patient",
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error);
        return;
      }
      save(data.users);
      setEdit(null);
      setShow(false);
    } catch {
      setError("ثبت بیمار انجام نشد.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="section-heading">
        <Title icon="people">مدیریت بیماران</Title>
        <button
          className="btn btn-success"
          onClick={() => {
            setError("");
            setShow(true);
          }}
        >
          + افزودن بیمار
        </button>
      </div>
      {error && !show && !edit && <Alert kind="danger">{error}</Alert>}
      <ExportActions
        title="فهرست بیماران"
        columns={["نام", "ایمیل", "شماره موبایل"]}
        rows={rows
          .filter((row) => row.role === "بیمار")
          .map((row) => [
            String(row.name || ""),
            String(row.email || ""),
            String(row.phone || ""),
          ])}
      />
      <DataTable
        columns={["#", "نام", "ایمیل", "موبایل", "عملیات"]}
        rows={rows
          .filter((r) => r.role === "بیمار")
          .map((r, i) => [
            i + 1,
            r.name,
            r.email,
            fa(r.phone),
            <div className="d-flex gap-2">
              <button
                className="btn btn-sm btn-outline-success"
                onClick={() => {
                  setError("");
                  setEdit(r);
                }}
              >
                ویرایش
              </button>
              <button
                className="btn btn-sm btn-outline-danger"
                onClick={() => remove(r.id)}
              >
                حذف
              </button>
            </div>,
          ])}
      />
      {(show || edit) && (
        <Modal
          title={edit ? "ویرایش بیمار" : "افزودن بیمار"}
          onClose={() => {
            setEdit(null);
            setShow(false);
          }}
        >
          {error && <Alert kind="danger">{error}</Alert>}
          <form onSubmit={submit}>
            <Field
              name="name"
              label="نام و نام خانوادگی"
              defaultValue={String(edit?.name || "")}
            />
            <Field
              name="email"
              label="ایمیل"
              type="email"
              defaultValue={String(edit?.email || "")}
            />
            <Field
              name="phone"
              label="شماره موبایل"
              defaultValue={String(edit?.phone || "")}
            />
            <Field
              name="password"
              label={
                edit ? "رمز عبور جدید (اختیاری)" : "رمز عبور (حداقل ۶ کاراکتر)"
              }
              type="password"
              required={!edit}
            />
            <button disabled={busy} className="btn btn-success w-100">
              ذخیره بیمار
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
