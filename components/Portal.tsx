"use client";
// پنل مشترک: حساب را بررسی می‌کند و صفحهٔ انتخاب‌شده را نشان می‌دهد.
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { applyTheme, cacheRows } from "../lib/client-data";
import { requestJson } from "../lib/http";
import { goPath, nav } from "../lib/navigation";
import { type Account, type Role } from "../lib/seed";
import { ProfileMenu, ProfilePage } from "./Profile";
import { PendingRatingPrompt } from "./PendingRatingPrompt";
import { Title } from "./common";
import { AddDoctor } from "./pages/AddDoctor";
import { Appointments } from "./pages/Appointments";
import { CreateAppointment } from "./pages/CreateAppointment";
import { Dashboard } from "./pages/Dashboard";
import { DoctorBooking } from "./pages/DoctorBooking";
import { Doctors } from "./pages/Doctors";
import { Login } from "./pages/Login";
import { MedicalRecords } from "./pages/MedicalRecords";
import { Notifications } from "./pages/Notifications";
import { Payment } from "./pages/Payment";
import { Payments } from "./pages/Payments";
import { Prescriptions } from "./pages/Prescriptions";
import { Schedule } from "./pages/Schedule";
import { Settings } from "./pages/Settings";
import { Users } from "./pages/Users";

export default function RoutePage() {
  const params = useParams<{ slug: string[] }>(),
    router = useRouter();
  const slug = params?.slug || [],
    first = slug[0] || "",
    section = slug[1] || "dashboard",
    isAuth = first === "login" || first === "register";
  const role = (
    ["admin", "doctor", "patient"].includes(first) ? first : "patient"
  ) as Role;
  const [user, setUser] = useState<Account | null>(null),
    [ready, setReady] = useState(false),
    [menu, setMenu] = useState(false),
    [headerSearch, setHeaderSearch] = useState("");
  useEffect(() => {
    if (isAuth) {
      setReady(true);
      return;
    }
    let active = true;
    setReady(false);
    Promise.all([
      fetch("/api/account").then((r) => r.json()),
      fetch("/api/settings").then((r) => r.json()),
    ])
      .then(async ([data, settings]) => {
        if (!active) return;
        if (!data.user) {
          router.replace("/login");
          return;
        }
        localStorage.setItem("clinic-session", JSON.stringify(data.user));
        if (settings.settings) {
          localStorage.setItem(
            "clinic-settings",
            JSON.stringify(settings.settings),
          );
          applyTheme();
        }
        if (data.user.role !== role) {
          router.replace("/" + data.user.role);
          return;
        }
        setUser(data.user);
        await Promise.all(
          ["doctors", "users", "payments", "notifications", "appointments", "ratings"].map(async (key) => {
            const endpoint =
              key === "appointments"
                ? "/api/appointments"
                : "/api/data?key=" + key;
            const result = await fetch(endpoint).then((r) => r.json());
            const rows = result[key] || result.rows;
            if (active && Array.isArray(rows)) cacheRows(key, rows);
          }),
        );
        if (active) setReady(true);
      })
      .catch(() => {
        if (active) router.replace("/login");
      });
    return () => {
      active = false;
    };
  }, [role, isAuth, router]);
  useEffect(() => {
    const update = (event: Event) =>
      setUser((event as CustomEvent<Account>).detail);
    window.addEventListener("clinic-profile", update);
    return () => window.removeEventListener("clinic-profile", update);
  }, []);
  if (isAuth) return <Login register={first === "register"} />;
  if (!ready || !user)
    return <div className="loading-screen">در حال بارگذاری حساب…</div>;
  const navigate = (key: string) => {
    setMenu(false);
    router.push(
      goPath(role, key.split("?")[0]) +
        (key.includes("?") ? "?" + key.split("?")[1] : ""),
    );
  };
  const logout = async () => {
    try {
      await requestJson("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "خروج انجام نشد.");
      return;
    }
    localStorage.removeItem("clinic-session");
    router.push("/login");
  };
  // هر بخش فقط در پنل مربوط به خودش باز می‌شود.
  function renderPage() {
    const allowed = nav[role].map((item) => item.key);
    allowed.push("profile");
    if (role === "admin") allowed.push("addDoctor");
    if (role === "patient") allowed.push("payment", "createAppointment");
    if (
      !allowed.includes(section) ||
      slug.length > 2 ||
      !["admin", "doctor", "patient"].includes(first)
    ) {
      return <Title icon="exclamation-circle">این بخش پیدا نشد</Title>;
    }
    switch (section) {
      case "profile":
        return <ProfilePage user={user!} />;
      case "dashboard":
        return <Dashboard role={role} onNavigate={navigate} />;
      case "addDoctor":
        return <AddDoctor onDone={() => navigate("doctors")} />;
      case "doctors":
        return <Doctors onNavigate={navigate} />;
      case "users":
        return <Users />;
      case "appointments":
      case "appointment":
      case "myAppointment":
        return <Appointments role={role} />;
      case "payment":
        return <Payment onNavigate={navigate} />;
      case "payments":
      case "paymentHistory":
      case "incomeDetail":
        return <Payments role={role} />;
      case "bookAppointment":
      case "browseDoctors":
        return <DoctorBooking onNavigate={navigate} />;
      case "createAppointment":
        return <CreateAppointment onNavigate={navigate} />;
      case "addSchedule":
        return <Schedule />;
      case "addMedicalRecord":
      case "medicalRecords":
        return <MedicalRecords role={role} />;
      case "addPrescription":
      case "prescriptions":
        return <Prescriptions role={role} />;
      case "notifications":
        return <Notifications />;
      case "settings":
        return <Settings />;
      default:
        return <Title icon="exclamation-circle">این بخش پیدا نشد</Title>;
    }
  }
  return (
    <div className="app-frame">
      <aside className={`portal-sidebar ${menu ? "is-open" : ""}`}>
        <ProfileMenu user={user} />
        <nav className="side-navigation" aria-label="منوی پنل">
          {nav[role].map((x) => (
            <button
              key={x.key}
              className={section === x.key ? "active" : ""}
              onClick={() => navigate(x.key)}
            >
              <i className={`bi bi-${x.icon}`} />
              <span>{x.label}</span>
            </button>
          ))}
        </nav>
        <button className="sidebar-logout" onClick={logout}>
          <i className="bi bi-box-arrow-right" />
          خروج از حساب
        </button>
      </aside>
      {menu && (
        <button
          className="sidebar-scrim"
          onClick={() => setMenu(false)}
          aria-label="بستن منو"
        />
      )}
      <div className="app-main">
        <header className="portal-topbar">
          <button
            className="mobile-menu"
            onClick={() => setMenu(!menu)}
            aria-label="نمایش منو"
          >
            <i className="bi bi-list" />
          </button>
          <Link href={"/" + role} className="clinic-brand">
            <span>♡</span>نوبت‌دهی آنلاین
          </Link>
          {role !== "doctor" ? (
            <form
              className="topbar-search"
              onSubmit={(e) => {
                e.preventDefault();
                localStorage.setItem("clinic-search", headerSearch);
                window.dispatchEvent(
                  new CustomEvent("clinic-search", { detail: headerSearch }),
                );
                navigate(role === "admin" ? "doctors" : "browseDoctors");
              }}
            >
              <input
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                aria-label="جستجوی پزشک یا تخصص"
                placeholder="جستجوی پزشک، تخصص یا نام درمان…"
              />
              <button aria-label="جستجو">
                <i className="bi bi-search" />
              </button>
            </form>
          ) : (
            <span className="topbar-caption">مراقب سلامتی شما هستیم</span>
          )}
          <div className="topbar-tools">
            <button
              type="button"
              className="topbar-logout"
              onClick={logout}
              title="خروج از حساب"
              aria-label="خروج از حساب"
            >
              <i className="bi bi-box-arrow-right" />
              <span>خروج از حساب</span>
            </button>
            <button
              title="اطلاعات حساب"
              aria-label="اطلاعات حساب"
              onClick={() => navigate("profile")}
            >
              <i className="bi bi-person-circle" />
            </button>
            {role === "patient" && (
              <button
                aria-label="اعلان‌ها"
                onClick={() => navigate("notifications")}
              >
                <i className="bi bi-bell" />
              </button>
            )}
          </div>
        </header>
        <main className="portal-content">{renderPage()}</main>
        {role === "patient" && <PendingRatingPrompt />}
        <footer>© سیستم مدیریت کلینیک</footer>
      </div>
    </div>
  );
}
