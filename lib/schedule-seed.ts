import { upcomingIsoDates } from "./calendar";
const weekly = [
  {
    id: 8,
    name: "دکتر رحیم رحیمی",
    days: ["شنبه", "دوشنبه", "چهارشنبه"],
    times: ["09:00", "11:00", "14:00", "16:00"],
  },
  {
    id: 12,
    name: "دکتر اصغر محمدی",
    days: ["یکشنبه", "سه‌شنبه"],
    times: ["09:30", "11:30", "13:00"],
  },
  {
    id: 13,
    name: "دکتر احمد احمدپور",
    days: ["دوشنبه", "پنجشنبه"],
    times: ["10:00", "12:00", "15:00"],
  },
  {
    id: 7,
    name: "دکتر رضا نوبری",
    days: ["شنبه", "چهارشنبه"],
    times: ["16:00", "17:00", "18:00"],
  },
  {
    id: 5,
    name: "دکتر نادری",
    days: ["یکشنبه", "سه‌شنبه"],
    times: ["10:00", "12:00", "14:00"],
  },
  {
    id: 11,
    name: "دکتر سلامی",
    days: ["دوشنبه", "جمعه"],
    times: ["14:00", "16:00", "18:00"],
  },
];
export type ScheduleSlot = {
  id: string | number;
  doctor: string;
  availableDate: string;
  availableTime: string;
  status: string;
};
export function createScheduleSeed(): ScheduleSlot[] {
  return weekly.flatMap((d) =>
    d.days.flatMap((day) =>
      upcomingIsoDates(day, 4).flatMap((date) =>
        d.times.map((time) => ({
          id: `seed-${d.id}-${date}-${time}`,
          doctor: d.name,
          availableDate: date,
          availableTime: time,
          status: "Available",
        })),
      ),
    ),
  );
}
