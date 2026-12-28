// یک راه مشترک برای خواندن پاسخ سرور و نمایش خطای قابل‌فهم.
export async function requestJson(url: string, options: RequestInit = {}) {
  let response: Response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new Error("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("پاسخ سرور معتبر نیست. دوباره تلاش کنید.");
  }
  if (!response.ok) {
    throw new Error(data.error || "انجام درخواست ممکن نشد.");
  }
  return data;
}

export function postJson(url: string, body: unknown) {
  return requestJson(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
