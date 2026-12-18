import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

test.skip(!!process.env.CIVITOWN_TEST_URL, "Upload tests write to the suite's isolated database.");

const pdf = (name: string, bytes = 400) => ({
  name,
  mimeType: "application/pdf",
  buffer: Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(bytes, 32)]),
});

async function signUp(page: Page, destination: string) {
  await page.goto(`/masuk?mode=daftar&kembali=${encodeURIComponent(destination)}`);
  await page.getByLabel("Nama Lengkap / Panggilan").fill("Warga Unggah");
  await page.getByLabel("Nama Pengguna").fill("unggah-" + randomUUID().slice(0, 8));
  await page.getByLabel("Kata Sandi", { exact: true }).fill("PasswordDesa2026!");
  await page.getByRole("button", { name: "Buat Akun & Masuk ke Desa" }).click();
  await expect(page).toHaveURL(destination);
}

test("upload modal validates, stores, replaces and removes files without leaving the page", async ({ page }) => {
  await signUp(page, "/layanan/pangan");
  await expect(page.getByRole("button",{name:"Lanjut ke profil usaha"})).toBeDisabled();
  const trigger = page.getByRole("button", { name: /berkas Rancangan Label/ }).first();
  const dialog = page.getByRole("dialog");

  await trigger.click();
  await expect(dialog.getByRole("heading", { name: "Rancangan Label Kemasan Produk" })).toBeVisible();
  await expect(page).toHaveURL(/\/layanan\/pangan$/);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  const picker = dialog.locator("input[type=file]").first();
  await picker.setInputFiles({ ...pdf("palsu.pdf"), buffer: Buffer.from("MZ not a pdf") });
  await expect(dialog.getByRole("alert")).toContainText("tidak sesuai");
  await picker.setInputFiles(pdf("besar.pdf", 5 * 1024 * 1024));
  await expect(dialog.getByRole("alert")).toContainText("melebihi batas 5 MB");
  await expect(dialog.getByRole("button", { name: "Unggah berkas" })).toBeDisabled();

  // While the file is being sent the modal stays open and a double click sends it once.
  let sent = 0;
  await page.route("**/api/uploads", async (route) => {
    sent += 1;
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.continue();
  });
  await picker.setInputFiles(pdf("label-v1.pdf", 4 * 1024 * 1024));
  await dialog.getByRole("button", { name: "Unggah berkas" }).dblclick();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(dialog.getByRole("button", { name: "Tutup" })).toBeDisabled();
  await expect(dialog.getByText("Berkas tersimpan")).toBeVisible();
  expect(sent).toBe(1);
  await page.unroute("**/api/uploads");
  await dialog.getByRole("button", { name: "Selesai" }).click();
  await expect(dialog).toBeHidden();

  // The list is updated in place and survives a reload because the file is on the server.
  await expect(page.getByText("label-v1.pdf")).toBeVisible();
  await page.reload();
  await expect(page.getByText("label-v1.pdf")).toBeVisible();
  await expect(page.getByText("1 dari 3 berkas wajib terunggah")).toBeVisible();

  await trigger.click();
  await dialog.locator("input[type=file]").first().setInputFiles(pdf("label-v2.pdf"));
  await dialog.getByRole("button", { name: "Unggah berkas" }).click();
  await dialog.getByRole("button", { name: "Selesai" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("label-v2.pdf")).toBeVisible();
  await expect(page.getByText("label-v1.pdf")).toHaveCount(0);

  await page.getByRole("button", { name: /Hapus berkas Rancangan/ }).click();
  await expect(page.getByText("0 dari 3 berkas wajib terunggah")).toBeVisible();
});

test("a rejected application keeps the answers and creates no business profile", async ({ page }) => {
  await signUp(page, "/layanan/informasi");
  await page.getByRole("button", { name: /Unggah berkas Ringkasan Rencana/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("input[type=file]").first().setInputFiles(pdf("rencana.pdf"));
  await dialog.getByRole("button", { name: "Unggah berkas" }).click();
  await dialog.getByRole("button", { name: "Selesai" }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("button",{name:"Lanjut ke profil usaha"}).click();
  await page.getByLabel("Nama Usaha").fill("Kopi Uji");
  await page.getByLabel("Alamat Lokasi Usaha").fill("Jl. Uji No. 1");
  await page.getByLabel("Deskripsi Kegiatan Usaha").fill("Menjual kopi sangrai kemasan.");
  // Remove the browser's own check to prove that the server rejects the code as well.
  await page.getByLabel("Kode KBLI").evaluate((input) => input.removeAttribute("pattern"));
  await page.getByLabel("Kode KBLI").fill("ABCDE");
  await page.getByRole("button",{name:"Periksa pengajuan",exact:true}).last().click();
  await page.getByRole("button", { name: /^Ajukan Informasi/ }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText("5 angka");
  await page.getByRole("button",{name:"Sebelumnya",exact:true}).click();
  await expect(page.getByLabel("Nama Usaha")).toHaveValue("Kopi Uji");
  await page.getByRole("button",{name:"Sebelumnya",exact:true}).click();
  await expect(page.getByText("rencana.pdf")).toBeVisible();

  await page.getByRole("button",{name:"Lanjut ke profil usaha"}).click();
  await page.getByLabel("Kode KBLI").fill("10761");
  await page.getByRole("button",{name:"Periksa pengajuan",exact:true}).last().click();
  await page.getByRole("button", { name: /^Ajukan Informasi/ }).click();
  await expect(page).toHaveURL(/\/dasbor\/permohonan\/IZN-/);
  await page.goto("/dasbor?tab=usaha");
  await expect(page.getByRole("heading", { name: "Daftar Usaha UMKM Anda (1)" })).toBeVisible();
});

test("uploads are private to their owner and reject other origins", async ({ page, browser, baseURL }) => {
  const form = (name: string) => ({
    scope: "layanan:pangan",
    requirementCode: "rancangan_label",
    file: pdf(name),
  });
  expect((await page.request.post("/api/uploads", { multipart: form("tamu.pdf") })).status()).toBe(401);

  await signUp(page, "/layanan/pangan");
  await expect(page.getByRole("button",{name:"Lanjut ke profil usaha"})).toBeDisabled();
  const saved = await page.request.post("/api/uploads", { multipart: form("milik-a.pdf") });
  expect(saved.status()).toBe(201);
  const { file } = (await saved.json()) as { file: { id: string } };
  const foreign = await page.request.post("/api/uploads", {
    multipart: form("silang.pdf"),
    headers: { origin: "https://situs-lain.example" },
  });
  expect(foreign.status()).toBe(403);

  const other = await (await browser.newContext({ baseURL })).newPage();
  await signUp(other, "/layanan/pangan");
  expect((await other.request.delete(`/api/uploads/${file.id}`)).status()).toBe(404);
  await expect(other.getByText("milik-a.pdf")).toHaveCount(0);
  await other.context().close();

  expect((await page.request.delete(`/api/uploads/${file.id}`)).status()).toBe(204);
});
