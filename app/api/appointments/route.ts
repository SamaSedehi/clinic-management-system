import {
  isoToJalali,
  jalaliToIso,
  todayIso,
} from "../../../lib/calendar";
import {
  appointmentIso,
  currentUser,
  normalizeTime,
  notify,
  store,
  taken,
  schedules as getSchedules,
} from "../../../lib/demo-store";
import { readRequestBody } from "../../../lib/server-request";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const me = currentUser(request);
  if (!me) return Response.json({ error: "ابتدا وارد شوید." }, { status: 401 });
  const rows = store().appointments;
  return Response.json({
    appointments:
      me.role === "admin"
        ? rows
        : rows.filter((a) =>
            me.role === "doctor"
              ? a.doctor === me.name
              : a.patientId === me.id ||
                (!a.patientId && a.patient === me.name),
          ),
  });
}
export async function POST(request: Request) {
  const parsedBody = await readRequestBody(request);
  if (!parsedBody)
    return Response.json(
      { error: "بدنهٔ درخواست معتبر نیست." },
      { status: 400 },
    );

  const me = currentUser(request),
    b = parsedBody,
    db = store();
  if (!me)
    return Response.json({ error: "ابتدا وارد شوید." }, { status: 401 });

  const error = (message: string, status = 400) =>
    Response.json({ error: message }, { status });

  if (b.action === "cancel" || b.action === "reschedule") {
    if (me.role !== "patient")
      return error("این عملیات فقط برای بیمار مجاز است.", 403);
    const row = db.appointments.find(
      (a) =>
        String(a.id) === String(b.id) &&
        (a.patientId === me.id || (!a.patientId && a.patient === me.name)),
    );
    if (!row) return error("نوبت پیدا نشد یا متعلق به شما نیست.", 404);
    if (row.status !== "Pending")
      return error("فقط نوبت‌های در انتظار قابل لغو یا جابه‌جایی هستند.");
    const oldIso = appointmentIso(row);
    const oldTime = normalizeTime(row.time);
    const oldInstant = Date.parse(`${oldIso}T${oldTime}:00+03:30`);
    if (!Number.isFinite(oldInstant) || oldInstant - Date.now() < 24 * 60 * 60 * 1000)
      return error("لغو یا جابه‌جایی فقط تا حداقل ۲۴ ساعت پیش از نوبت امکان‌پذیر است.");

    if (b.action === "cancel") {
      row.status = "Cancelled";
      const payment = db.data.payments.find(
        (item) => String(item.appointmentId) === String(row.id),
      );
      if (payment) {
        if (payment.status === "Paid") {
          payment.status = "RefundPending";
          payment.refundStatus = "Pending";
          payment.cancellationNote =
            "نوبت لغو شده؛ بازپرداخت باید خارج از سامانه و توسط مدیر انجام شود.";
        } else {
          payment.status = "Cancelled";
          payment.cancellationNote = "نوبت لغو شده است.";
        }
      }
      const oldSlot = db.schedules.find(
        (slot) =>
          slot.doctor === row.doctor &&
          slot.availableDate === oldIso &&
          normalizeTime(slot.availableTime) === oldTime,
      );
      if (oldSlot) oldSlot.status = "Available";
      notify(
        me,
        "لغو نوبت",
        `نوبت شما با ${row.doctor} در تاریخ ${row.date} ساعت ${row.time} لغو شد.`,
      );
      return Response.json({
        ok: true,
        appointments: db.appointments.filter(
          (item) =>
            item.patientId === me.id ||
            (!item.patientId && item.patient === me.name),
        ),
        schedules: getSchedules(),
        payments: db.data.payments.filter(
          (item) =>
            item.patientId === me.id ||
            (!item.patientId && item.patient === me.name),
        ),
      });
    }

    const newDate = String(b.date || "");
    const newIso = jalaliToIso(newDate);
    const newTime = normalizeTime(b.time);
    if (!newIso || !/^\d{2}:\d{2}$/.test(newTime))
      return error("تاریخ و ساعت جدید معتبر نیست.");
    const newInstant = Date.parse(`${newIso}T${newTime}:00+03:30`);
    if (!Number.isFinite(newInstant) || newInstant - Date.now() < 24 * 60 * 60 * 1000)
      return error("زمان جدید باید حداقل ۲۴ ساعت بعد از زمان فعلی باشد.");
    const targetSlot = db.schedules.find(
      (slot) =>
        slot.doctor === row.doctor &&
        slot.availableDate === newIso &&
        normalizeTime(slot.availableTime) === newTime,
    );
    if (!targetSlot)
      return error("پزشک در تاریخ و ساعت انتخاب‌شده برنامه حضور ندارد.");
    if (
      !(newIso === oldIso && newTime === oldTime) &&
      (targetSlot.status !== "Available" || taken(targetSlot))
    )
      return error("این ساعت قبلاً رزرو شده است؛ زمان دیگری انتخاب کنید.");
    const patientAppointments = db.appointments.filter(
      (item) =>
        String(item.id) !== String(row.id) &&
        item.status !== "Cancelled" &&
        (item.patientId === me.id || (!item.patientId && item.patient === me.name)),
    );
    if (
      patientAppointments.some(
        (item) =>
          appointmentIso(item) === newIso &&
          (item.doctor === row.doctor || normalizeTime(item.time) === newTime),
      )
    )
      return error("در تاریخ انتخاب‌شده با این پزشک یا در این ساعت نوبت دیگری دارید.");

    const oldSlot = db.schedules.find(
      (slot) =>
        slot.doctor === row.doctor &&
        slot.availableDate === oldIso &&
        normalizeTime(slot.availableTime) === oldTime,
    );
    if (oldSlot) oldSlot.status = "Available";
    targetSlot.status = "Booked";
    row.date = isoToJalali(newIso);
    row.time = newTime;
    for (const payment of db.data.payments.filter(
      (item) => String(item.appointmentId) === String(row.id),
    )) {
      payment.appointmentDate = row.date;
      payment.appointmentTime = row.time;
    }
    notify(
      me,
      "تغییر زمان نوبت",
      `زمان نوبت شما با ${row.doctor} به ${row.date} ساعت ${row.time} تغییر کرد.`,
    );
    return Response.json({
      ok: true,
      appointments: db.appointments.filter(
        (item) => item.patientId === me.id || item.patient === me.name,
      ),
      schedules: getSchedules(),
      payments: db.data.payments.filter(
        (item) => item.patientId === me.id || item.patient === me.name,
      ),
    });
  }

  if (me.role !== "doctor")
    return error("تکمیل نوبت فقط برای پزشک مجاز است.", 403);
  const row = db.appointments.find(
    (a) => String(a.id) === String(b.id) && a.doctor === me.name,
  );
  if (!row) return error("نوبت پیدا نشد.", 404);
  if (b.status !== "Completed")
    return error("فقط تکمیل نوبت مجاز است.");
  if (row.status !== "Completed") {
    row.status = "Completed";
    // تکمیل ویزیت، دریافت وجه نقد همان نوبت را هم ثبت می‌کند.
    for (const payment of store().data.payments) {
      if (
        String(payment.appointmentId) === String(row.id) &&
        payment.method === "Cash" &&
        payment.status === "Pending"
      ) {
        payment.status = "Paid";
        payment.paidAt = Date.now();
        payment.date = isoToJalali(todayIso());
      }
    }
    const patient = store().accounts.find(
      (a) =>
        a.id === row.patientId || (!row.patientId && a.name === row.patient),
    );
    if (patient)
      notify(
        patient,
        "تکمیل نوبت",
        `ویزیت شما توسط ${me.name} تکمیل شد. اکنون می‌توانید امتیاز بدهید.`,
      );
  }
  return GET(request);
}
