import { type Role } from "./seed";

export const roles: Record<Role, string> = {
  admin: "مدیر",
  doctor: "پزشک",
  patient: "بیمار",
};

export const nav: Record<Role, { key: string; label: string; icon: string }[]> =
  {
    admin: [
      { key: "dashboard", label: "داشبورد", icon: "speedometer2" },
      { key: "users", label: "مدیریت بیماران", icon: "people" },
      { key: "doctors", label: "مدیریت پزشکان", icon: "person-badge" },
      { key: "appointments", label: "همه نوبت‌ها", icon: "calendar3-week" },
      { key: "payments", label: "مدیریت پرداخت‌ها", icon: "cash-coin" },
      { key: "settings", label: "تنظیمات سایت", icon: "gear" },
    ],
    doctor: [
      { key: "dashboard", label: "داشبورد", icon: "speedometer2" },
      { key: "appointment", label: "نوبت‌ها", icon: "calendar-check" },
      { key: "addSchedule", label: "زمان‌بندی", icon: "calendar-week" },
      {
        key: "addMedicalRecord",
        label: "پرونده پزشکی",
        icon: "clipboard2-pulse",
      },
      { key: "addPrescription", label: "نسخه‌نویسی", icon: "capsule" },
      { key: "incomeDetail", label: "درآمد", icon: "cash-stack" },
    ],
    patient: [
      { key: "dashboard", label: "داشبورد", icon: "speedometer2" },
      { key: "bookAppointment", label: "رزرو نوبت", icon: "calendar-plus" },
      { key: "myAppointment", label: "نوبت‌های من", icon: "calendar-check" },
      { key: "browseDoctors", label: "پزشکان", icon: "heart-pulse" },
      {
        key: "medicalRecords",
        label: "پرونده پزشکی",
        icon: "clipboard2-pulse",
      },
      { key: "prescriptions", label: "نسخه‌ها", icon: "capsule" },
      { key: "paymentHistory", label: "تاریخچه پرداخت", icon: "credit-card" },
      { key: "notifications", label: "اعلان‌ها", icon: "bell" },
    ],
  };

export const days = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];

export function goPath(role: Role, key: string) {
  return "/" + role + (key === "dashboard" ? "" : "/" + key);
}
