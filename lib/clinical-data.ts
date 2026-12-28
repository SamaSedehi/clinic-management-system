import { cacheRows } from "./client-data";
import { type Row } from "./seed";

export async function saveClinicalRow(key: string, row: Row) {
  const response = await fetch("/api/data", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, rows: [row] }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "ثبت اطلاعات انجام نشد.");
  cacheRows(key, data.rows);
}
