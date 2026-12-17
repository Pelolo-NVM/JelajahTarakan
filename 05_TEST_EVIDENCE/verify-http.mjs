import assert from "node:assert/strict";

const BASE = "http://localhost:3000";

async function request(path, options = {}, cookie = "") {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    redirect: "manual",
    headers: {
      ...(options.headers || {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
  });
  const setCookie = res.headers.get("set-cookie");
  const sessionCookie = setCookie ? setCookie.split(";")[0] : cookie;
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // HTML response
  }
  return { status: res.status, text, json, cookie: sessionCookie, headers: res.headers };
}

async function main() {
  console.log("1. Checking public SSR pages (/, /destinations/..., /login, /register)...");
  const home = await request("/");
  assert.equal(home.status, 200);
  assert.ok(home.text.includes("Kawasan Konservasi Mangrove"));
  assert.ok(home.text.includes("Pantai Amal Tarakan"));
  assert.ok(home.text.includes("Museum Sejarah Tarakan"));

  const detail = await request("/destinations/kawasan-konservasi-mangrove-bekantan-kkmb");
  assert.equal(detail.status, 200);
  assert.ok(detail.text.includes("Pilih Sesi Kunjungan"));

  const loginPage = await request("/login");
  assert.equal(loginPage.status, 200);
  const registerPage = await request("/register");
  assert.equal(registerPage.status, 200);

  console.log("2. Checking unauthenticated redirects and 401 API guards...");
  const unauthMyRes = await request("/my-reservations");
  assert.equal(unauthMyRes.status, 307);
  const unauthApiRes = await request("/api/reservations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scheduleId: "x", visitorCount: 1 }),
  });
  assert.equal(unauthApiRes.status, 401);

  console.log("3. Logging in as Wisatawan (USER) and checking RBAC 403...");
  const userLogin = await request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "wisatawan@jelajahtarakan.id",
      password: "Password123!",
    }),
  });
  assert.equal(userLogin.status, 200);
  const userCookie = userLogin.cookie;

  const forbiddenMgr = await request("/dashboard/manager", {}, userCookie);
  assert.equal(forbiddenMgr.status, 403);
  const forbiddenAdm = await request("/dashboard/admin", {}, userCookie);
  assert.equal(forbiddenAdm.status, 403);
  const forbiddenUsersApi = await request("/api/admin/users", {}, userCookie);
  assert.equal(forbiddenUsersApi.status, 403);

  console.log("4. Checking /my-reservations SSR + Overbooking rejection + Booking + Cancel...");
  const myResPage = await request("/my-reservations", {}, userCookie);
  assert.equal(myResPage.status, 200);
  assert.ok(myResPage.text.includes("JT-2026-1001"));

  const destApi = await request("/api/destinations/kawasan-konservasi-mangrove-bekantan-kkmb");
  const tightSlot = destApi.json.destination.schedules.find((s) => s.availableQuota === 2);
  assert.ok(tightSlot, "Expected seeded slot with availableQuota === 2");

  const overbookRes = await request(
    "/api/reservations",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scheduleId: tightSlot.id, visitorCount: 5 }),
    },
    userCookie
  );
  assert.equal(overbookRes.status, 400);
  assert.ok(overbookRes.json.error.includes("Kuota tidak mencukupi"));

  const validBook = await request(
    "/api/reservations",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scheduleId: tightSlot.id, visitorCount: 1 }),
    },
    userCookie
  );
  assert.equal(validBook.status, 201);
  const newBookingId = validBook.json.reservation.id;

  // Cancel and verify quota restores
  const cancelRes = await request(
    `/api/reservations/${newBookingId}/status`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "CANCELLED", cancelReason: "Uji HTTP E2E" }),
    },
    userCookie
  );
  assert.equal(cancelRes.status, 200);
  assert.equal(cancelRes.json.reservation.status, "CANCELLED");

  const destApiAfterCancel = await request("/api/destinations/kawasan-konservasi-mangrove-bekantan-kkmb");
  const tightSlotAfter = destApiAfterCancel.json.destination.schedules.find(
    (s) => s.id === tightSlot.id
  );
  assert.equal(tightSlotAfter.availableQuota, 2);

  console.log("5. Checking Manager & Admin dashboards and reports...");
  const mgrLogin = await request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "pengelola@jelajahtarakan.id",
      password: "Password123!",
    }),
  });
  assert.equal(mgrLogin.status, 200);
  const mgrDash = await request("/dashboard/manager", {}, mgrLogin.cookie);
  assert.equal(mgrDash.status, 200);
  const mgrDeniedAdm = await request("/dashboard/admin", {}, mgrLogin.cookie);
  assert.equal(mgrDeniedAdm.status, 403);
  const mgrReport = await request("/api/reports", {}, mgrLogin.cookie);
  assert.equal(mgrReport.status, 200);
  assert.ok(mgrReport.json.summary.totalReservations >= 4);

  const admLogin = await request("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "admin@jelajahtarakan.id",
      password: "Password123!",
    }),
  });
  assert.equal(admLogin.status, 200);
  const admDash = await request("/dashboard/admin", {}, admLogin.cookie);
  assert.equal(admDash.status, 200);
  const admUsers = await request("/api/admin/users", {}, admLogin.cookie);
  assert.equal(admUsers.status, 200);
  assert.ok(admUsers.json.users.length >= 3);

  console.log("ALL LIVE HTTP/SSR E2E CHECKS PASSED.");
}

main().catch((err) => {
  console.error("E2E verification failed:", err);
  process.exit(1);
});
