"use client";

import { useEffect, useState, type FormEvent } from "react";
import { cacheRows } from "../lib/client-data";
import { type Row } from "../lib/seed";
import { Alert, Modal } from "./common";

// فهرست نوبت‌های تکمیل‌شده و بدون امتیاز فقط هنگام ورود بیمار دریافت می‌شود.
export function PendingRatingPrompt() {
  const [pendingRows, setPendingRows] = useState<Row[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadPendingRatings() {
      try {
        const [appointmentResponse, ratingResponse] = await Promise.all([
          fetch("/api/appointments", { cache: "no-store" }),
          fetch("/api/data?key=ratings", { cache: "no-store" }),
        ]);
        if (!appointmentResponse.ok || !ratingResponse.ok)
          throw new Error("دریافت سوابق امتیازدهی انجام نشد.");
        const [appointmentData, ratingData] = await Promise.all([
          appointmentResponse.json(),
          ratingResponse.json(),
        ]);
        const appointments: Row[] = Array.isArray(appointmentData.appointments)
          ? appointmentData.appointments
          : [];
        const ratings: Row[] = Array.isArray(ratingData.rows)
          ? ratingData.rows
          : [];
        if (!active) return;
        cacheRows("appointments", appointments);
        cacheRows("ratings", ratings);
        setPendingRows(
          appointments.filter(
            (appointment) =>
              appointment.status === "Completed" &&
              !ratings.some(
                (item) =>
                  String(item.appointmentId) === String(appointment.id),
              ),
          ),
        );
      } catch {
        // اگر شبکه موقتاً قطع بود، پنجره مزاحم نمایش داده نمی‌شود.
      } finally {
        if (active) setLoaded(true);
      }
    }
    loadPendingRatings();
    return () => {
      active = false;
    };
  }, []);

  const pending = pendingRows[0];
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pending || busy) return;
    if (!rating) {
      setError("لطفاً تعداد ستاره‌ها را انتخاب کنید.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "rate",
          appointmentId: pending.id,
          stars: rating,
          comment,
        }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "ثبت امتیاز انجام نشد.");
      cacheRows("ratings", data.rows);
      setPendingRows((current) =>
        current.filter(
          (appointment) =>
            String(appointment.id) !== String(pending.id),
        ),
      );
      setRating(0);
      setComment("");
      setError("");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "امتیاز ثبت نشد؛ دوباره تلاش کنید.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!loaded || !pending || dismissed) return null;

  return (
    <Modal title="نظر شما درباره ویزیت" onClose={() => setDismissed(true)}>
      <div className="text-center">
        <div className="mb-2" style={{ fontSize: "2.2rem" }}>⭐</div>
        <h5 className="fw-bold mb-2">
          به {String(pending.doctor || "پزشک")} امتیاز بدهید
        </h5>
        <p className="text-muted mb-3">
          نوبت شما تکمیل شده است. لطفاً تجربه و رضایت خود را با ثبت ستاره‌ها به اشتراک بگذارید.
        </p>
      </div>
      <form onSubmit={submit}>
        <div className="rating-input" dir="ltr" aria-label="انتخاب امتیاز">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              type="button"
              key={value}
              className={value <= rating ? "selected" : ""}
              aria-label={`${value} ستاره`}
              aria-pressed={rating === value}
              onClick={() => {
                setRating(value);
                setError("");
              }}
            >
              ★
            </button>
          ))}
        </div>
        <div className="text-center small text-muted mb-3">
          {rating ? `${rating} از ۵ ستاره` : "برای امتیاز دادن روی ستاره‌ها بزنید"}
        </div>
        {error && <Alert kind="danger">{error}</Alert>}
        <label className="form-label" htmlFor="login-rating-comment">
          نظر شما (اختیاری)
        </label>
        <textarea
          id="login-rating-comment"
          className="form-control mb-3"
          rows={3}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="تجربه خود از ویزیت را بنویسید..."
        />
        <button className="btn btn-success w-100" disabled={busy || !rating}>
          {busy ? "در حال ثبت…" : "ثبت امتیاز"}
        </button>
        <button
          type="button"
          className="btn btn-link w-100 mt-2 text-muted"
          onClick={() => setDismissed(true)}
          disabled={busy}
        >
          فعلاً بعداً
        </button>
      </form>
    </Modal>
  );
}
