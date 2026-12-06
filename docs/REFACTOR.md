# Refaktor MVC Civitown

| Sebelum | Sesudah | Alasan |
| --- | --- | --- |
| app/**/page.tsx membaca data dan merender JSX | app/ merender hasil controllers/ | Pisahkan penanganan parameter, sesi dan data dari presentasi pada 13 halaman. |
| Beranda dan API memuat statistik peta sendiri | controllers/mapStats.ts | Gunakan jalur pemuatan yang sama. |
| lib/platform/store.ts dan lib/assistance/store.ts menggabungkan SQL, validasi dan aturan domain | lib/{platform,assistance}/ berisi modul per tanggung jawab, lib/config/ dan lib/utils/ menyediakan fungsi bersama | Pertahankan impor lama melalui store.ts sambil memisahkan transaksi, kueri, pengajuan dan perubahan status. |
| components/home/Explorer.tsx mengelola interaksi dan seluruh panel | components/home/useExplorer.ts dan komponen panel | Pisahkan pengelolaan keadaan dari markup tanpa mengganti renderer 3D. |

Server Actions dan Route Handlers tetap di lokasi semula. CSS, aset, dependensi dan kontrak database dipertahankan. Beberapa View halaman masih panjang. Pemisahan difokuskan pada batas data dan interaksi untuk membatasi risiko perubahan markup.

## Validasi lokal

Build produksi dan 9 tes Playwright lulus sebelum dan sesudah perubahan. Setelah refaktor, ESLint, TypeScript dan 2 tes domain Node juga lulus. Playwright mencakup akses per peran dan instansi, konsultasi, siklus permohonan serta navigasi tujuh gedung.

Perbandingan Chrome dengan gerakan dikurangi mencakup /masuk, /layanan dan /layanan/lingkungan pada 390 × 844 dan 1440 × 900. Lima tangkapan identik. Pada direktori desktop, 8.071 piksel berbeda di area ilustrasi kartu ketiga, dengan selisih maksimum 13 dari 255 per kanal. Penyebab belum dipastikan. Perbandingan ini tidak mencakup setiap keadaan interaktif, animasi, perangkat atau browser.

## Inventaris

Tidak ada berkas dipindahkan atau dihapus. Isi modul lama diekstrak ke berkas baru.

### Diubah
- `README.md`
- `app/admin/[institution]/login/page.tsx`
- `app/admin/[institution]/page.tsx`
- `app/admin/[institution]/permohonan/[id]/page.tsx`
- `app/admin/page.tsx`
- `app/admin/super/page.tsx`
- `app/akun/page.tsx`
- `app/api/map-stats/route.ts`
- `app/dasbor/page.tsx`
- `app/dasbor/permohonan/[id]/page.tsx`
- `app/layanan/[id]/page.tsx`
- `app/layanan/page.tsx`
- `app/masuk/page.tsx`
- `app/page.tsx`
- `app/pendampingan/[id]/page.tsx`
- `app/pendampingan/page.tsx`
- `components/home/Explorer.tsx`
- `lib/assistance/store.ts`
- `lib/platform/store.ts`

### Ditambahkan

- `components/home/BuildingPanel.tsx`
- `components/home/ExplorationBar.tsx`
- `components/home/MapToolbar.tsx`
- `components/home/SpotlightDock.tsx`
- `components/home/VillageIntroduction.tsx`
- `components/home/useExplorer.ts`
- `controllers/Account.ts`
- `controllers/AdminApplicationReview.ts`
- `controllers/AdminPortalIndex.ts`
- `controllers/Assistance.ts`
- `controllers/CentralLogin.ts`
- `controllers/CitizenApplicationDetail.ts`
- `controllers/CitizenDashboard.ts`
- `controllers/Directory.ts`
- `controllers/Guide.ts`
- `controllers/Home.ts`
- `controllers/InstitutionAdminLogin.ts`
- `controllers/InstitutionDashboard.ts`
- `controllers/Request.ts`
- `controllers/SuperAdminDashboard.ts`
- `controllers/mapStats.ts`
- `docs/REFACTOR.md`
- `lib/assistance/accounts.ts`
- `lib/assistance/consultations.ts`
- `lib/assistance/database.ts`
- `lib/assistance/records.ts`
- `lib/assistance/validation.ts`
- `lib/config/storage.ts`
- `lib/platform/admin-accounts.ts`
- `lib/platform/application-queries.ts`
- `lib/platform/applications.ts`
- `lib/platform/businesses.ts`
- `lib/platform/credentials.ts`
- `lib/platform/dashboards.ts`
- `lib/platform/database.ts`
- `lib/platform/demo.ts`
- `lib/platform/document-review.ts`
- `lib/platform/documents.ts`
- `lib/platform/events.ts`
- `lib/platform/map-stats.ts`
- `lib/platform/records.ts`
- `lib/platform/reference-data.ts`
- `lib/platform/rows.ts`
- `lib/platform/storage.ts`
- `lib/platform/submission-service.ts`
- `lib/platform/super-accounts.ts`
- `lib/platform/uploads.ts`
- `lib/platform/validation.ts`
- `lib/platform/workflow-service.ts`
- `lib/utils/transaction.ts`
- `lib/utils/validation.ts`
