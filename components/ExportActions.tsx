"use client";

type ExportActionsProps = {
  title: string;
  columns: string[];
  rows: string[][];
};

function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeCell(value: string) {
  // جلوگیری از تفسیر مقادیر ورودی به‌عنوان فرمول در Excel
  return /^[=+@-]/.test(value) ? "'" + value : value;
}

export function ExportActions({ title, columns, rows }: ExportActionsProps) {
  function exportExcel() {
    const table = `
      <table border="1" dir="rtl">
        <thead><tr>${columns.map((cell) => `<th>${escapeHtml(cell)}</th>`).join("")}</tr></thead>
        <tbody>${rows
          .map(
            (row) =>
              `<tr>${row.map((cell) => `<td>${escapeHtml(safeCell(cell))}</td>`).join("")}</tr>`,
          )
          .join("")}</tbody>
      </table>`;
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head><body dir="rtl"><h2>${escapeHtml(title)}</h2>${table}</body></html>`;
    const blob = new Blob(["\ufeff", html], {
      type: "application/vnd.ms-excel;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${title.replace(/[^\p{L}\p{N}-]+/gu, "-")}.xls`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function printPdf() {
    const popup = window.open("", "_blank");
    if (!popup) {
      window.alert("برای تهیه PDF اجازه باز شدن پنجره چاپ را در مرورگر فعال کنید.");
      return;
    }
    const table = `
      <table>
        <thead><tr>${columns.map((cell) => `<th>${escapeHtml(cell)}</th>`).join("")}</tr></thead>
        <tbody>${rows
          .map(
            (row) =>
              `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`,
          )
          .join("")}</tbody>
      </table>`;
    popup.document.open();
    popup.document.write(`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
      body{font-family:Tahoma,Arial,sans-serif;padding:24px;color:#222}
      h2{font-size:18px;margin-bottom:20px}
      table{border-collapse:collapse;width:100%;font-size:12px}
      th,td{border:1px solid #aaa;padding:8px;text-align:right}
      th{background:#eee}
      @page{size:auto;margin:15mm}
    </style></head><body><h2>${escapeHtml(title)}</h2>${table}</body></html>`);
    popup.document.close();
    popup.focus();
    window.setTimeout(() => {
      try {
        popup.print();
      } catch {}
    }, 500);
  }

  return (
    <div className="d-flex flex-wrap gap-2 mb-3 no-print">
      <button
        type="button"
        className="btn btn-outline-success btn-sm"
        onClick={exportExcel}
        disabled={rows.length === 0}
      >
        <i className="bi bi-file-earmark-excel ms-1" />
        خروجی Excel
      </button>
      <button
        type="button"
        className="btn btn-outline-danger btn-sm"
        onClick={printPdf}
        disabled={rows.length === 0}
      >
        <i className="bi bi-file-earmark-pdf ms-1" />
        ذخیره PDF
      </button>
    </div>
  );
}
