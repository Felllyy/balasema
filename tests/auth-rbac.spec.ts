import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.skip(
  !!process.env.CIVITOWN_TEST_URL,
  "Central portal, RBAC, IBAC, and role-aware 3D village tests run against the isolated test DB.",
);

test("central auth portal, role persistence across 3D village navigation, strict RBAC/IBAC, and super admin", async ({
  page,
}) => {
  const adminPassword = process.env.CIVITOWN_QA_STAFF_PASSWORD;
  if (!adminPassword) throw new Error("Missing isolated QA password.");

  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  // 1. Guests can explore the village, while protected APIs return 401
  await page.goto("/");
  await expect(page.locator("#desa")).toHaveAttribute("data-user-role", "guest");
  await page.getByRole("link", { name: "Masuk / Daftar" }).click();
  await expect(page).toHaveURL(/\/masuk$/);
  await expect(page.getByRole("heading", { name: /Masuk ke Desa/ })).toBeVisible();
  expect((await page.request.get("/api/auth/me")).status()).toBe(401);
  expect((await page.request.get("/api/map-stats")).status()).toBe(401);
  expect((await page.request.get("/api/admin/dpmptsp/applications")).status()).toBe(401);

  // 2. Institution spoof rejection: choosing Dinkes dropdown with DPMPTSP credentials MUST FAIL
  await page.getByRole("tab", { name: "Admin Instansi" }).click();
  await page.getByLabel("Pilih Instansi Pemerintah").selectOption("dinkes");
  await page.getByLabel("Nama Pengguna Admin Instansi").fill("admin.dpmptsp");
  await page.getByLabel("Kata Sandi Admin", { exact: true }).fill(adminPassword);
  await page.getByRole("button", { name: /Masuk ke Dasbor Dinas Kesehatan/ }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText(/bukan administrator untuk Dinas Kesehatan/i);
  await expect(page).toHaveURL(/\/masuk/);

  // 3. Citizen registers via Central Portal -> explores all 7 buildings unlocked, zero admin UI
  await page.getByRole("tab", { name: "Masyarakat / UMKM" }).click();
  await page.getByRole("button", { name: "Daftar Baru" }).click();
  const citizenUser = "rbac-" + randomUUID().slice(0, 8);
  await page.getByLabel("Nama Lengkap / Panggilan").fill("Rina UMKM");
  await page.getByLabel("Nama Pengguna").fill(citizenUser);
  await page.getByLabel("Kata Sandi", { exact: true }).fill("WargaTest2026!");
  await page.getByRole("button", { name: "Buat Akun & Masuk ke Desa" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("#desa")).toHaveAttribute("data-user-role", "warga");
  for (const id of ["perizinan", "umkm", "pangan", "halal", "informasi", "bangunan", "lingkungan"]) {
    await expect(page.locator(`[data-building="${id}"]`)).toHaveAttribute("data-locked", "false");
  }
  await expect(page.getByRole("link", { name: "Dasbor UMKM" })).toBeVisible();
  // Citizen cannot access admin routes or APIs
  expect((await page.request.get("/api/admin/dpmptsp/applications")).status()).toBe(403);
  await page.goto("/admin/dpmptsp");
  await expect(page.getByRole("heading", { name: "Akses Instansi Ditolak" })).toBeVisible();
  await page.goto("/admin/super");
  await expect(page.getByRole("heading", { name: "Akses Ditolak" })).toBeVisible();

  // Logout citizen -> returns cleanly to `/masuk`
  await page.getByRole("button", { name: "Keluar dari akun" }).click();
  await expect(page).toHaveURL(/\/masuk$/);
  expect((await page.request.get("/api/auth/me")).status()).toBe(401);

  // 4. Admin DPMPTSP logs in via `/masuk` -> lands on `/admin/dpmptsp`
  await page.getByRole("tab", { name: "Admin Instansi" }).click();
  await page.getByLabel("Pilih Instansi Pemerintah").selectOption("dpmptsp");
  await page.getByLabel("Nama Pengguna Admin Instansi").fill("admin.dpmptsp");
  await page.getByLabel("Kata Sandi Admin", { exact: true }).fill(adminPassword);
  await page.getByRole("button", { name: /Masuk ke Dasbor DPMPTSP/ }).click();
  await expect(page).toHaveURL(/\/admin\/dpmptsp$/);
  await expect(page.getByRole("heading", { name: "Dasbor DPMPTSP." })).toBeVisible();
  await expect(page.locator(".global-header")).toHaveAttribute("data-auth-role", "admin_instansi");
  await expect(page.locator(".admin-identity-pill")).toContainText("DPMPTSP");

  // 5. CRITICAL BUG FIX CHECK: Admin clicks "Jelajahi Desa" -> MUST REMAIN Admin DPMPTSP & auto-focus Pusat Perizinan!
  await page.getByRole("navigation", { name: "Navigasi utama" }).getByRole("link", { name: "Jelajahi Desa" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("#desa")).toHaveAttribute("data-user-role", "admin_instansi");
  await expect(page.locator("#desa")).toHaveAttribute("data-user-institution", "dpmptsp");
  await expect(page.locator(".global-header")).toHaveAttribute("data-auth-role", "admin_instansi");
  await expect(page.getByRole("link", { name: "Dasbor UMKM" })).toHaveCount(0);
  // The primary building is focused and both DPMPTSP buildings are authorized.
  await expect(page.locator('[data-building-panel="perizinan"]')).toBeVisible();
  await expect(page.locator('[data-building="perizinan"]')).toHaveAttribute("data-authorized", "true");
  await expect(page.locator('[data-building="perizinan"]')).toHaveAttribute("data-locked", "false");
  await expect(page.locator('[data-building="informasi"]')).toHaveAttribute("data-authorized", "true");
  for (const lockedId of ["umkm", "pangan", "halal", "bangunan", "lingkungan"]) {
    await expect(page.locator(`[data-building="${lockedId}"]`)).toHaveAttribute("data-locked", "true");
  }

  // 6. Refresh page on 3D village `/` -> STILL Admin DPMPTSP (no revert to citizen!)
  await page.reload();
  await expect(page.locator("#desa")).toHaveAttribute("data-user-role", "admin_instansi");
  await expect(page.locator("#desa")).toHaveAttribute("data-user-institution", "dpmptsp");
  await expect(page.locator('[data-building-panel="perizinan"]')).toBeVisible();

  // 7. Admin DPMPTSP clicks locked building (Dinas Kesehatan / pangan) -> read-only notice & disabled control
  await page.locator('[data-building="pangan"]').click();
  await expect(page.locator('[data-building-panel="pangan"]')).toHaveAttribute("data-locked", "true");
  await expect(page.locator('[data-locked-notice="true"]')).toContainText("Di Luar Kewenangan Instansi");
  await expect(page.getByRole("button", { name: "Kelola Terkunci" })).toBeDisabled();
  // One-click return to own building
  await page.getByRole("button", { name: "Ke Pusat Perizinan" }).click();
  await expect(page.locator('[data-building-panel="perizinan"]')).toHaveAttribute("data-locked", "false");

  // 8. Admin returns from 3D village back to Dashboard seamlessly & browser back preserves role
  await page.locator('[data-building-panel="perizinan"]').getByRole("link", { name: /Dasbor DPMPTSP/ }).click();
  await expect(page).toHaveURL(/\/admin\/dpmptsp$/);
  await page.goBack();
  await expect(page.locator("#desa")).toHaveAttribute("data-user-role", "admin_instansi");

  // 9. Strict URL & API RBAC/IBAC enforcement for Admin DPMPTSP
  await page.goto("/admin/dinkes");
  await expect(page.getByRole("heading", { name: "Akses Instansi Ditolak" })).toBeVisible();
  await page.goto("/admin/super");
  await expect(page.getByRole("heading", { name: "Akses Ditolak" })).toBeVisible();
  await page.goto("/dasbor");
  await expect(page.getByRole("heading", { name: "Dasbor Khusus Pelaku UMKM" })).toBeVisible();

  expect((await page.request.get("/api/admin/dpmptsp/applications")).status()).toBe(200);
  expect((await page.request.get("/api/admin/dinkes/applications")).status()).toBe(403);
  const mapStatsRes = await page.request.get("/api/map-stats");
  expect(mapStatsRes.status()).toBe(200);
  const mapStatsJson = (await mapStatsRes.json()) as {
    role: string;
    institutionId: string;
    stats: Record<string, { locked: boolean; pendingApplications: number; documentsToReview: number }>;
  };
  expect(mapStatsJson.role).toBe("admin_instansi");
  expect(mapStatsJson.institutionId).toBe("dpmptsp");
  expect(Object.keys(mapStatsJson.stats)).toHaveLength(7);
  expect(mapStatsJson.stats.informasi.locked).toBe(false);
  expect(mapStatsJson.stats.lingkungan.locked).toBe(true);
  expect(mapStatsJson.stats.bangunan.locked).toBe(true);
  expect(mapStatsJson.stats.perizinan.locked).toBe(false);
  expect(mapStatsJson.stats.pangan.locked).toBe(true);
  expect(mapStatsJson.stats.pangan.pendingApplications).toBe(0);
  expect(mapStatsJson.stats.pangan.documentsToReview).toBe(0);

  // 10. Logout Admin DPMPTSP -> Login Admin Dinas Kesehatan -> ZERO stale state leak!
  await page.getByRole("button", { name: "Keluar dari akun" }).click();
  await expect(page).toHaveURL(/\/masuk$/);
  await page.getByRole("tab", { name: "Admin Instansi" }).click();
  await page.getByLabel("Pilih Instansi Pemerintah").selectOption("dinkes");
  await page.getByLabel("Nama Pengguna Admin Instansi").fill("admin.dinkes");
  await page.getByLabel("Kata Sandi Admin", { exact: true }).fill(adminPassword);
  await page.getByRole("button", { name: /Masuk ke Dasbor Dinas Kesehatan/ }).click();
  await expect(page).toHaveURL(/\/admin\/dinkes$/);
  await expect(page.getByRole("heading", { name: "Dasbor Dinas Kesehatan." })).toBeVisible();
  await page.getByRole("navigation", { name: "Navigasi utama" }).getByRole("link", { name: "Jelajahi Desa" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("#desa")).toHaveAttribute("data-user-institution", "dinkes");
  await expect(page.locator('[data-building-panel="pangan"]')).toBeVisible();
  await expect(page.locator('[data-building="pangan"]')).toHaveAttribute("data-locked", "false");
  await expect(page.locator('[data-building="perizinan"]')).toHaveAttribute("data-locked", "true");
  expect((await page.request.get("/api/admin/dpmptsp/applications")).status()).toBe(403);
  expect((await page.request.get("/api/admin/dinkes/applications")).status()).toBe(200);

  // 11. Logout -> Login as Super Admin -> full cross-institution access on `/admin/super`, `/`, and APIs
  await page.getByRole("button", { name: "Keluar dari akun" }).click();
  await expect(page).toHaveURL(/\/masuk$/);
  // Portal publik tidak lagi menawarkan peran Super Admin; koordinator masuk lewat /system-access.
  await expect(page.getByRole("tab", { name: "Super Admin" })).toHaveCount(0);
  await page.goto("/system-access");
  await page.getByLabel("Nama pengguna").fill("superadmin");
  await page.getByLabel("Kata sandi", { exact: true }).fill(adminPassword);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/super$/);
  await expect(page.getByRole("heading", { name: "Kendali Lintas Instansi." })).toBeVisible();
  expect((await page.request.get("/api/admin/dpmptsp/applications")).status()).toBe(200);
  expect((await page.request.get("/api/admin/dinkes/applications")).status()).toBe(200);
  await page.getByRole("navigation", { name: "Navigasi utama" }).getByRole("link", { name: "Jelajahi Desa" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("#desa")).toHaveAttribute("data-user-role", "super_admin");
  for (const id of ["perizinan", "umkm", "pangan", "halal", "informasi", "bangunan", "lingkungan"]) {
    await expect(page.locator(`[data-building="${id}"]`)).toHaveAttribute("data-locked", "false");
    await expect(page.locator(`[data-building="${id}"]`)).toHaveAttribute("data-authorized", "true");
  }
  await page.goto("/admin/dpmptsp");
  await expect(page.getByRole("heading", { name: "Dasbor DPMPTSP." })).toBeVisible();

  // 12. Mobile responsiveness check across `/admin/super`, `/`, and `/masuk`
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/super");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Buka menu" }).click();
  await page.getByRole("navigation", { name: "Navigasi seluler" }).getByRole("button", { name: /Keluar/ }).click();
  await expect(page).toHaveURL(/\/masuk$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  expect(errors).toEqual([]);
});
