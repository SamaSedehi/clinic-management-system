"use client";
// داده را از API می‌خواند؛ ذخیرهٔ موفق را در state و حافظهٔ مرورگر قرار می‌دهد.
import { useEffect, useRef, useState } from "react";
import { cacheRows, read, write } from "../lib/client-data";
import { postJson, requestJson } from "../lib/http";
import { type Row } from "../lib/seed";

export function useRows(key: string) {
  const [rows, setRows] = useState<Row[]>([]);
  // پاسخ قدیمی خواندن، نباید نتیجهٔ یک ذخیرهٔ جدید را برگرداند.
  const revision = useRef(0);
  useEffect(() => {
    let active = true;
    setRows(read(key));
    const url =
      key === "schedules" || key === "appointments"
        ? "/api/" + key
        : "/api/data?key=" + key;
    async function refresh() {
      const version = revision.current;
      try {
        const data = await requestJson(url, { cache: "no-store" });
        const next = data[key] || data.rows;
        if (active && version === revision.current && Array.isArray(next))
          cacheRows(key, next);
      } catch {
        // قطع موقت شبکه، آخرین دادهٔ خوانده‌شده را حذف نمی‌کند.
      }
    }
    const update = (e: Event) => {
      if ((e as CustomEvent).detail === key) setRows(read(key));
    };
    window.addEventListener("clinic-data", update);
    refresh();
    const timer = setInterval(refresh, 5000);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("clinic-data", update);
    };
  }, [key]);
  async function save(next: Row[]) {
    revision.current += 1;
    try {
      let saved: Row[];
      if (key === "schedules") {
        const data = await postJson("/api/schedules", { schedules: next });
        saved = data.schedules;
        cacheRows(key, saved);
      } else {
        saved = await write(key, next);
      }
      setRows(saved);
      return saved;
    } finally {
      revision.current += 1;
    }
  }
  return [rows, save] as const;
}
