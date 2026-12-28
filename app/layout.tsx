import type { Metadata } from "next";
import "./style.css";
export const metadata: Metadata = {
  title: "سیستم مدیریت کلینیک",
  description: "مدیریت نوبت، پزشکان و بیماران",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <link rel="stylesheet" href="/vendor/bootstrap.rtl.min.css" />
        <link rel="stylesheet" href="/vendor/bootstrap-icons.min.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
