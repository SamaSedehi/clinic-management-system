import { randomUUID } from "node:crypto";
import { latinDigits } from "../../../lib/calendar";
import {
  currentUser,
  normalizePhone,
  publicAccount,
  renameAccount,
  sessionResponse,
  store,
  userRows,
} from "../../../lib/demo-store";
import type { Account } from "../../../lib/seed";
import { isValidPhotoDataUrl } from "../../../lib/photo";
import { readRequestBody } from "../../../lib/server-request";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const user = currentUser(request);
  return user
    ? Response.json({ user: publicAccount(user) })
    : Response.json({ error: "لطفاً دوباره وارد شوید." }, { status: 401 });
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
  if (b.action === "logout") {
    const token = request.headers
      .get("cookie")
      ?.match(/clinic-token=([^;]+)/)?.[1];
    if (token) db.sessions.delete(token);
    return Response.json(
      { ok: true },
      {
        headers: {
          "Set-Cookie":
            "clinic-token=; Max-Age=0; HttpOnly; Path=/; SameSite=Lax",
        },
      },
    );
  }
  if (b.action === "login") {
    const login = String(b.identifier || "")
        .trim()
        .toLowerCase(),
      phone = normalizePhone(login);
    const user = db.accounts.find(
      (a) =>
        (a.email.toLowerCase() === login ||
          (a.phone && normalizePhone(a.phone) === phone)) &&
        a.password === String(b.password),
    );
    return user
      ? sessionResponse(user)
      : error("ایمیل، شماره موبایل یا رمز عبور اشتباه است.", 401);
  }
  if (b.action === "register" || b.action === "create") {
    if (b.action === "create" && me?.role !== "admin")
      return error("دسترسی مجاز نیست.", 403);
    const email = String(b.email || "")
        .trim()
        .toLowerCase(),
      phone = normalizePhone(b.phone),
      name = String(b.name || "").trim(),
      password = String(b.password || "");
    if (
      !name ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      !/^09\d{9}$/.test(phone) ||
      password.length < 6
    )
      return error(
        "نام، ایمیل معتبر، شماره موبایل ۱۱ رقمی و رمز حداقل ۶ کاراکتری وارد کنید.",
      );
    if (
      db.accounts.some(
        (a) =>
          a.email.toLowerCase() === email || normalizePhone(a.phone) === phone,
      )
    )
      return error("این ایمیل یا شماره موبایل قبلاً ثبت شده است.");
    const role =
      b.action === "create" && b.role === "doctor" ? "doctor" : "patient";
    const photo = isValidPhotoDataUrl(b.photo) ? b.photo : undefined;
    if (b.photo && !photo)
      return error("عکس PNG، JPG یا WebP با حجم حداکثر ۲ مگابایت انتخاب کنید.");
    const user: Account = {
      id: randomUUID(),
      email,
      phone,
      name,
      password,
      role,
      createdAt: Date.now(),
      address: String(b.address || ""),
      nationalCode: latinDigits(String(b.nationalCode || "")),
      bloodType: String(b.bloodType || ""),
      allergy: String(b.allergy || ""),
      speciality: role === "doctor" ? String(b.speciality || "عمومی") : "",
      doctorAbout: role === "doctor" ? String(b.doctorAbout || "") : "",
      floor: role === "doctor" ? String(b.floor || "") : "",
      unit: role === "doctor" ? String(b.unit || "") : "",
      ...(photo ? { photo } : {}),
    };
    if (
      role === "doctor" &&
      db.accounts.some((a) => a.role === "doctor" && a.name === name)
    )
      return error("پزشک دیگری با این نام ثبت شده است.");
    db.accounts.push(user);
    if (role === "doctor")
      db.data.doctors.push({
        id: String(user.id),
        name,
        email,
        phone,
        speciality: user.speciality || "عمومی",
        doctorAbout: user.doctorAbout || "",
        floor: user.floor || "",
        unit: user.unit || "",
        ...(user.photo ? { photo: user.photo } : {}),
        availableDays: "—",
        availableTimes: "—",
        fee: 0,
        rating: 0,
        ratingCount: 0,
      });
    return Response.json({ user: publicAccount(user), users: userRows() });
  }
  if (!me) return error("لطفاً وارد شوید.", 401);
  if (b.action === "photo" || b.action === "admin-photo") {
    const isAdminUpdate = b.action === "admin-photo";
    if (isAdminUpdate && me.role !== "admin")
      return error("دسترسی مجاز نیست.", 403);
    if (!isAdminUpdate && !["patient", "doctor"].includes(me.role))
      return error("دسترسی مجاز نیست.", 403);
    const target = isAdminUpdate
      ? db.accounts.find((a) => a.role === "doctor" && String(a.id) === String(b.id))
      : me;
    if (!target) return error("حساب پزشک پیدا نشد.", 404);
    if (!isValidPhotoDataUrl(b.photo))
      return error("عکس PNG، JPG یا WebP با حجم حداکثر ۲ مگابایت انتخاب کنید.");
    target.photo = b.photo;
    if (target.role === "doctor") {
      const doctor = db.data.doctors.find(
        (d) => String(d.id) === String(target.id) || d.email === target.email,
      );
      if (doctor) doctor.photo = b.photo;
    }
    return Response.json({ user: publicAccount(target) });
  }
  if (["admin-update", "delete"].includes(b.action) && me.role !== "admin") {
    return error("دسترسی مجاز نیست.", 403);
  }
  let target = me;
  if (b.action === "admin-update" || b.action === "delete") {
    const found = b.id
      ? db.accounts.find((a) => a.id === b.id)
      : db.accounts.find((a) => a.email === b.email);
    if (!found) return error("حساب پیدا نشد.", 404);
    target = found;
  }
  if (!target) return error("حساب پیدا نشد.", 404);
  if (target !== me && me.role !== "admin")
    return error("دسترسی مجاز نیست.", 403);
  if (b.action === "delete") {
    if (me.role !== "admin" || target.role !== "patient")
      return error("فقط حذف بیمار مجاز است.", 403);
    db.accounts = db.accounts.filter((a) => a !== target);
    return Response.json({ users: userRows() });
  }
  if (b.action !== "profile" && b.action !== "admin-update")
    return error("درخواست نامعتبر است.");
  const email = String(b.email || target.email)
      .trim()
      .toLowerCase(),
    phone = normalizePhone(b.phone ?? target.phone),
    name = String(b.name || "").trim();
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || !/^09\d{9}$/.test(phone))
    return error("نام، ایمیل معتبر و شماره موبایل ۱۱ رقمی الزامی است.");
  if (
    db.accounts.some(
      (a) =>
        a.id !== target.id &&
        (a.email.toLowerCase() === email || normalizePhone(a.phone) === phone),
    )
  )
    return error("ایمیل یا شماره موبایل متعلق به حساب دیگری است.");
  if (b.password && String(b.password).length < 6)
    return error("رمز عبور باید حداقل ۶ کاراکتر باشد.");
  if (
    target.role === "doctor" &&
    db.accounts.some(
      (a) => a.id !== target.id && a.role === "doctor" && a.name === name,
    )
  )
    return error("پزشک دیگری با این نام ثبت شده است.");
  renameAccount(target, {
    name,
    email,
    phone,
    address: String(b.address ?? target.address ?? ""),
    nationalCode: String(b.nationalCode ?? target.nationalCode ?? ""),
    bloodType: String(b.bloodType ?? target.bloodType ?? ""),
    allergy: String(b.allergy ?? target.allergy ?? ""),
    ...(target.role === "doctor"
      ? {
          speciality: String(b.speciality ?? target.speciality ?? "عمومی"),
          doctorAbout: String(b.doctorAbout ?? target.doctorAbout ?? ""),
          floor: String(b.floor ?? target.floor ?? ""),
          unit: String(b.unit ?? target.unit ?? ""),
        }
      : {}),
    ...(b.password ? { password: String(b.password) } : {}),
  });
  if (target.role === "doctor") {
    const doctorRow = db.data.doctors.find(
      (row) => String(row.id) === String(target.id) || row.email === target.email,
    );
    if (doctorRow)
      Object.assign(doctorRow, {
        name: target.name,
        email: target.email,
        phone: target.phone || "",
        speciality: target.speciality || "عمومی",
        doctorAbout: target.doctorAbout || "",
        floor: target.floor || "",
        unit: target.unit || "",
      });
  }
  return Response.json({ user: publicAccount(target), users: userRows() });
}
