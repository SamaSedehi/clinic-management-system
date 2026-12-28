// سرور سادهٔ بدون دیتابیس: این داده‌ها با خاموش شدن برنامه پاک می‌شوند.
import { randomUUID } from "node:crypto";
import { isoToJalali, jalaliToIso, latinDigits, todayIso } from "./calendar";
import { createScheduleSeed, type ScheduleSlot } from "./schedule-seed";
import { accounts, seed, type Account, type Row } from "./seed";
export type Appointment = Row;
type Store = {
  schedules: ScheduleSlot[];
  appointments: Row[];
  accounts: Account[];
  data: Record<string, Row[]>;
  settings: Record<string, string>;
  sessions: Map<string, string>;
};
// globalThis باعث می‌شود درخواست‌های همین فرایند به یک نسخه از داده‌ها برسند.
declare global {
  var clinicStoreV3: Store | undefined;
}
export function store() {
  if (!globalThis.clinicStoreV3) {
    const data = structuredClone(seed);
    for (const rows of Object.values(data))
      for (const row of rows) {
        if (row.patient === "بیمار نمونه") row.patientId = "account-7";
      }
    globalThis.clinicStoreV3 = {
      schedules: createScheduleSeed(),
      appointments: data.appointments,
      accounts: structuredClone(accounts),
      data,
      settings: {
        clinicName: "نوبت‌دهی آنلاین",
        clinicPhone: "",
        clinicAddr: "",
        clinicColor: "#438f62",
      },
      sessions: new Map(),
    };
    data.notifications = [
      {
        id: 1,
        title: "ورود به سایت",
        message: "به سامانه نوبت‌دهی خوش آمدید.",
        date: isoToJalali(todayIso()),
        createdAt: 0,
        patient: "بیمار نمونه",
        patientId: "account-7",
        type: "نوبت",
      },
    ];
  }
  return globalThis.clinicStoreV3;
}
export function normalizePhone(value: unknown) {
  let phone = latinDigits(String(value || "")).replace(/[\s()-]/g, "");
  if (phone.startsWith("+98")) phone = "0" + phone.slice(3);
  else if (phone.startsWith("0098")) phone = "0" + phone.slice(4);
  return phone;
}
export function publicAccount(a: Account) {
  const { password, ...user } = a;
  return user;
}
export function currentUser(request: Request) {
  const token = request.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)clinic-token=([^;]+)/)?.[1];
  const id = token ? store().sessions.get(token) : undefined;
  return store().accounts.find((a) => a.id === id);
}
export function sessionResponse(a: Account) {
  const token = randomUUID();
  store().sessions.set(token, String(a.id));
  return Response.json(
    { user: publicAccount(a) },
    {
      headers: {
        "Set-Cookie": `clinic-token=${token}; HttpOnly; Path=/; SameSite=Lax${process.env.NODE_ENV === "production" ? "; Secure" : ""}`,
      },
    },
  );
}
export function slotKey(s: ScheduleSlot) {
  return `${s.doctor}|${s.availableDate}|${normalizeTime(s.availableTime)}`;
}
export function normalizeTime(value: unknown) {
  const m = latinDigits(String(value || ""))
    .trim()
    .match(/^(\d{1,2}):(\d{1,2})$/);
  return m ? `${m[1].padStart(2, "0")}:${m[2].padStart(2, "0")}` : "";
}
export function appointmentIso(a: Row) {
  return jalaliToIso(String(a.date)) || String(a.date);
}
export function taken(s: ScheduleSlot) {
  return store().appointments.some(
    (a) =>
      a.status !== "Cancelled" &&
      a.doctor === s.doctor &&
      appointmentIso(a) === s.availableDate &&
      normalizeTime(a.time) === normalizeTime(s.availableTime),
  );
}
export function schedules() {
  return store().schedules.map((s) => ({
    ...s,
    availableTime: normalizeTime(s.availableTime),
    status: taken(s) || s.status === "Booked" ? "Booked" : "Available",
  }));
}
let lastId = 0;
export function nextId() {
  lastId = Math.max(Date.now() * 1000, lastId + 1);
  return lastId;
}
export function notify(
  user: Account,
  title: string,
  message: string,
  type = "appointment",
) {
  store().data.notifications.push({
    id: nextId(),
    patientId: String(user.id),
    patient: user.name,
    title,
    message,
    type,
    date: isoToJalali(todayIso()),
    createdAt: Date.now(),
  });
}
export function userRows() {
  return store().accounts.map((a) => ({
    id: String(a.id),
    name: a.name,
    email: a.email,
    phone: a.phone || "",
    role:
      a.role === "patient" ? "بیمار" : a.role === "doctor" ? "پزشک" : "مدیر",
    createdAt: a.createdAt || 0,
  }));
}
export function renameAccount(user: Account, changes: Partial<Account>) {
  const db = store(),
    oldName = user.name,
    oldEmail = user.email;
  Object.assign(user, changes);
  for (const rows of [db.appointments, db.schedules, ...Object.values(db.data)])
    for (const row of rows) {
      if ("message" in row && typeof row.message === "string")
        row.message = row.message.replaceAll(oldName, user.name);
      if (
        "patient" in row &&
        row.patient === oldName &&
        user.role === "patient"
      )
        row.patient = user.name;
      if ("doctor" in row && row.doctor === oldName && user.role === "doctor")
        row.doctor = user.name;
      if (
        "name" in row &&
        row.name === oldName &&
        "email" in row &&
        row.email === oldEmail
      ) {
        row.name = user.name;
        row.email = user.email;
        row.phone = user.phone || "";
        if (user.speciality) row.speciality = user.speciality;
      }
    }
}
