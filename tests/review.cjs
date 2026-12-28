// آزمون تغییرات بازبینی، روی یک سرور جدا و بدون تغییر دادهٔ برنامهٔ در حال اجرا.
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const path = require("node:path");
const cwd = path.resolve(__dirname, "..");
const port = Number(process.env.CLINIC_REVIEW_PORT || 3200);
const base = "http://127.0.0.1:" + port;
const server = spawn(
  process.execPath,
  [
    path.join(cwd, "node_modules/next/dist/bin/next"),
    "start",
    "--hostname",
    "127.0.0.1",
    "--port",
    String(port),
  ],
  { cwd, stdio: ["ignore", "pipe", "pipe"] },
);
let logs = "";
server.stdout.on("data", (data) => (logs += data));
server.stderr.on("data", (data) => (logs += data));

function client() {
  let cookie = "";
  return async function request(url, body, raw = false) {
    const response = await fetch(base + url, {
      method: body === undefined ? "GET" : "POST",
      headers: { "Content-Type": "application/json", cookie },
      ...(body === undefined
        ? {}
        : { body: raw ? body : JSON.stringify(body) }),
    });
    if (response.headers.get("set-cookie"))
      cookie = response.headers.get("set-cookie").split(";")[0];
    return { status: response.status, ...(await response.json()) };
  };
}

async function ready() {
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) throw Error(logs);
    if (logs.includes("Ready")) {
      try {
        if ((await fetch(base)).ok) return;
      } catch {}
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw Error(logs);
}

async function run() {
  await ready();
  const admin = client(),
    doctor = client(),
    a = client(),
    b = client();
  await admin("/api/account", {
    action: "login",
    identifier: "admin@clinic.ir",
    password: "123456",
  });
  await doctor("/api/account", {
    action: "login",
    identifier: "doctor@clinic.ir",
    password: "123456",
  });
  const users = [];
  for (const [i, request] of [a, b].entries()) {
    const user = await request("/api/account", {
      action: "register",
      name: "بیمار بازبینی " + i,
      email: `review${i}@clinic.ir`,
      phone: "0935222000" + i,
      password: "123456",
    });
    assert.equal(user.status, 200);
    users.push(user.user);
    await request("/api/account", {
      action: "login",
      identifier: user.user.email,
      password: "123456",
    });
  }
  // ایمیل پیشنهادیِ متعلق به یک حساب دیگر، نباید هدف ویرایش را عوض کند.
  const invalidEdit = await admin("/api/account", {
    action: "admin-update",
    id: users[0].id,
    email: users[1].email,
    phone: users[0].phone,
    name: "نباید ثبت شود",
  });
  assert.equal(invalidEdit.status, 400);
  const allUsers = (await admin("/api/data?key=users")).rows;
  assert.equal(
    allUsers.find((user) => user.id === users[0].id).name,
    users[0].name,
  );
  assert.equal(
    allUsers.find((user) => user.id === users[1].id).name,
    users[1].name,
  );
  assert.equal(
    (
      await a("/api/account", {
        action: "admin-update",
        id: users[0].id,
        name: "نام دیگر",
      })
    ).status,
    403,
  );

  for (const route of [
    "account",
    "appointments",
    "data",
    "settings",
    "schedules",
  ]) {
    for (const body of ["{", "null", "[]"])
      assert.equal(
        (await admin("/api/" + route, body, true)).status,
        400,
        route + " malformed body",
      );
  }
  assert.equal(
    (await admin("/api/data", { key: "doctors", rows: [null] })).status,
    400,
  );
  assert.equal(
    (await admin("/api/data", { key: "payments", rows: [null] })).status,
    400,
  );
  assert.equal((await admin("/api/data?key=invalid")).status, 400);

  const doctors = (await admin("/api/data?key=doctors")).rows;
  const booked = await a("/api/schedules", {
    action: "book",
    doctorId: doctors[0].id,
    priority: "Emergency",
  });
  assert.equal(booked.status, 200);
  // پرداخت نقدی تنها با تکمیل ویزیت تسویه می‌شود و تکرار تکمیل مبلغ را دوباره نمی‌افزاید.
  const cash = await a("/api/data", { action: "pay", appointmentId: booked.appointment.id, method: "Cash" });
  assert.equal(cash.payment.status, "Pending");
  const beforePaid = (await doctor("/api/data?key=payments")).rows.filter(p => p.status === "Paid").reduce((sum,p) => sum + Number(p.amount), 0);
  assert.equal((await doctor("/api/appointments", { id: booked.appointment.id, status: "Completed" })).status, 200);
  let ledger = (await doctor("/api/data?key=payments")).rows;
  const settled = ledger.find(p => p.id === cash.payment.id);
  assert.equal(settled.status, "Paid");
  assert.ok(settled.paidAt > 0);
  assert.equal(ledger.filter(p => p.status === "Paid").reduce((sum,p) => sum + Number(p.amount), 0), beforePaid + Number(cash.payment.amount));
  await doctor("/api/appointments", { id: booked.appointment.id, status: "Completed" });
  ledger = (await doctor("/api/data?key=payments")).rows;
  assert.equal(ledger.find(p => p.id === cash.payment.id).paidAt, settled.paidAt);
  const photo = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6b1AAAAAASUVORK5CYII=";
  for (const request of [a, doctor]) {
    const original = (await request("/api/account")).user;
    const savedPhoto = await request("/api/account", { action: "photo", photo });
    assert.equal(savedPhoto.status, 200);
    assert.equal(savedPhoto.user.photo, photo);
    assert.equal((await request("/api/account")).user.photo, photo);
    assert.equal((await request("/api/account", { action: "photo", photo: "data:image/png;base64,aGVsbG8=" })).status, 400);
    assert.equal((await request("/api/account", { action: "photo", photo: "data:image/svg+xml;base64,PHN2Zz4=" })).status, 400);
    await request("/api/account", { action: "profile", name: original.name, email: original.email, phone: original.phone });
    assert.equal((await request("/api/account")).user.photo, photo);
  }
  assert.equal((await admin("/api/account", { action: "photo", photo })).status, 403);
  const eligible = (await doctor("/api/data?key=doctorPatients")).rows;
  assert.ok(eligible.some((patient) => patient.id === users[0].id));
  assert.ok(!eligible.some((patient) => patient.id === users[1].id));
  for (const key of ["records", "prescriptions"]) {
    const row = {
      id: Date.now(),
      doctor: doctors[0].name,
      patient: users[0].name,
      patientId: users[0].id,
      diagnosis: "معاینه",
      medicines: "داروی نمونه",
    };
    assert.equal(
      (
        await doctor("/api/data", {
          key,
          rows: [{ ...row, patient: users[0].name, patientId: users[1].id }],
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await doctor("/api/data", {
          key,
          rows: [{ ...row, diagnosis: "", medicines: "" }],
        })
      ).status,
      400,
    );
    const saved = await doctor("/api/data", { key, rows: [row] });
    assert.equal(saved.status, 200);
    assert.ok(saved.rows.some((record) => record.patientId === users[0].id));
  }
  const badDate = {
    id: "invalid",
    doctor: doctors[0].name,
    availableDate: "2026-02-31",
    availableTime: "10:00",
    status: "Available",
  };
  assert.equal(
    (await admin("/api/schedules", { schedules: [badDate] })).status,
    400,
  );
  const count = allUsers.length;
  assert.equal(
    (
      await admin("/api/account", {
        action: "create",
        role: "doctor",
        name: doctors[0].name,
        email: "duplicate-doctor@clinic.ir",
        phone: "09358888888",
        password: "123456",
      })
    ).status,
    400,
  );
  assert.equal((await admin("/api/data?key=users")).rows.length, count);
  await a("/api/account", { action: "logout" });
  assert.equal((await a("/api/account")).status, 401);
  console.log(
    "PASS: cash settlement and idempotence, patient/doctor photo upload and validation, exact account edit target, duplicate email/name checks, malformed requests, invalid dates, clinical permissions/required fields, and logout.",
  );
}

run()
  .then(() => server.kill("SIGTERM"))
  .catch((error) => {
    console.error(error);
    server.kill("SIGTERM");
    process.exitCode = 1;
  });
