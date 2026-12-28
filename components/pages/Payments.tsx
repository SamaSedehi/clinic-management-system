"use client";
import { useState } from "react";
import { useRows } from "../../hooks/useRows";
import { jalaliMonthKey, todayIso } from "../../lib/calendar";
import { getSessionName } from "../../lib/client-data";
import { compareDates, compareIds } from "../../lib/date-order";
import { appointmentDateLabel, fa, toman } from "../../lib/display";
import {
  doctorPaymentSummaries,
  paymentSummary,
} from "../../lib/payment-summary";
import { type Role, type Row } from "../../lib/seed";
import { Alert, DataTable, Status, Title } from "../common";
import { ExportActions } from "../ExportActions";

// گزارش‌های کل، ماهانه و تفکیک پزشک از پرداخت‌های دریافت‌شده ساخته می‌شوند.
export function Payments({ role }: { role: Role }) {
  const [rows, save] = useRows("payments"),
    [doctors] = useRows("doctors");
  const [currentMonth] = useState(() => jalaliMonthKey(todayIso())),
    [reportMonth, setReportMonth] = useState(currentMonth);
  const patient = role === "patient",
    income = role === "doctor";
  const filtered = rows
    .filter((p) =>
      income
        ? p.doctor === getSessionName()
        : patient
          ? p.patient === getSessionName()
          : true,
    )
    .sort(
      (a, b) =>
        (patient
          ? compareDates(
              a.appointmentDate,
              b.appointmentDate,
              a.appointmentTime,
              b.appointmentTime,
              true,
            )
          : compareDates(a.date, b.date, "", "", true)) ||
        compareIds(a.id, b.id, true),
    );
  const { totalPaid, monthPaid, pending } = paymentSummary(
    filtered,
    role === "admin" ? reportMonth : currentMonth,
  );
  const doctorTotals = doctorPaymentSummaries(filtered, doctors, reportMonth);
  const months = [
    ...new Set([
      currentMonth,
      ...rows.map((p) => jalaliMonthKey(String(p.date))).filter(Boolean),
    ]),
  ]
    .sort()
    .reverse();
  const [error, setError] = useState("");
  async function toggle(p: Row) {
    const status = p.status === "Paid" ? "Pending" : "Paid";
    setError("");
    try {
      await save(rows.map((x) => (x.id === p.id ? { ...x, status } : x)));
    } catch (error) {
      setError(error instanceof Error ? error.message : "ذخیره انجام نشد.");
    }
  }
  async function markRefunded(payment: Row) {
    if (
      !window.confirm(
        "آیا بازپرداخت وجه خارج از سامانه انجام شده است؟ فقط پس از واریز واقعی به بیمار تأیید کنید.",
      )
    )
      return;
    setError("");
    try {
      await save(
        rows.map((item) =>
          String(item.id) === String(payment.id)
            ? { ...item, status: "Refunded", refundStatus: "Completed" }
            : item,
        ),
      );
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "ثبت بازپرداخت انجام نشد.",
      );
    }
  }

  const title = patient
    ? "تاریخچه پرداخت"
    : income
      ? "جزئیات درآمد"
      : "مدیریت پرداخت‌ها";
  const cards = [
    {
      label: patient
        ? "حق ویزیت پرداخت شده (کل تا امروز)"
        : income
          ? "مجموع درآمد دریافتی (کل)"
          : "درآمد پرداخت شده (کل)",
      amount: totalPaid,
      icon: "wallet2",
      kind: "total",
    },
    {
      label: patient
        ? "حق ویزیت پرداخت شده این ماه"
        : income
          ? "مجموع درآمد دریافتی این ماه"
          : reportMonth === currentMonth
            ? "درآمد پرداخت شده این ماه"
            : "درآمد پرداخت شده در ماه انتخاب‌شده",
      amount: monthPaid,
      icon: "calendar2-check",
      kind: "month",
    },
    ...(!income
      ? [
          {
            label: patient ? "حق ویزیت در انتظار پرداخت" : "در انتظار پرداخت",
            amount: pending,
            icon: "hourglass-split",
            kind: "pending",
          },
        ]
      : []),
  ];
  return (
    <>
      <Title icon={income ? "cash-stack" : "cash-coin"}>{title}</Title>
      {error && <Alert kind="danger">{error}</Alert>}
      {role === "admin" && (
        <Alert kind="info">
          بازپرداخت بانکی خودکار نیست؛ پس از انجام بازپرداخت خارج از سامانه، مدیر باید «تأیید بازپرداخت» را ثبت کند.
        </Alert>
      )}
      {role === "admin" && (
        <div className="payment-report-control">
          <label htmlFor="payment-report-month">ماه گزارش (شمسی)</label>
          <select
            id="payment-report-month"
            className="form-select"
            value={reportMonth}
            onChange={(e) => setReportMonth(e.target.value)}
          >
            {months.map((month) => (
              <option key={month} value={month}>
                {fa(month)}
                {month === currentMonth ? " — این ماه" : ""}
              </option>
            ))}
          </select>
        </div>
      )}
      <ExportActions
        title={
          role === "admin"
            ? "گزارش درآمد پزشکان"
            : role === "doctor"
              ? "گزارش درآمد پزشک"
              : "تاریخچه پرداخت بیمار"
        }
        columns={
          role === "admin"
            ? ["پزشک", "درآمد کل دریافت‌شده", "درآمد ماه انتخاب‌شده"]
            : ["بیمار", "پزشک", "تاریخ نوبت", "ساعت", "مبلغ", "وضعیت", "روش پرداخت"]
        }
        rows={
          role === "admin"
            ? doctorTotals.map((doctorRow) => [
                doctorRow.name,
                String(doctorRow.totalPaid),
                String(doctorRow.monthPaid),
              ])
            : filtered.map((payment) => [
                String(payment.patient || ""),
                String(payment.doctor || ""),
                appointmentDateLabel(payment.appointmentDate),
                fa(payment.appointmentTime),
                String(payment.amount || 0),
                String(payment.status || ""),
                payment.method === "Card" ? "کارت" : "نقد",
              ])
        }
      />
      <section className="payment-summary-grid" aria-label="خلاصه پرداخت‌ها">
        {cards.map((card) => (
          <div
            className={`card payment-stat payment-stat-${card.kind}`}
            key={card.kind}
          >
            <span className="payment-stat-icon">
              <i className={`bi bi-${card.icon}`} />
            </span>
            <div>
              <h6>{card.label}</h6>
              <strong>{toman(card.amount)}</strong>
              {card.kind === "month" && (
                <small>
                  ماه شمسی {fa(role === "admin" ? reportMonth : currentMonth)}
                </small>
              )}
            </div>
          </div>
        ))}
      </section>
      {role === "admin" && (
        <section className="doctor-revenue-section">
          <h5>درآمد به تفکیک پزشک</h5>
          <p className="text-muted small">
            درآمد کل و درآمد ماه شمسی {fa(reportMonth)}؛ فقط پرداخت‌های
            دریافت‌شده محاسبه می‌شوند.
          </p>
          <DataTable
            columns={["پزشک", "درآمد کل تا امروز", "درآمد ماه انتخاب‌شده"]}
            rows={doctorTotals.map((d) => [
              d.name,
              toman(d.totalPaid),
              toman(d.monthPaid),
            ])}
          />
        </section>
      )}
      <h5 className="payment-ledger-title">
        {patient ? "ریز پرداخت‌های شما" : "فهرست پرداخت‌ها"}
      </h5>
      <DataTable
        columns={
          patient
            ? ["#", "شناسه نوبت", "پزشک", "تاریخ نوبت", "مبلغ", "روش"]
            : income
              ? [
                  "#",
                  "نام بیمار",
                  "تاریخ نوبت",
                  "ساعت",
                  "مبلغ (تومان)",
                  "وضعیت",
                  "روش پرداخت",
                  "تاریخ پرداخت",
                ]
              : [
                  "#",
                  "شناسه نوبت",
                  "بیمار",
                  "مبلغ",
                  "روش",
                  "تاریخ",
                  "وضعیت",
                  "عملیات",
                ]
        }
        rows={filtered.map((p, i) => {
          const values: React.ReactNode[] = [
            i + 1,
            patient
              ? `#${p.appointmentId}`
              : income
                ? String(p.patient)
                : `#${p.appointmentId}`,
            patient
              ? p.doctor
              : income
                ? appointmentDateLabel(p.appointmentDate)
                : p.patient,
            patient
              ? appointmentDateLabel(p.appointmentDate)
              : income
                ? fa(p.appointmentTime)
                : toman(p.amount),
            ...(patient
              ? [toman(p.amount), p.method === "Card" ? "کارت" : "نقد"]
              : income
                ? [
                    toman(p.amount),
                    <Status
                      value={p.status}
                      label={
                        p.method === "Cash" && p.status === "Paid"
                          ? "نقدی پرداخت شد"
                          : undefined
                      }
                    />,
                    p.method === "Card" ? "کارت" : "نقد",
                    appointmentDateLabel(p.date),
                  ]
                : [
                    p.method === "Card" ? "کارت" : "نقد",
                    appointmentDateLabel(p.date),
                    <Status
                      value={p.status}
                      label={
                        p.method === "Cash" && p.status === "Paid"
                          ? "نقدی پرداخت شد"
                          : undefined
                      }
                    />,
                    p.status === "RefundPending" ? (
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => markRefunded(p)}
                      >
                        تأیید بازپرداخت
                      </button>
                    ) : p.status === "Refunded" || p.status === "Cancelled" ? (
                      <span className="text-muted small">بدون عملیات</span>
                    ) : (
                      <button
                        className={`btn btn-sm ${p.status === "Paid" ? "btn-warning" : "btn-success"}`}
                        onClick={() => toggle(p)}
                      >
                        تغییر وضعیت
                      </button>
                    ),
                  ]),
          ];
          return values;
        })}
      />
    </>
  );
}
