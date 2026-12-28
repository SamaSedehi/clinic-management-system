import Link from "next/link";
export default function NotFound() {
  return (
    <main className="welcome-screen">
      <div className="welcome-content">
        <h1>صفحه پیدا نشد</h1>
        <Link className="btn btn-light" href="/">
          بازگشت به خانه
        </Link>
      </div>
    </main>
  );
}
