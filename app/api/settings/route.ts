import { currentUser, store } from "../../../lib/demo-store";
import { readRequestBody } from "../../../lib/server-request";
export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json({ settings: store().settings });
}
export async function POST(request: Request) {
  const parsedBody = await readRequestBody(request);
  if (!parsedBody)
    return Response.json(
      { error: "بدنهٔ درخواست معتبر نیست." },
      { status: 400 },
    );

  if (currentUser(request)?.role !== "admin")
    return Response.json({ error: "دسترسی مجاز نیست." }, { status: 403 });
  const b = parsedBody;
  const settings = {
    clinicName: String(b.clinicName || "نوبت‌دهی آنلاین"),
    clinicPhone: String(b.clinicPhone || ""),
    clinicAddr: String(b.clinicAddr || ""),
    clinicColor: /^#[0-9a-f]{6}$/i.test(b.clinicColor)
      ? b.clinicColor
      : "#438f62",
  };
  store().settings = settings;
  return Response.json({ settings });
}
