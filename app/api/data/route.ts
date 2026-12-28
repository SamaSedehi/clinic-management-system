import { isoToJalali, todayIso } from "../../../lib/calendar";
import {
  currentUser,
  nextId,
  notify,
  store,
  userRows,
} from "../../../lib/demo-store";
import type { Row } from "../../../lib/seed";
import { readRequestBody } from "../../../lib/server-request";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const key = new URL(request.url).searchParams.get("key") || "",
    db = store(),
    me = currentUser(request);
  if (
    ![
      "doctors",
      "doctorPatients",
      "users",
      "payments",
      "records",
      "prescriptions",
      "notifications",
      "ratings",
    ].includes(key)
  )
    return Response.json({ error: "بخش داده معتبر نیست." }, { status: 400 });
  if (key === "doctors") {
    if (!me)
      return Response.json({ error: "ابتدا وارد شوید." }, { status: 401 });
    const rows = db.data.doctors.map((doctor) => {
      const account = db.accounts.find(
        (item) =>
          item.role === "doctor" &&
          (String(item.id) === String(doctor.id) || item.email === doctor.email),
      );
      const result = {
        ...doctor,
        ...(account?.photo ? { photo: account.photo } : {}),
      };
      // اطلاعات تماس پزشک فقط در پنل‌های مدیریتی و حساب خود پزشک قابل مشاهده است.
      if (me.role === "patient") {
  const publicDoctor: typeof result & {
    email?: string;
    phone?: string;
  } = { ...result };

  delete publicDoctor.email;
  delete publicDoctor.phone;

  return publicDoctor;
}
      return result;
    });
    return Response.json({ rows });
  }
  if (!me) return Response.json({ error: "ابتدا وارد شوید." }, { status: 401 });
  if (key === "doctorPatients") {
    if (me.role !== "doctor")
      return Response.json({ error: "دسترسی مجاز نیست." }, { status: 403 });
    const rows = db.accounts
      .filter(
        (a) =>
          a.role === "patient" &&
          db.appointments.some(
            (visit) =>
              visit.doctor === me.name &&
              (visit.patientId
                ? String(visit.patientId) === String(a.id)
                : visit.patient === a.name),
          ),
      )
      .map((a) => ({ id: String(a.id), name: a.name }));
    return Response.json({ rows });
  }
  let rows = key === "users" ? userRows() : db.data[key] || [];
  if (me.role !== "admin") {
    if (key === "users")
      rows =
        me.role === "doctor"
          ? rows.filter((r) => r.role === "بیمار")
          : rows.filter((r) => r.id === me.id);
    else if (key === "notifications")
      rows = rows.filter(
        (r) =>
          (r.patientId === me.id || (!r.patientId && r.patient === me.name)) &&
          Number(r.createdAt || 0) >= Number(me.createdAt || 0),
      );
    else
      rows = rows.filter((r) =>
        me.role === "doctor"
          ? r.doctor === me.name
          : r.patientId === me.id || (!r.patientId && r.patient === me.name),
      );
  }
  return Response.json({ rows });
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
  const error = (text: string, status = 400) =>
    Response.json({ error: text }, { status });
  if (!me) return error("ابتدا وارد شوید.", 401);
  if (b.action === "pay") {
    const appointment = db.appointments.find(
      (a) =>
        String(a.id) === String(b.appointmentId) &&
        (a.patientId === me.id || (!a.patientId && a.patient === me.name)),
    );
    if (!appointment) return error("نوبت متعلق به شما نیست.", 403);
    if (
      db.data.payments.some(
        (p) => String(p.appointmentId) === String(appointment.id),
      )
    )
      return error("پرداخت این نوبت قبلاً ثبت شده است.");
    if (!["Card", "Cash"].includes(b.method))
      return error("روش پرداخت نامعتبر است.");
    const doctor = db.data.doctors.find((d) => d.name === appointment.doctor);
    const payment: Row = {
      id: nextId(),
      appointmentId: appointment.id,
      patientId: String(me.id),
      patient: me.name,
      doctor: appointment.doctor,
      appointmentDate: appointment.date,
      appointmentTime: appointment.time,
      amount: Number(doctor?.fee || 0),
      method: b.method,
      date: isoToJalali(todayIso()),
      createdAt: Date.now(),
      paidAt:
        b.method === "Card" || appointment.status === "Completed"
          ? Date.now()
          : 0,
      status:
        b.method === "Card" || appointment.status === "Completed"
          ? "Paid"
          : "Pending",
    };
    db.data.payments.push(payment);
    notify(
      me,
      "ثبت پرداخت",
      b.method === "Card"
        ? "پرداخت نوبت شما با موفقیت ثبت شد."
        : "پرداخت نقدی نوبت شما ثبت شد.",
      "Payment",
    );
    return Response.json({ payment });
  }
  if (b.action === "updateClinical") {
    if (me.role !== "doctor")
      return error("ویرایش سوابق فقط برای پزشک مجاز است.", 403);
    const key = String(b.key || "");
    if (key !== "records" && key !== "prescriptions")
      return error("نوع سابقه معتبر نیست.");
    const current = db.data[key].find((row) => String(row.id) === String(b.id));
    if (!current || current.doctor !== me.name)
      return error("این سابقه متعلق به شما نیست یا پیدا نشد.", 404);
    const patient = db.accounts.find(
      (account) =>
        account.role === "patient" &&
        (current.patientId
          ? String(account.id) === String(current.patientId)
          : account.name === current.patient),
    );
    if (
      !patient ||
      !db.appointments.some(
        (visit) =>
          visit.doctor === me.name &&
          (visit.patientId
            ? String(visit.patientId) === String(patient.id)
            : visit.patient === patient.name),
      )
    )
      return error("دسترسی به سابقه این بیمار مجاز نیست.", 403);
    if (key === "records") {
      const diagnosis = String(b.diagnosis || "").trim();
      if (!diagnosis) return error("تشخیص نمی‌تواند خالی باشد.");
      Object.assign(current, {
        diagnosis,
        treatments: String(b.treatments || ""),
        notes: String(b.notes || ""),
      });
    } else {
      const medicines = String(b.medicines || "").trim();
      if (!medicines) return error("نام دارو نمی‌تواند خالی باشد.");
      Object.assign(current, {
        medicines,
        dosage: String(b.dosage || ""),
      });
    }
    return Response.json({
      rows: db.data[key].filter((row) => row.doctor === me.name),
    });
  }
  if (b.action === "rate") {
    const appointment = db.appointments.find(
      (a) =>
        String(a.id) === String(b.appointmentId) &&
        (a.patientId === me.id || (!a.patientId && a.patient === me.name)),
    );
    if (
      me.role !== "patient" ||
      !appointment ||
      appointment.status !== "Completed"
    )
      return error("امتیازدهی فقط پس از تکمیل نوبت امکان‌پذیر است.", 403);
    const stars = Number(b.stars);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5)
      return error("از یک تا پنج ستاره انتخاب کنید.");
    if (
      db.data.ratings.some(
        (r) => String(r.appointmentId) === String(appointment.id),
      )
    )
      return error("امتیاز این نوبت قبلاً ثبت شده است.");
    const rating = {
      id: nextId(),
      appointmentId: appointment.id,
      patient: me.name,
      patientId: String(me.id),
      doctor: appointment.doctor,
      stars,
      comment: String(b.comment || ""),
    };
    db.data.ratings.push(rating);
    const doctor = db.data.doctors.find((d) => d.name === appointment.doctor);
    if (doctor) {
      const count = Number(doctor.ratingCount || 0);
      doctor.rating =
        (Number(doctor.rating || 0) * count + stars) / (count + 1);
      doctor.ratingCount = count + 1;
    }
    return Response.json({
      rows: db.data.ratings.filter((r) => r.patientId === me.id),
    });
  }
  const key = String(b.key || ""),
    rows = b.rows as Row[];
  if (
    !Array.isArray(rows) ||
    rows.some((row) => !row || typeof row !== "object" || Array.isArray(row))
  )
    return error("داده معتبر نیست.");
  if (key === "doctors") {
    if (me.role !== "admin" && me.role !== "doctor")
      return error("دسترسی مجاز نیست.", 403);
    if (
      rows.some(
        (row) => !Number.isFinite(Number(row.fee)) || Number(row.fee) < 0,
      )
    )
      return error("مبلغ ویزیت معتبر وارد کنید.");
    for (const row of rows) {
      const current = db.data.doctors.find(
        (d) => String(d.id) === String(row.id),
      );
      if (current && (me.role === "admin" || current.name === me.name))
        Object.assign(current, {
          fee: Math.max(0, Number(row.fee) || 0),
          availableDays: String(row.availableDays || ""),
          availableTimes: String(row.availableTimes || ""),
        });
    }
  } else if (key === "payments" && me.role === "admin") {
    const paymentUpdates = rows
      .map((row) => ({
        row,
        current: db.data.payments.find((payment) => payment.id === row.id),
      }))
      .filter(
        (item): item is { row: Row; current: Row } => Boolean(item.current),
      );
    for (const { row, current } of paymentUpdates) {
      if (row.status === current.status) continue;
      if (
        row.status === "Refunded" &&
        current.status === "RefundPending"
      )
        continue;
      if (
        ["RefundPending", "Refunded", "Cancelled"].includes(
          String(current.status),
        ) ||
        !["Paid", "Pending"].includes(String(row.status))
      )
        return Response.json(
          { error: "وضعیت این پرداخت قابل تغییر نیست." },
          { status: 400 },
        );
    }
    for (const { row, current } of paymentUpdates) {
      if (row.status === current.status) continue;
      if (row.status === "Refunded") {
        current.status = "Refunded";
        current.refundStatus = "Completed";
        current.refundAt = Date.now();
      } else {
        if (current.status !== "Paid" && row.status === "Paid") {
          current.date = isoToJalali(todayIso());
          current.paidAt = Date.now();
        }
        current.status = row.status;
      }
    }
  } else if (
    ["records", "prescriptions"].includes(key) &&
    me.role === "doctor"
  ) {
    const additions = rows.filter(
      (row) => !db.data[key].some((r) => r.id === row.id),
    );
    if (
      additions.some(
        (row) =>
          !String(
            key === "records" ? row.diagnosis || "" : row.medicines || "",
          ).trim(),
      )
    )
      return error("تشخیص یا نام دارو نمی‌تواند خالی باشد.");
    const resolved = additions.map((row) => ({
      row,
      patient: db.accounts.find(
        (a) =>
          a.role === "patient" &&
          (row.patientId
            ? String(a.id) === String(row.patientId)
            : a.name === row.patient),
      ),
    }));
    if (
      resolved.some(
        ({ row, patient }) =>
          row.doctor !== me.name ||
          !patient ||
          !db.appointments.some(
            (visit) =>
              visit.doctor === me.name &&
              (visit.patientId
                ? String(visit.patientId) === String(patient.id)
                : visit.patient === patient.name),
          ),
      )
    )
      return error(
        "ثبت پرونده یا نسخه فقط برای بیماری مجاز است که از شما نوبت گرفته باشد.",
        403,
      );
    for (const { row, patient } of resolved)
      if (patient)
        db.data[key].push({
          ...row,
          id: nextId(),
          date: isoToJalali(todayIso()),
          doctor: me.name,
          patient: patient.name,
          patientId: String(patient.id),
        });
  } else return error("دسترسی مجاز نیست.", 403);
  return GET(
    new Request(new URL("/api/data?key=" + key, request.url), {
      headers: request.headers,
    }),
  );
}
