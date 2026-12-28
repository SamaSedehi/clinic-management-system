// JSON خراب یا بدنهٔ خالی نباید باعث خطای ۵۰۰ شود.
export async function readRequestBody(request: Request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return null;
    return body;
  } catch {
    return null;
  }
}
