import {
  currentTime,
  isoToJalali,
  jalaliToIso,
  todayIso,
  weekdayOfIso,
} from "../../../lib/calendar";
import {
  appointmentIso,
  currentUser,
  nextId,
  normalizeTime,
  notify,
  schedules,
  slotKey,
  store,
  taken,
} from "../../../lib/demo-store";
import type { ScheduleSlot } from "../../../lib/schedule-seed";
import { readRequestBody } from "../../../lib/server-request";
export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json({ schedules: schedules() });
}
export async function POST(request: Request) {
  const parsedBody = await readRequestBody(request);
  if (!parsedBody)
    return Response.json(
      { error: "بدنهٔ درخواست معتبر نیست." },
      { status: 400 },
    );

  const b = parsedBody,
    db = store(),
    me = currentUser(request);
  const error = (error: string, code: string, status = 400) =>
    Response.json({ error, code }, { status });
  if (!me) return error("لطفاً دوباره وارد شوید.", "AUTH", 401);
  if (b.action === "book") {
    if (me.role !== "patient")
      return error("رزرو فقط برای بیمار مجاز است.", "ROLE", 403);
    const doctor = db.data.doctors.find(
      (d) => String(d.id) === String(b.doctorId) || d.name === b.doctor,
    );
    if (!doctor) return error("پزشک انتخاب‌شده پیدا نشد.", "DOCTOR");
    const all = schedules().filter((s) => s.doctor === doctor.name);
    const own = db.appointments.filter(
      (a) =>
        a.status !== "Cancelled" &&
        (a.patientId === me.id || (!a.patientId && a.patient === me.name)),
    );
    const future = (s: ScheduleSlot) =>
      s.availableDate > todayIso() ||
      (s.availableDate === todayIso() && s.availableTime > currentTime());
    const eligible = (s: ScheduleSlot) =>
      !own.some(
        (a) =>
          appointmentIso(a) === s.availableDate &&
          (a.doctor === doctor.name ||
            normalizeTime(a.time) === s.availableTime),
      );
    let date = String(b.date || ""),
      time = normalizeTime(b.time);
    if (b.priority === "Emergency") {
      const first = all
        .filter((s) => s.status === "Available" && future(s) && eligible(s))
        .sort((a, b) =>
          (a.availableDate + a.availableTime).localeCompare(
            b.availableDate + b.availableTime,
          ),
        )[0];
      if (!first)
        return error(
          "نوبت آزاد سازگار با نوبت‌های فعلی شما برای این پزشک وجود ندارد.",
          "NO_SLOT",
          409,
        );
      date = first.availableDate;
      time = first.availableTime;
    }
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      jalaliToIso(isoToJalali(date)) !== date
    )
      return error("تاریخ شمسی معتبر انتخاب کنید.", "DATE");
    if (date < todayIso())
      return error("تاریخ نوبت نمی‌تواند در گذشته باشد.", "PAST");
    // Presence is checked independently of whether a slot is already booked.
    const onDate = all.filter((s) => s.availableDate === date);
    if (!onDate.length)
      return error(
        `پزشک در روز ${weekdayOfIso(date)}، ${isoToJalali(date)} برنامهٔ حضور ندارد؛ روز دیگری انتخاب کنید.`,
        "DAY",
      );
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
      return error("ساعت و دقیقه معتبر انتخاب کنید.", "TIME");
    const slot = onDate.find((s) => s.availableTime === time);
    if (!slot)
      return error(
        `پزشک در این ساعت حضور ندارد. ساعت‌های مجاز این روز: ${[...new Set(onDate.map((s) => s.availableTime))].join("، ")}`,
        "TIME",
      );
    if (!future(slot))
      return error("این ساعت گذشته است؛ یک زمان آینده انتخاب کنید.", "PAST");
    if (slot.status !== "Available" || taken(slot))
      return error(
        "این زمان قبلاً رزرو شده است. لطفاً زمان دیگری انتخاب کنید.",
        "SLOT_TAKEN",
        409,
      );
    if (own.some((a) => appointmentIso(a) === date && a.doctor === doctor.name))
      return error(
        "شما برای این پزشک در این روز یک نوبت دارید و نمی‌توانید نوبت دوم بگیرید.",
        "DOCTOR_DAY",
        409,
      );
    if (
      own.some(
        (a) => appointmentIso(a) === date && normalizeTime(a.time) === time,
      )
    )
      return error(
        "شما در این روز و ساعت با پزشک دیگری نوبت دارید؛ ساعت دیگری انتخاب کنید.",
        "PATIENT_TIME",
        409,
      );
    // Claim and insert happen synchronously in this Node process.
    const key = slotKey(slot);
    db.schedules = db.schedules.map((s) =>
      slotKey(s) === key ? { ...s, status: "Booked" } : s,
    );
    const appointment = {
      id: nextId(),
      patientId: String(me.id),
      patient: me.name,
      doctor: String(doctor.name),
      doctorId: doctor.id,
      date: isoToJalali(date),
      time,
      status: "Pending",
      priority: b.priority === "Emergency" ? "Emergency" : "Normal",
      notes: String(b.notes || ""),
      createdAt: Date.now(),
    };
    db.appointments.push(appointment);
    notify(
      me,
      "ثبت نوبت",
      `نوبت شما با ${doctor.name} در ${weekdayOfIso(date)} ${appointment.date}، ساعت ${time} ثبت شد.`,
    );
    return Response.json({ appointment, schedules: schedules() });
  }
  if (me.role !== "admin" && me.role !== "doctor")
    return error("اجازهٔ ویرایش زمان‌بندی ندارید.", "ROLE", 403);
  const incoming = b.schedules as ScheduleSlot[];
  if (
    !Array.isArray(incoming) ||
    incoming.some(
      (s) =>
        !s ||
        !s.doctor ||
        !/^\d{4}-\d{2}-\d{2}$/.test(s.availableDate) ||
        jalaliToIso(isoToJalali(s.availableDate)) !== s.availableDate ||
        !db.data.doctors.some((d) => d.name === s.doctor) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(normalizeTime(s.availableTime)),
    )
  )
    return error("تاریخ یا ساعت زمان‌بندی معتبر نیست.", "INVALID");
  const locked = db.schedules.filter((s) => s.status === "Booked" || taken(s));
  const protectedKeys = new Set(locked.map(slotKey));
  const target =
    me.role === "doctor"
      ? me.name
      : typeof b.doctor === "string"
        ? b.doctor
        : "";
  const editable = incoming
    .filter(
      (s) => (!target || s.doctor === target) && !protectedKeys.has(slotKey(s)),
    )
    .map((s) => ({
      ...s,
      availableTime: normalizeTime(s.availableTime),
      status: "Available",
    }));
  const untouched = target
    ? db.schedules.filter(
        (s) => s.doctor !== target && !protectedKeys.has(slotKey(s)),
      )
    : [];
  db.schedules = [
    ...locked,
    ...untouched,
    ...new Map(editable.map((s) => [slotKey(s), s])).values(),
  ];
  return Response.json({ ok: true, schedules: schedules() });
}
