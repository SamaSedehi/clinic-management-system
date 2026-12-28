"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { fa } from "../lib/display";
import { roles } from "../lib/navigation";
import { type Account } from "../lib/seed";
import { Alert, Field, Modal, Title } from "./common";

export function ProfileMenu({ user }: { user: Account }) {
  const router = useRouter();
  const [show, setShow] = useState(false),
    [editing, setEditing] = useState(false);
  return (
    <div className="profile-menu">
      <div className="profile-heading">
        <div className="avatar-edit">
          <button
            type="button"
            className="profile-avatar"
            aria-label="ویرایش اطلاعات حساب"
            title="برای ویرایش اطلاعات کلیک کنید"
            onClick={() => router.push("/" + user.role + "/profile")}
          >
            {user.photo ? (
              <img src={user.photo} alt={"عکس " + user.name} />
            ) : (
              <i
                className={`bi bi-${user.role === "doctor" ? "person-badge" : "person-circle"}`}
              />
            )}
          </button>
          <span className="avatar-tooltip" role="tooltip">
            برای ویرایش اطلاعات کلیک کنید
          </span>
        </div>
        <button
          type="button"
          className="profile-trigger profile-name"
          onClick={() => {
            setEditing(false);
            setShow(true);
          }}
          aria-label="نمایش اطلاعات حساب"
        >
          <span>
            <strong>{user.name}</strong>
            <small>
              {roles[user.role]}
              {user.speciality ? " · " + user.speciality : ""}
            </small>
          </span>
          <i className="bi bi-chevron-down" />
        </button>
      </div>
      {show && (
        <Modal
          title={editing ? "ویرایش اطلاعات شخصی" : "اطلاعات حساب"}
          onClose={() => {
            setShow(false);
            setEditing(false);
          }}
        >
          {editing ? (
            <ProfileEditor user={user} />
          ) : (
            <>
              <dl className="profile-details">
                {[
                  ["نام", user.name],
                  ["نقش", roles[user.role]],
                  ["ایمیل", user.email],
                  ["موبایل", fa(user.phone)],
                  ...(user.role === "doctor"
                    ? [["تخصص", user.speciality || "عمومی"]]
                    : []),
                  ["آدرس", user.address || "—"],
                  ...(user.role === "patient"
                    ? [
                        ["کد ملی", fa(user.nationalCode || "—")],
                        ["گروه خونی", user.bloodType || "—"],
                        ["آلرژی", user.allergy || "—"],
                      ]
                    : []),
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <button
                type="button"
                className="btn btn-success w-100"
                onClick={() => setEditing(true)}
              >
                ویرایش اطلاعات
              </button>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}

function PhotoUploader({ user }: { user: Account }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="profile-photo-upload mb-4">
      {user.photo && (
        <img
          src={user.photo}
          alt="عکس پروفایل"
          className="profile-photo-preview"
        />
      )}
      <label className="form-label" htmlFor="profile-photo">
        افزودن یا تغییر عکس پروفایل
      </label>
      <input
        id="profile-photo"
        type="file"
        className="form-control"
        accept="image/jpeg,image/png,image/webp"
        disabled={busy}
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          setError("");
          if (!file) return;
          if (
            !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
            file.size > 2 * 1024 * 1024
          ) {
            setError(
              "عکس PNG، JPG یا WebP با حجم حداکثر ۲ مگابایت انتخاب کنید.",
            );
            return;
          }
          setBusy(true);
          try {
            const photo = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result));
              reader.onerror = () => reject(new Error("خواندن عکس انجام نشد."));
              reader.readAsDataURL(file);
            });
            // مرورگر هم عکس را باز می‌کند تا فایل خراب ثبت نشود.
            await new Promise<void>((resolve, reject) => {
              const image = new Image();
              image.onload = () => resolve();
              image.onerror = () => reject(new Error("فایل عکس معتبر نیست."));
              image.src = photo;
            });
            const response = await fetch("/api/account", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "photo", photo }),
            });
            const data = await response.json();
            if (!response.ok)
              throw new Error(data.error || "ذخیره عکس انجام نشد.");
            localStorage.setItem("clinic-session", JSON.stringify(data.user));
            window.dispatchEvent(
              new CustomEvent("clinic-profile", { detail: data.user }),
            );
          } catch (error) {
            setError(
              error instanceof Error ? error.message : "ذخیره عکس انجام نشد.",
            );
          } finally {
            setBusy(false);
          }
        }}
      />
      <small className="text-muted">
        {busy
          ? "در حال ذخیره عکس…"
          : "PNG، JPG یا WebP؛ حداکثر ۲ مگابایت. عکس پس از انتخاب ذخیره می‌شود."}
      </small>
      {error && <Alert kind="danger">{error}</Alert>}
    </div>
  );
}

export function ProfileEditor({ user }: { user: Account }) {
  const [error, setError] = useState(""),
    [saved, setSaved] = useState(false),
    [busy, setBusy] = useState(false);
  return (
    <>
      {user.role !== "admin" && <PhotoUploader user={user} />}
      {error && <Alert kind="danger">{error}</Alert>}
      {saved && <Alert>اطلاعات ذخیره شد و در تمام بخش‌ها اعمال می‌شود.</Alert>}
      <form
        onChange={() => {
          if (error) setError("");
        }}
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || saved) return;
          setBusy(true);
          setError("");
          try {
            const form = Object.fromEntries(new FormData(e.currentTarget));
            const response = await fetch("/api/account", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "profile", ...form }),
            });
            const data = await response.json();
            if (!response.ok) {
              setError(data.error || "ذخیره انجام نشد.");
              return;
            }
            localStorage.setItem("clinic-session", JSON.stringify(data.user));
            setSaved(true);
            setTimeout(() => window.location.reload(), 700);
          } catch {
            setError("ذخیره انجام نشد. دوباره تلاش کنید.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <Field
          label="نام و نام خانوادگی"
          name="name"
          defaultValue={user.name}
        />
        <Field
          label="ایمیل"
          name="email"
          type="email"
          defaultValue={user.email}
        />
        <Field
          label="شماره موبایل"
          name="phone"
          defaultValue={user.phone || ""}
        />
        {user.role === "doctor" && (
          <>
            <Field label="تخصص" name="speciality" defaultValue={user.speciality || ""} />
            <div className="mb-3">
              <label className="form-label" htmlFor="doctor-about">درباره این پزشک</label>
              <textarea id="doctor-about" className="form-control" name="doctorAbout"
                rows={4} defaultValue={user.doctorAbout || ""}
                placeholder="توضیح درباره تخصص، تجربه و زمینه فعالیت..." />
            </div>
            <div className="row">
              <div className="col-md-6">
                <Field label="طبقه" name="floor" defaultValue={user.floor || ""} required={false} />
              </div>
              <div className="col-md-6">
                <Field label="واحد" name="unit" defaultValue={user.unit || ""} required={false} />
              </div>
            </div>
            <small className="text-muted d-block mb-3">برای حفظ حریم خصوصی، فقط طبقه و واحد ثبت می‌شود؛ نیازی به درج نشانی کامل نیست.</small>
          </>
        )}
        <Field
          label="آدرس"
          name="address"
          defaultValue={user.address || ""}
          required={false}
        />
        {user.role === "patient" && (
          <>
            <Field
              label="کد ملی"
              name="nationalCode"
              defaultValue={user.nationalCode || ""}
              required={false}
            />
            <Field
              label="گروه خونی"
              name="bloodType"
              defaultValue={user.bloodType || ""}
              required={false}
            />
            <Field
              label="آلرژی"
              name="allergy"
              defaultValue={user.allergy || ""}
              required={false}
            />
          </>
        )}
        <Field
          label="رمز عبور جدید (اختیاری)"
          name="password"
          type="password"
          required={false}
        />
        <button disabled={busy || saved} className="btn btn-success w-100">
          {busy ? "در حال ذخیره…" : "ذخیره اطلاعات"}
        </button>
      </form>
    </>
  );
}

export function ProfilePage({ user }: { user: Account }) {
  return (
    <>
      <Title icon="person-circle">ویرایش اطلاعات شخصی</Title>
      <div className="card form-card">
        <div className="card-body p-4">
          <ProfileEditor user={user} />
        </div>
      </div>
    </>
  );
}
