"use client";
// فقط بیمارانی را می‌گیرد که از همین پزشک نوبت گرفته‌اند.
import { useEffect, useState } from "react";
import { requestJson } from "../lib/http";
import type { Row } from "../lib/seed";

export function useDoctorPatients(enabled: boolean) {
  const [patients, setPatients] = useState<Row[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    async function refresh() {
      try {
        const data = await requestJson("/api/data?key=doctorPatients", {
          cache: "no-store",
        });
        if (active) {
          setPatients(data.rows);
          setError("");
        }
      } catch (error) {
        if (active)
          setError(
            error instanceof Error
              ? error.message
              : "دریافت فهرست بیماران انجام نشد.",
          );
      } finally {
        if (active) setLoading(false);
      }
    }
    refresh();
    const timer = setInterval(refresh, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [enabled]);
  return { patients, loading, error };
}
