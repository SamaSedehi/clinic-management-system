// اعتبارسنجی یکپارچهٔ تصاویر پروفایل در تمام مسیرهای ثبت و ویرایش.
export function isValidPhotoDataUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2_800_000) return false;
  const match = value.match(
    /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/,
  );
  if (!match) return false;
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length === 0 || bytes.length > 2 * 1024 * 1024) return false;
  if (match[1] === "png")
    return bytes.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    );
  if (match[1] === "jpeg")
    return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  return (
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  );
}
