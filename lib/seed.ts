import { createScheduleSeed } from "./schedule-seed";
export type Role = "admin" | "doctor" | "patient";
export type Row = Record<string, string | number | boolean>;
export type Account = {
  email: string;
  password: string;
  name: string;
  role: Role;
  phone?: string;
  speciality?: string;
  doctorAbout?: string;
  floor?: string;
  unit?: string;
  id?: string;
  createdAt?: number;
  address?: string;
  nationalCode?: string;
  bloodType?: string;
  allergy?: string;
  photo?: string;
};
export const accounts: Account[] = [
  {
    email: "admin@clinic.ir",
    password: "123456",
    name: "مدیر سیستم",
    role: "admin",
  },
  {
    email: "doctor@clinic.ir",
    password: "123456",
    name: "دکتر رحیم رحیمی",
    role: "doctor",
  },
  {
    email: "mohammadi@clinic.ir",
    password: "123456",
    name: "دکتر اصغر محمدی",
    role: "doctor",
  },
  {
    email: "ahmadpour@clinic.ir",
    password: "123456",
    name: "دکتر احمد احمدپور",
    role: "doctor",
  },
  {
    email: "nobari@clinic.ir",
    password: "123456",
    name: "دکتر رضا نوبری",
    role: "doctor",
  },
  {
    email: "naderi@clinic.ir",
    password: "123456",
    name: "دکتر نادری",
    role: "doctor",
  },
  {
    email: "salami@clinic.ir",
    password: "123456",
    name: "دکتر سلامی",
    role: "doctor",
  },
  {
    email: "patient@clinic.ir",
    password: "123456",
    name: "بیمار نمونه",
    role: "patient",
  },
];
// Names below are the complete doctor roster recoverable from the SQL repair script in the uploaded project.
// The script does not contain the four doctors' specialty, schedule, or rating data.
const doctorsSeed: Row[] = [
  {
    id: 8,
    name: "دکتر رحیم رحیمی",
    email: "doctor@clinic.ir",
    phone: "—",
    speciality: "قلب و عروق",
    availableDays: "شنبه، دوشنبه، چهارشنبه",
    availableTimes: "09:00، 11:00، 14:00، 16:00",
    fee: 350000,
    rating: 4.8,
    ratingCount: 24,
  },
  {
    id: 12,
    name: "دکتر اصغر محمدی",
    email: "mohammadi@clinic.ir",
    phone: "—",
    speciality: "داخلی",
    availableDays: "یکشنبه، سه‌شنبه",
    availableTimes: "09:30، 11:30، 13:00",
    fee: 300000,
    rating: 4.7,
    ratingCount: 18,
  },
  {
    id: 13,
    name: "دکتر احمد احمدپور",
    email: "ahmadpour@clinic.ir",
    phone: "—",
    speciality: "ارتوپدی",
    availableDays: "دوشنبه، پنجشنبه",
    availableTimes: "10:00، 12:00، 15:00",
    fee: 400000,
    rating: 4.9,
    ratingCount: 31,
  },
  {
    id: 7,
    name: "دکتر رضا نوبری",
    email: "nobari@clinic.ir",
    phone: "—",
    speciality: "کودکان",
    availableDays: "شنبه، چهارشنبه",
    availableTimes: "16:00، 17:00، 18:00",
    fee: 320000,
    rating: 4.6,
    ratingCount: 15,
  },
  {
    id: 5,
    name: "دکتر نادری",
    email: "naderi@clinic.ir",
    phone: "—",
    speciality: "عمومی",
    availableDays: "یکشنبه، سه‌شنبه",
    availableTimes: "10:00، 12:00، 14:00",
    fee: 0,
    rating: 0,
    ratingCount: 0,
  },
  {
    id: 11,
    name: "دکتر سلامی",
    email: "salami@clinic.ir",
    phone: "—",
    speciality: "عمومی",
    availableDays: "دوشنبه، جمعه",
    availableTimes: "14:00، 16:00، 18:00",
    fee: 0,
    rating: 0,
    ratingCount: 0,
  },
];
export const seed: Record<string, Row[]> = {
  users: [
    {
      id: 1,
      name: "مدیر سیستم",
      email: "admin@clinic.ir",
      role: "مدیر",
      phone: "—",
    },
    { id: 8, name: "دکتر رحیم رحیمی", email: "—", role: "پزشک", phone: "—" },
    { id: 12, name: "دکتر اصغر محمدی", email: "—", role: "پزشک", phone: "—" },
    { id: 13, name: "دکتر احمد احمدپور", email: "—", role: "پزشک", phone: "—" },
    { id: 7, name: "دکتر رضا نوبری", email: "—", role: "پزشک", phone: "—" },
    { id: 5, name: "دکتر نادری", email: "—", role: "پزشک", phone: "—" },
    { id: 11, name: "دکتر سلامی", email: "—", role: "پزشک", phone: "—" },
    {
      id: 2,
      name: "بیمار نمونه",
      email: "patient@clinic.ir",
      role: "بیمار",
      phone: "—",
    },
  ],
  doctors: doctorsSeed,
  appointments: [
    {
      id: 1001,
      patient: "بیمار نمونه",
      doctor: "دکتر رحیم رحیمی",
      date: "۱۴۰۵/۰۷/۱۲",
      time: "۱۰:۳۰",
      status: "Pending",
      priority: "Normal",
      notes: "پیگیری دوره‌ای",
    },
    {
      id: 1002,
      patient: "بیمار نمونه",
      doctor: "دکتر اصغر محمدی",
      date: "۱۴۰۵/۰۷/۱۴",
      time: "۱۲:۰۰",
      status: "Pending",
      priority: "Emergency",
      notes: "درد شدید",
    },
    {
      id: 1003,
      patient: "بیمار نمونه",
      doctor: "دکتر احمد احمدپور",
      date: "۱۴۰۵/۰۷/۰۸",
      time: "۱۶:۰۰",
      status: "Completed",
      priority: "Normal",
      notes: "معاینه",
    },
  ],
  payments: [
    {
      id: 5001,
      appointmentId: 1001,
      patient: "بیمار نمونه",
      doctor: "دکتر رحیم رحیمی",
      appointmentDate: "۱۴۰۵/۰۷/۱۲",
      appointmentTime: "۱۰:۳۰",
      amount: 0,
      method: "Card",
      date: "۱۴۰۵/۰۷/۰۳",
      status: "Paid",
    },
    {
      id: 5002,
      appointmentId: 1002,
      patient: "بیمار نمونه",
      doctor: "دکتر اصغر محمدی",
      appointmentDate: "۱۴۰۵/۰۷/۱۴",
      appointmentTime: "۱۲:۰۰",
      amount: 0,
      method: "Cash",
      date: "۱۴۰۵/۰۷/۰۳",
      status: "Pending",
    },
  ],
  records: [
    {
      id: 1,
      patient: "بیمار نمونه",
      doctor: "دکتر رحیم رحیمی",
      date: "۱۴۰۵/۰۶/۲۸",
      diagnosis: "فشار خون",
      treatments: "کنترل منظم فشار خون و رعایت رژیم غذایی",
      notes: "وضعیت عمومی پایدار است.",
    },
  ],
  prescriptions: [
    {
      id: 1,
      patient: "بیمار نمونه",
      doctor: "دکتر رحیم رحیمی",
      date: "۱۴۰۵/۰۶/۲۸",
      medicines: "داروی تجویزشده",
      dosage: "طبق دستور پزشک",
    },
  ],
  schedules: createScheduleSeed(),
  notifications: [
    {
      id: 1,
      title: "یادآوری نوبت",
      message:
        "نوبت شما با دکتر رحیم رحیمی در تاریخ ۱۴۰۵/۰۷/۱۲ ساعت ۱۰:۳۰ ثبت شده است.",
      date: "امروز",
      type: "نوبت",
    },
  ],
  ratings: [],
};

accounts.forEach((a, i) => {
  a.id = "account-" + i;
  a.phone = "091200000" + String(i + 1).padStart(2, "0");
  a.createdAt = 0;
  if (a.role === "doctor") {
    const d = doctorsSeed.find((d) => d.email === a.email);
    a.speciality = String(d?.speciality || "عمومی");
    if (d) d.phone = a.phone;
  }
});
