import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

const buildings = {
  perizinan: "Pusat Perizinan",
  umkm: "Sentra UMKM",
  pangan: "Layanan Pangan",
  halal: "Paviliun Halal",
  informasi: "Balai Informasi",
  bangunan: "Balai Tata Ruang",
  lingkungan: "Rumah Lingkungan",
};

async function blockGraphics(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: unknown) {
      if (type.includes("webgl")) return null;
      return Reflect.apply(original, this, [type, options]);
    } as typeof original;
  });
}

async function signInCitizen(page: Page, destination = "/") {
  const username = "warga-" + randomUUID().slice(0, 8);
  await page.goto("/masuk");
  await page.getByRole("button", { name: "Daftar Baru" }).click();
  await page.getByLabel("Nama Lengkap / Panggilan").fill("Warga Desa");
  await page.getByLabel("Nama Pengguna").fill(username);
  await page.getByLabel("Kata Sandi", { exact: true }).fill("PasswordDesa2026!");
  await page.getByRole("button", { name: "Buat Akun & Masuk ke Desa" }).click();
  await expect(page).toHaveURL(destination);
}

test("seven labelled camera targets connect to their own service guides", async ({ page }) => {
  const failures: string[] = [];
  page.on("pageerror", error => failures.push(error.message));
  page.on("console", message => { if (message.type() === "error") failures.push(message.text()); });
  await signInCitizen(page);
  const scene = page.locator("[data-scene-state]");
  await expect(scene).toHaveAttribute("data-scene-state", "3d", { timeout: 25_000 });
  await expect(page.locator("[data-building]")).toHaveCount(7);
  for (const [id, name] of Object.entries(buildings)) {
    const pin = page.locator('[data-building="' + id + '"]');
    await expect(pin).toHaveAttribute("data-locked", "false");
    const initial = await pin.boundingBox();
    await pin.click();
    await expect(page).toHaveURL(new RegExp("lokasi=" + id));
    await expect(page.locator("[data-building-panel]").getByRole("heading", { name, exact: true })).toBeVisible();
    await expect(pin).toHaveAttribute("aria-pressed", "true");
    await expect.poll(async () => {
      const box = await pin.boundingBox();
      return box && initial ? Math.hypot(box.x - initial.x, box.y - initial.y) : 0;
    }).toBeGreaterThan(3);
    await expect(page.getByRole("link", { name: "Buka panduan", exact: true })).toHaveAttribute("href", "/layanan/" + id);
    await expect(page.getByRole("link", { name: "ADMIN LOGIN", exact: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Kembali ke desa" }).click();
    await expect(pin).toHaveAttribute("aria-pressed", "false");
  }
  await page.getByRole("button", { name: "Layar penuh desa" }).click();
  await expect(page.getByRole("button", { name: "Tutup layar penuh" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Layar penuh desa" })).toHaveAttribute("aria-pressed", "false");

  // Verify zoom, north alignment, reset, atmosphere toggle, minimap sync, and tour controls.
  const pinBeforeZoom = await page.locator('[data-building="umkm"]').boundingBox();
  await page.getByRole("button", { name: "Perbesar desa" }).click();
  await expect.poll(async () => {
    const box = await page.locator('[data-building="umkm"]').boundingBox();
    return box && pinBeforeZoom ? Math.hypot(box.x - pinBeforeZoom.x, box.y - pinBeforeZoom.y) : 0;
  }).toBeGreaterThan(2);
  await page.getByRole("button", { name: "Perkecil desa" }).click();
  await page.getByRole("button", { name: "Luruskan arah utara" }).click();
  await page.getByRole("button", { name: "Atur ulang kamera" }).click();

  await page.getByRole("button", { name: "Ubah suasana ke senja" }).click();
  await expect(page.locator("#desa")).toHaveAttribute("data-atmosphere", "senja");
  await page.getByRole("button", { name: "Ubah suasana ke siang" }).click();
  await expect(page.locator("#desa")).toHaveAttribute("data-atmosphere", "siang");

  await page.getByRole("button", { name: "Denah desa" }).click();
  await page.getByRole("button", { name: "Fokus ke Sentra UMKM" }).click();
  await expect(page).toHaveURL(/lokasi=umkm/);
  await expect(page.locator(".map-address")).toContainText("Sentra UMKM");
  await page.getByRole("button", { name: "Denah desa" }).click();
  await expect(page.getByRole("button", { name: "Fokus ke Sentra UMKM" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Tutup denah" }).click();
  await page.getByRole("button", { name: "Lokasi berikutnya" }).click();
  await expect(page).toHaveURL(/lokasi=pangan/);
  await page.getByRole("button", { name: "Lokasi sebelumnya" }).click();
  await expect(page).toHaveURL(/lokasi=umkm/);
  await page.getByRole("button", { name: "Atur ulang kamera" }).click();
  await expect(page).not.toHaveURL(/lokasi=/);

  expect(failures).toEqual([]);
});

test("illustrated map, deep links, zoom-free navigation and search", async ({ page }) => {
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") failures.push(message.text());
  });
  await blockGraphics(page);
  await signInCitizen(page);
  await expect(page.locator("[data-scene-state]")).toHaveAttribute("data-scene-state", "2d");
  await expect(page.locator("#desa")).toHaveAttribute("data-state", "showcase");
  await page.getByRole("button", { name: "Jelajahi Desa" }).click();
  await expect(page.locator("#desa")).toHaveAttribute("data-state", "explore");
  await page.locator(".location-choice").filter({ hasText: "Paviliun Halal" }).click();
  await expect(page.locator("#desa")).toHaveAttribute("data-state", "focus");
  // Verify smooth 2D focus zoom & twilight atmosphere even when WebGL is disabled in Chrome.
  await expect
    .poll(async () =>
      page.locator("[data-scene-state='2d']").evaluate((el) => Number(el.style.getPropertyValue("--world-scale"))),
    )
    .toBeGreaterThan(1.3);
  await page.getByRole("button", { name: "Ubah suasana ke senja" }).click();
  await expect(page.locator("#desa")).toHaveAttribute("data-atmosphere", "senja");
  await page.getByRole("button", { name: "Ubah suasana ke siang" }).click();
  await expect(page.locator("#desa")).toHaveAttribute("data-atmosphere", "siang");
  // Verify #cerita-desa 2D cinematic Apple-style scroll zoom, roof markers & leader line without WebGL.
  await page.locator("#cerita-perizinan").scrollIntoViewIfNeeded();
  await expect(page.locator("#cerita-desa")).toHaveAttribute("data-markers-ready", "true");
  await expect(page.locator("#cerita-desa svg[data-visible='true']")).toBeVisible();
  await expect
    .poll(async () =>
      page.locator("#cerita-desa").evaluate((el) => {
        const stage = el.querySelector<HTMLElement>("[aria-hidden='true']");
        return Number(stage?.style.getPropertyValue("--p-scale") || 0);
      }),
    )
    .toBeGreaterThan(1.5);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("link", { name: "Buka panduan", exact: true }).click();
  await expect(page).toHaveURL(/\/layanan\/halal$/);
  await page.getByRole("button", { name: "Cari layanan", exact: true }).click();
  const search = page.getByRole("dialog");
  await search.getByRole("textbox").fill("NIB");
  await search.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/layanan\/perizinan$/);
  await page.goto("/?lokasi=pangan");
  await expect(page.locator("#desa")).toHaveAttribute("data-state", "focus");
  await expect(page.locator("[data-building-panel]").getByRole("heading", { name: "Layanan Pangan", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Tutup informasi bangunan" }).click();
  await expect(page).not.toHaveURL(/lokasi=/);
  await expect(page.locator("#desa")).toHaveAttribute("data-state", "explore");
  await page.getByRole("button", { name: "Ringkasan Beranda" }).click();
  await expect(page.locator("#desa")).toHaveAttribute("data-state", "showcase");
  expect(failures).toEqual([]);
});

test("each directory card has its own building artwork and map destination", async ({ page }) => {
  await blockGraphics(page);
  await page.goto("/layanan");
  for (const [id, name] of Object.entries(buildings)) {
    const card = page.locator(`[data-service="${id}"]`);
    const title = await card.locator("h2").textContent();
    if (!title) throw new Error("Judul layanan kosong");
    await page.getByRole("region",{name:"Daftar layanan"}).getByRole("button",{name:title,exact:true}).click();
    await expect(card.locator("img")).toHaveAttribute("src", new RegExp(encodeURIComponent("/world/" + id + ".webp")));
    await expect(card.getByRole("link", {name: "Lihat " + name + " di desa"})).toHaveAttribute("href", "/?lokasi=" + id);
  }
  await page.getByRole("button",{name:/Persetujuan Lingkungan/}).click();
  await page.locator('[data-service="lingkungan"]').getByRole("link", {name:"Lihat Rumah Lingkungan di desa"}).click();
  await expect(page).toHaveURL(/\/\?lokasi=lingkungan$/);
  await expect(page.locator('[data-building-panel="lingkungan"]')).toBeVisible();
  await expect(page.locator("[data-scene-state]")).toHaveAttribute("data-scene-state", "2d");
  await expect(page.locator("[data-building]")).toHaveCount(7);
  await page.getByRole("button", {name:"Denah desa"}).click();
  await page.getByRole("button", {name:"Fokus ke Balai Tata Ruang"}).click();
  const panel = page.locator('[data-building-panel="bangunan"]');
  await expect(panel.getByRole("link",{name:"Buka panduan"})).toHaveAttribute("href","/layanan/bangunan");
  await panel.getByRole("link",{name:"Buka panduan"}).click();
  await expect(page.locator('main[data-service="bangunan"] img').first()).toHaveAttribute("src", /bangunan.webp/);
});

test("directory keeps text, filters and history in sync", async ({ page }) => {
  await page.goto("/layanan");
  const search = page.getByRole("searchbox", { name: "Cari layanan" });
  await search.pressSequentially("sertifikasi halal", { delay: 0 });
  await expect(search).toHaveValue("sertifikasi halal");
  await expect(page.locator("[data-service]")).toHaveCount(1);
  await page.getByRole("link", { name: /Buka panduan/ }).click();
  await expect(page).toHaveURL(/\/layanan\/halal$/);
  await page.goBack();
  await expect(search).toHaveValue("sertifikasi halal");
  await page.getByRole("button", { name: "Hapus filter" }).click();
  await expect(page.locator("[data-service]")).toHaveCount(7);
  await page.getByRole("combobox", { name: "Filter instansi" }).selectOption("dpmptsp");
  await expect(page.locator("[data-service]")).toHaveCount(1);
  await expect(page.locator("[data-service]")).toHaveAttribute("data-service", "perizinan");
  await page.getByRole("combobox", { name: "Filter instansi" }).selectOption("pupr");
  await expect(page.locator("[data-service]")).toHaveCount(1);
  await expect(page.locator("[data-service]")).toHaveAttribute("data-service", "bangunan");
});

test("mobile building sheet, mobile menu and guest account access", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await blockGraphics(page);
  await signInCitizen(page);
  await page.locator('[data-building="umkm"]').click();
  await expect(page.locator(".building-panel")).toBeInViewport();
  await page.getByRole("button", { name: "Tutup informasi bangunan" }).click();
  await page.getByRole("button", { name: "Buka menu" }).click();
  await page.getByRole("navigation", { name: "Navigasi seluler" }).getByRole("link", { name: "Pendampingan" }).click();
  await expect(page.getByRole("heading", { name: "Ruang pendampingan" })).toBeVisible();

  // Log out to verify guest /akun layout on mobile
  await page.getByRole("button", { name: "Buka menu" }).click();
  await page.getByRole("navigation", { name: "Navigasi seluler" }).getByRole("button", { name: /Keluar/ }).click();
  await expect(page).toHaveURL(/\/masuk/);

  await page.goto("/akun");
  await expect(page).toHaveURL(/\/masuk\?kembali=%2Fakun/);
  // The sign-in form comes first on phones, without scrolling past the introduction.
  await expect(page.getByLabel("Nama Pengguna")).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("the directory is searchable with JavaScript disabled", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/layanan");
  await page.getByRole("searchbox", { name: "Cari layanan" }).fill("SPP-IRT");
  await page.getByRole("button", { name: "Tampilkan hasil" }).click();
  await expect(page.locator("[data-service]")).toHaveCount(1);
  await page.getByRole("link", { name: /Buka panduan/ }).click();
  await expect(page).toHaveURL(/\/layanan\/pangan$/);
  await context.close();
});

test("directory supports keyboard and touch navigation on small screens", async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/layanan");
  const region=page.getByRole("region",{name:"Daftar layanan"});
  const next=region.getByRole("button",{name:"Berikutnya"});
  await next.focus();
  await next.press("ArrowRight");
  await expect(region.getByRole("heading",{name:/Konsultasi/})).toBeVisible();
  const windowArea=region.locator(".folio-window");
  await windowArea.evaluate(area=>{
    const touch=(clientX:number)=>new Touch({identifier:1,target:area,clientX,clientY:180});
    area.dispatchEvent(new TouchEvent("touchstart",{bubbles:true,touches:[touch(300)]}));
    area.dispatchEvent(new TouchEvent("touchend",{bubbles:true,changedTouches:[touch(80)]}));
  });
  await expect(region.getByRole("heading",{name:/SPP-IRT/})).toBeVisible();
  expect(await page.evaluate(()=>document.body.scrollWidth)).toBeLessThanOrEqual(390);
});
