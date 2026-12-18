import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.skip(
  !!process.env.CIVITOWN_TEST_URL,
  "Account creation runs against the suite's disposable database.",
);

async function register(page: Page, username: string, password: string) {
  await page.getByLabel("Nama Lengkap / Panggilan").fill("Warga Pengujian");
  await page.getByLabel("Nama Pengguna").fill(username);
  await page.getByLabel("Kata Sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Buat Akun & Masuk ke Desa" }).click();
  await expect(
    page.getByRole("heading", { name: "Ajukan permohonan" }),
  ).toBeVisible();
}

async function login(page: Page, username: string, password: string) {
  await page.getByLabel("Nama Pengguna").fill(username);
  await page.getByLabel("Kata Sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk ke Desa BALESEMA" }).click();
}

test("citizens and staff can resolve a private consultation and retain its history", async ({
  page,
  browser,
  baseURL,
}) => {
  const staffPassword = process.env.CIVITOWN_QA_STAFF_PASSWORD;
  if (!staffPassword)
    throw new Error("The fixture requires the isolated staff account.");
  const username = "warga-" + randomUUID().slice(0, 8);
  const password = randomUUID();
  const subject = "Memilih panduan untuk usaha " + username;
  const message =
    "Saya ingin menyiapkan permohonan untuk usaha makanan di rumah.";
  const question = "Produk pangan apa yang sedang disiapkan?";
  const answer = "Kami menyiapkan keripik pisang.";
  const resolution = "Panduan sesuai produk sudah dibahas bersama warga.";

  const staffContext = await browser.newContext({
    baseURL,
    viewport: { width: 1280, height: 800 },
  });
  const neighborContext = await browser.newContext({ baseURL });
  const errors: string[] = [];
  try {
    const staff = await staffContext.newPage();
    const neighbor = await neighborContext.newPage();
    for (const client of [page, staff, neighbor])
      client.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/pendampingan?layanan=halal");
    await page.getByRole("link", { name: "Buat akun warga" }).click();
    await register(page, username, password);
    await expect(page.getByLabel("Layanan", { exact: true })).toHaveValue(
      "halal",
    );
    await page.getByLabel("Topik permohonan").fill("      ");
    await page.getByLabel("Apa yang ingin Anda tanyakan?").fill(message);
    await page.getByRole("button", { name: "Kirim permohonan" }).click();
    await expect(page.locator("form").getByRole("alert")).toContainText(
      "Tuliskan topik",
    );
    await expect(page.getByLabel("Apa yang ingin Anda tanyakan?")).toHaveValue(
      message,
    );
    await page.getByLabel("Topik permohonan").fill(subject);
    await page.getByRole("button", { name: "Kirim permohonan" }).click();
    await expect(page.getByText("Permohonan Anda terkirim.")).toBeVisible();
    const detail = new URL(page.url()).pathname;

    await neighbor.goto(detail);
    await expect(
      neighbor.getByRole("heading", { name: "Masuk Masyarakat & UMKM" }),
    ).toBeVisible();
    await neighbor.goto("/masuk?mode=daftar&kembali=%2Fpendampingan");
    await register(
      neighbor,
      "tetangga-" + randomUUID().slice(0, 8),
      randomUUID(),
    );
    await expect(neighbor.getByText(subject)).toHaveCount(0);
    await neighbor.goto(detail);
    await expect(
      neighbor.getByRole("heading", { name: "Permohonan tidak ditemukan" }),
    ).toBeVisible();
    await expect(neighbor.getByText(message)).toHaveCount(0);

    await staff.goto("/masuk");
    await login(staff, "petugas-qa", staffPassword);
    await expect(
      staff.getByRole("heading", { name: "Meja petugas" }),
    ).toBeVisible();
    await staff.getByRole("link", { name: new RegExp(subject) }).click();
    await staff.getByLabel("Tindakan").selectOption("ditinjau");
    await staff.getByRole("button", { name: "Simpan perubahan" }).click();
    await expect(
      staff.getByText("Dalam peninjauan", { exact: true }),
    ).toBeVisible();
    await staff.getByLabel("Tindakan").selectOption("perlu_info");
    await staff.getByLabel("Pesan", { exact: true }).fill(question);
    await staff.getByRole("button", { name: "Simpan perubahan" }).click();
    await expect(
      staff.getByText("Menunggu jawaban warga", { exact: true }),
    ).toBeVisible();

    await page.reload();
    await expect(page.getByText(question, { exact: true })).toBeVisible();
    await expect(
      page.getByText("Menunggu jawaban warga", { exact: true }),
    ).toBeVisible();
    await page.getByLabel("Pesan", { exact: true }).fill(answer);
    await page.getByRole("button", { name: "Kirim balasan" }).click();
    await expect(
      page.getByText("Dalam peninjauan", { exact: true }),
    ).toBeVisible();
    await staff.reload();
    await expect(staff.getByText(answer, { exact: true })).toBeVisible();
    await staff.getByLabel("Tindakan").selectOption("selesai");
    await staff.getByLabel("Catatan (opsional)").fill(resolution);
    await staff.getByRole("button", { name: "Simpan perubahan" }).click();
    await expect(staff.getByText("Selesai", { exact: true })).toBeVisible();

    await page.goto("/akun");
    await page.getByRole("button", { name: "Keluar", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Masuk Masyarakat & UMKM" }),
    ).toBeVisible();
    await page.goto(detail);
    await expect(page).toHaveURL(/\/masuk\?kembali=/);
    await login(page, username, password);
    await expect(page.getByRole("heading", { name: subject })).toBeVisible();
    await expect(page.getByText("Selesai", { exact: true })).toBeVisible();
    await expect(page.getByText(resolution, { exact: true })).toBeVisible();
    await expect(page.getByText(question, { exact: true })).toBeVisible();
    await expect(page.getByText(answer, { exact: true })).toBeVisible();
    await expect(page.getByLabel("Tindakan")).toHaveCount(0);
    await page.getByRole("link", { name: "Kembali ke pendampingan" }).click();
    await expect(
      page.getByRole("link", { name: new RegExp(subject) }),
    ).toContainText("Selesai");
    expect(errors).toEqual([]);
  } finally {
    await neighborContext.close();
    await staffContext.close();
  }
});
