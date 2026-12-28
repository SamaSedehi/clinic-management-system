import { jalaliMonthKey } from "./calendar";
import type { Row } from "./seed";

// فقط پول دریافت‌شده در جمع درآمد حساب می‌شود.
export function paymentSummary(rows: Row[], month: string) {
  let totalPaid = 0;
  let monthPaid = 0;
  let pending = 0;

  for (const payment of rows) {
    const amount = Number(payment.amount) || 0;
    if (payment.status === "Paid") {
      totalPaid += amount;
      if (jalaliMonthKey(String(payment.date)) === month) monthPaid += amount;
    } else if (payment.status === "Pending") {
      pending += amount;
    }
  }
  return { totalPaid, monthPaid, pending };
}

export function doctorPaymentSummaries(
  rows: Row[],
  doctors: Row[],
  month: string,
) {
  const names: string[] = [];
  for (const doctor of doctors) {
    const name = String(doctor.name);
    if (!names.includes(name)) names.push(name);
  }
  for (const payment of rows) {
    const name = String(payment.doctor || "");
    if (name && !names.includes(name)) names.push(name);
  }

  const result = [];
  for (const name of names) {
    const payments = rows.filter((payment) => payment.doctor === name);
    result.push({ name, ...paymentSummary(payments, month) });
  }
  return result;
}
