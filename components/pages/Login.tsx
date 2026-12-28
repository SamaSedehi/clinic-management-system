"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { accounts, seed } from "../../lib/seed";
import { Alert, Field } from "../common";

// اطلاعات فرم را به API می‌فرستیم؛ سرور حساب و رمز را بررسی می‌کند.
export function Login({ register }: { register: boolean }) {
  const router = useRouter();
  const [error, setError] = useState(""),
    [success, setSuccess] = useState(false),
    [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const fd = new FormData(e.currentTarget);
    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          register
            ? {
                action: "register",
                name: fd.get("fullName"),
                email: fd.get("email"),
                phone: fd.get("phone"),
                password: fd.get("password"),
                address: fd.get("address"),
                nationalCode: fd.get("nationalCode"),
                bloodType: fd.get("bloodType"),
                allergy: fd.get("allergy"),
              }
            : {
                action: "login",
                identifier: fd.get("email"),
                password: fd.get("password"),
              },
        ),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "ورود انجام نشد.");
        return;
      }
      if (register) {
        setSuccess(true);
        setTimeout(() => router.push("/login"), 700);
      } else {
        for (const key of Object.keys(seed))
          localStorage.removeItem("clinic-" + key);
        localStorage.setItem("clinic-session", JSON.stringify(data.user));
        router.push("/" + data.user.role);
      }
    } catch {
      setError("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className={`auth-screen ${register ? "register-screen" : ""}`}>
      <div className="auth-wrap">
        <div className="auth-heading">
          <div>♡</div>
          <h2>{register ? "ساخت حساب بیمار" : "نوبت‌دهی آنلاین"}</h2>
          <p>
            {register
              ? "یک قدم تا مراقبت بهتر از سلامتی"
              : "به خانهٔ سلامتی خود خوش آمدید"}
          </p>
        </div>
        <div className="card">
          <div className="card-body p-4">
            {error && <Alert kind="danger">{error}</Alert>}
            {success && <Alert>حساب ساخته شد؛ اکنون وارد شوید.</Alert>}
            <form onSubmit={submit}>
              {register && (
                <>
                  <Field label="نام و نام خانوادگی" name="fullName" />
                  <Field
                    label="شماره موبایل"
                    name="phone"
                    placeholder="۰۹۱۲۱۲۳۴۵۶۷"
                  />
                  <Field label="کد ملی" name="nationalCode" required={false} />
                  <Field label="آدرس" name="address" required={false} />
                  <div className="row">
                    <div className="col-sm-6">
                      <label className="form-label">گروه خونی</label>
                      <select className="form-select mb-3" name="bloodType">
                        <option value="">انتخاب کنید</option>
                        {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(
                          (x) => (
                            <option key={x}>{x}</option>
                          ),
                        )}
                      </select>
                    </div>
                    <div className="col-sm-6">
                      <Field label="آلرژی" name="allergy" required={false} />
                    </div>
                  </div>
                </>
              )}
              <label className="form-label">
                {register ? "ایمیل" : "ایمیل یا شماره موبایل"}
              </label>
              <input
                type={register ? "email" : "text"}
                name="email"
                className="form-control mb-3"
                dir="ltr"
                autoComplete="username"
                required
                placeholder={register ? "example@email.com" : "ایمیل یا ۰۹۱۲…"}
              />
              <label className="form-label">رمز عبور</label>
              <input
                name="password"
                type="password"
                minLength={register ? 6 : undefined}
                autoComplete={register ? "new-password" : "current-password"}
                className="form-control mb-4"
                required
              />
              <button disabled={busy} className="btn btn-success w-100 py-3">
                {busy ? "در حال بررسی…" : register ? "ثبت‌نام" : "ورود به حساب"}
              </button>
            </form>
            {!register && (
              <details className="demo-hint">
                <summary>حساب‌های آزمایشی — رمز: 123456</summary>
                {accounts.map((a) => (
                  <div key={a.email}>
                    <strong>{a.name}</strong>
                    <br />
                    <span dir="ltr">
                      {a.email} · {a.phone}
                    </span>
                  </div>
                ))}
              </details>
            )}
            <hr />
            <div className="text-center">
              <Link href={register ? "/login" : "/register"}>
                {register
                  ? "حساب دارید؟ وارد شوید"
                  : "کاربر جدید هستید؟ ثبت‌نام کنید"}
              </Link>
            </div>
          </div>
        </div>
        <Link className="auth-home" href="/">
          بازگشت به صفحهٔ اول
        </Link>
      </div>
    </main>
  );
}
