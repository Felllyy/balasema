# CIVITOWN — Platform Layanan Digital & Perizinan UMKM Berbasis Desa 3D Interaktif

![Desa Layanan 3D CIVITOWN](public/world/overview.webp)

**CIVITOWN** (*Civic Town*) adalah platform pelayanan pemerintahan digital dan perizinan berusaha UMKM terpadu berbasis **desa 3D interaktif**. Aplikasi ini menggabungkan eksplorasi spasial 7 gedung layanan instansi pemerintah, portal autentikasi terpusat dengan kontrol akses ketat berbasis peran dan instansi (**RBAC + IBAC**), alur pengajuan hingga penerbitan dokumen resmi UMKM, ruang pendampingan warga, serta dasbor administratif terisolasi untuk 5 instansi pemerintah dan Super Admin.

> Dibangun dengan **Next.js 16 (App Router + Turbopack)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Three.js / React Three Fiber**, dan **Node.js 24 Native SQLite (`node:sqlite`)**.

---

## Masalah dan Subtema

Subtema: **Smart Governance & Public Service** (SDG 16). Pelaku UMKM berhadapan dengan beberapa instansi untuk satu usaha dan sulit mengetahui posisi berkasnya. CIVITOWN menyatukan pengajuan dalam satu akun, menjaga urutan pemeriksaan di server, dan menyediakan halaman publik untuk memeriksa dokumen yang terbit.

CIVITOWN adalah purwarupa. Dokumen yang diterbitkannya ditandai sebagai simulasi, dan tautan ke OSS, BPOM, BPJPH, SIMBG, serta Amdalnet bersifat rujukan, bukan integrasi data.

---

## Daftar Isi

- [Fitur Utama](#fitur-utama)
- [7 Gedung 3D & 5 Instansi Pemerintah](#7-gedung-3d--5-instansi-pemerintah)
- [Arsitektur Keamanan & Kontrol Akses (RBAC + IBAC)](#arsitektur-keamanan--kontrol-akses-rbac--ibac)
- [Teknologi yang Digunakan](#teknologi-yang-digunakan)
- [Struktur Direktori](#struktur-direktori)
- [Peta Rute & Endpoint API](#peta-rute--endpoint-api)
- [Instalasi & Menjalankan Secara Lokal](#instalasi--menjalankan-secara-lokal)
- [Akun Demo Lokal](#akun-demo-lokal)
- [Variabel Lingkungan](#variabel-lingkungan)
- [Memasang Situs Demo di Server](#memasang-situs-demo-di-server)
- [Provisioning Akun Produksi](#provisioning-akun-produksi)
- [Pengujian & Verifikasi](#pengujian--verifikasi)

---

## Fitur Utama

### 1. Desa Layanan 3D Interaktif (3 Mode Interaksi)
- **Homepage Showcase State (`showcase`)**: Kanvas arsitektural penuh (`full-viewport`) dengan navigasi pill melayang, rel kendali desa di sisi kiri, headline editorial, komposisi kamera 3D asimetris, 3 kartu ringkasan bento berbasis data SQLite aktual, serta scroll halaman mulus ke bagian kurasi layanan.
- **Village Exploration State (`explore`)**: Mode jelajah layar penuh dengan orbit, zoom, kompas arah utara aktif, pergantian suasana **Siang / Senja** (pencahayaan PMREM studio & 3-titik), mode layar penuh, serta panel **Denah Desa** interaktif.
- **Building Focus State (`focus`)**: Fokus kamera presisi ke gedung terpilih di samping kartu informasi instansi, dilengkapi navigasi tur `‹ 1/7 ›`, daftar layanan, kontak & jam operasional, badge notifikasi real-time dari basis data, serta fallback peta ilustrasi 2D otomatis bila WebGL tidak tersedia.
- **Role-Aware 3D Environment**:
  - **Masyarakat / UMKM**: Dapat menjelajahi seluruh 7 gedung dan melihat penghitung ajuan miliknya sendiri.
  - **Admin Instansi**: Kamera otomatis fokus ke gedung utama instansinya dengan sorotan emerald dan jumlah antrean real-time; gedung di luar kewenangan diredupkan secara visual dengan indikator `🔒 Terkunci` dan panel *read-only* tanpa kebocoran data antrean instansi lain.
  - **Super Admin**: Akses terbuka lintas 5 instansi dan 7 gedung dengan tautan langsung ke masing-masing dasbor.

### 2. Portal Autentikasi Terpusat (`/masuk`)
- Halaman masuk untuk warga, petugas pendampingan, dan Admin Instansi. Alamat lama `/akun` (bagi tamu) dan `/admin/[institution]/login` dialihkan ke sini.
- Super Admin tidak ditawarkan di portal publik. Koordinator masuk lewat `/system-access` (tidak ditautkan dari `/masuk`, `noindex`). Keamanannya tetap di server: kredensial tabel `super_admins`, batas percobaan, dan catatan audit `super_admin_login`. Tidak ada tombol demo tanpa kata sandi untuk Super Admin, dan akun ini tidak dapat dibuat lewat pendaftaran.
- Dalam mode demo, tersedia tombol untuk membuka akun contoh tanpa kata sandi.
- Verifikasi kewenangan dilakukan sepenuhnya di sisi server terhadap basis data SQLite — pemilihan instansi pada antarmuka tidak pernah otomatis memberikan hak akses.
- Sistem sesi tunggal (*single-session mutual exclusion*) mencegah kebocoran peran saat berpindah akun atau navigasi antara dasbor admin dan desa 3D.

### 3. Alur Perizinan UMKM End-to-End (`/dasbor` & `/layanan`)
- **Direktori Layanan Editorial (`/layanan`)**: Grid editorial 6-kolom responsif dengan pencarian kata kunci, filter instansi, filter kategori, estimasi proses, dan dukungan pencarian **tanpa JavaScript** (*progressive enhancement*).
- **Pendaftaran Profil UMKM**: Pencatatan identitas usaha, kode KBLI, klasifikasi risiko, skala usaha, dan NIB.
- **Pengajuan Izin & Unggah Berkas**: Berkas diunggah satu per satu lewat modal di halaman yang sama dan langsung tersimpan di server. Isi berkas diperiksa, bukan hanya ekstensinya. Berkas yang belum dikirim tetap ada setelah halaman dimuat ulang dan dibersihkan setelah 7 hari.
- **Pelacakan, Revisi & Dokumen Terbit**: Lini masa tahap, catatan petugas pada berkas yang perlu diperbaiki, unggah ulang lewat modal yang sama, serta dokumen PDF dengan QR.
- **Urutan tahap dijaga server** ([workflow-rules.ts](lib/platform/workflow-rules.ts)): permohonan hanya dapat diteruskan ke tahap berikutnya, dan dokumen hanya dapat terbit di instansi tahap akhir ketika tidak ada berkas yang ditolak.
- **Pemeriksaan publik (`/verifikasi`)**: Siapa pun dapat memasukkan kode atau memindai QR untuk melihat penerbit, masa berlaku, dan tahap yang dilalui. Nama pemilik dan berkas tidak ditampilkan.

### 4. Dasbor Instansi & Super Admin (`/admin/*`)
- **5 Dasbor Admin Instansi Terisolasi (`/admin/[institution]`)**: Pengelolaan antrean permohonan, peninjauan berkas masuk, permintaan revisi, penerusan lintas instansi teknis, persetujuan, penerbitan dokumen resmi, serta riwayat aktivitas.
- **Dasbor Super Admin (`/admin/super`)**: Ringkasan KPI global lintas 5 instansi, pemantauan seluruh permohonan, dan jejak audit sistem.

### 5. Ruang Pendampingan Warga (`/pendampingan`)
- Konsultasi privat antara pelaku UMKM dan petugas CIVITOWN dengan riwayat percakapan persisten, pembaruan status tiket (`Diajukan`, `Ditinjau`, `Perlu Info`, `Selesai`), serta meja antrean khusus peran `petugas`.

### 6. Scroll Choreography & Pengalaman Editorial Responsif
- Mesin animasi scroll ringan berbasis `IntersectionObserver` + `requestAnimationFrame` ([ScrollChoreography.tsx](components/motion/ScrollChoreography.tsx)) dengan garis progres baca, reveal bertahap, dan parallax teredam pada miniatur 3D (menghormati `prefers-reduced-motion` dan tetap tampil penuh tanpa JavaScript).
- Tata letak simetris terpadu lintas desktop (`1440px`), laptop (`1280px`), tablet (`820px`), hingga mobile (`390px`) dengan nol *horizontal overflow*.

---

## 7 Gedung 3D & 5 Instansi Pemerintah

Setiap layanan memiliki gedung 3D, penanda peta, miniatur, dan target kamera tersendiri, yang dikelola oleh 5 instansi pemerintah berwenang:

| No. | ID Gedung | Nama Gedung 3D | Layanan Utama | Instansi Penanggung Jawab | Kode |
| :-: | :--- | :--- | :--- | :--- | :---: |
| `01` | `perizinan` | **Pusat Perizinan** | Nomor Induk Berusaha (NIB) & Pemetaan Risiko OSS | Dinas Penanaman Modal dan Pelayanan Terpadu Satu Pintu | `DPMPTSP` |
| `02` | `umkm` | **Sentra UMKM** | Konsultasi & Pendampingan UMKM | Dinas Koperasi & UMKM | `KOPUKM` |
| `03` | `pangan` | **Layanan Pangan** | Panduan & Rekomendasi SPP-IRT | Dinas Kesehatan | `DINKES` |
| `04` | `halal` | **Paviliun Halal** | Fasilitasi Sertifikasi Halal (SIHALAL) | Dinas Koperasi & UMKM (pemeriksaan kebersihan oleh DLH) | `KOPUKM` |
| `05` | `informasi` | **Balai Informasi** | Informasi Layanan & Verifikasi KBLI | DPMPTSP | `DPMPTSP` |
| `06` | `bangunan` | **Balai Tata Ruang** | Persyaratan Bangunan (PBG & Tata Ruang) | Dinas Pekerjaan Umum dan Penataan Ruang | `PUPR` |
| `07` | `lingkungan` | **Rumah Lingkungan** | Persetujuan Lingkungan (SPPL UMKM) | Dinas Lingkungan Hidup | `DLH` |

---

## Arsitektur Keamanan & Kontrol Akses (RBAC + IBAC)

- **Sumber Kebenaran Sesi Tunggal**: `getCurrentAuth()` pada [lib/auth/session.ts](lib/auth/session.ts) memverifikasi cookie `HttpOnly` (`civitown_super_sid`, `civitown_admin_sid`, `civitown_sid`) langsung ke tabel sesi SQLite pada setiap request server.
- **Mutual Exclusion Antar Sesi**: Setiap proses login baru atau logout memanggil `clearAllAuthCookies()` dan mencabut token sesi sebelumnya di basis data agar peran tidak pernah tertukar atau kembali menjadi warga secara tidak sengaja.
- **Isolasi Instansi (IBAC)**:
  - Admin instansi diblokir (`403 Forbidden` pada API dan tampilan penolakan eksplisit pada halaman) jika mencoba mengakses rute `/admin/[institution]` atau `/api/admin/[institution]/applications` milik instansi lain.
  - Endpoint `/api/map-stats` hanya mengembalikan penghitung antrean sesuai kewenangan peran aktif; gedung di luar kewenangan admin selalu mengembalikan `locked: true` dan penghitung `0`.
  - Endpoint unduhan `/api/documents/[id]` dan `/api/issued/[id]` memverifikasi kepemilikan warga, kewenangan instansi terkait, atau peran Super Admin.
- **Security Headers**: Dikonfigurasi di [next.config.ts](next.config.ts) (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `poweredByHeader: false`).

---

## Teknologi yang Digunakan

| Lapisan | Teknologi |
| :--- | :--- |
| Framework & Runtime | Next.js `16.4.6` (App Router, Turbopack, Server Actions), React `19.3.1`, Node.js `24.x` |
| Bahasa & Styling | TypeScript `5.9`, Tailwind CSS `v4`, CSS Modules, DM Sans & Instrument Serif |
| Grafis 3D | Three.js `0.187`, `@react-three/fiber`, `@react-three/drei`, GLTF + Meshopt (`public/world/village.glb`) |
| Basis Data | Node.js Built-in SQLite (`node:sqlite`, mode WAL) |
| Ikon | `lucide-react` |
| Pengujian | Node Test Runner (`node --test`) & Playwright E2E (`@playwright/test`) |

---

## Struktur Direktori

Civitown memakai MVC di atas Next.js App Router. Modul data dan layanan dikelompokkan menurut domain agar aturan permohonan dan konsultasi dapat dikembangkan secara terpisah.

| Lokasi | Tanggung jawab |
| --- | --- |
| `app/` | Rute, layout, metadata, CSS, dan View halaman. Fungsi halaman memanggil loader lalu merender hasilnya. |
| `controllers/` | Loader server membaca parameter, memeriksa sesi sesuai rute dan menyiapkan data untuk View. |
| `app/api/**/route.ts`, `lib/*/actions.ts` | Controller HTTP dan Server Actions menerjemahkan input dan hasil operasi menjadi respons, redirect atau pembaruan halaman. |
| `components/` | View bersama, formulir, navigasi dan dunia 3D. Hook `home/useExplorer.ts` mengelola interaksi peta di browser. |
| `data/catalog.ts`, `lib/platform/institutions.ts` | Data referensi layanan dan instansi. |
| `lib/platform/`, `lib/assistance/` | Model per domain. Database, tipe rekaman, kueri dan penyimpanan berkas dipisahkan. Setiap `store.ts` mempertahankan ekspor publik. |
| `lib/platform/*-service.ts` | Aturan pengajuan dan transisi status permohonan. |
| `lib/auth/`, `lib/*/session.ts` | Identitas dan sesi server. |
| `lib/config/`, `lib/utils/` | Konfigurasi penyimpanan, validasi bersama dan transaksi SQLite. |
| `public/`, `scripts/`, `components/world/model/` | Aset, skrip operasional, dan skrip Python pembuat model 3D. |
| `tests/`, `lib/**/*.test.mjs`, `docs/` | Pengujian browser, pengujian domain dan dokumentasi. |

```mermaid
flowchart TD
  Browser --> Page[App Router page]
  Page --> Loader[Controller halaman]
  Loader --> Model[Model domain]
  Loader --> View[JSX dan komponen]
  View --> Browser
  Browser --> Endpoint[Server Action atau Route Handler]
  Endpoint --> Service[Layanan domain]
  Endpoint --> Model
  Service --> Model
  Model --> Storage[SQLite dan berkas privat]
```

### Standar penulisan kode

- Gunakan TypeScript strict, nama komponen PascalCase dan fungsi camelCase. Turunkan tipe properti halaman dari loader agar kontraknya tetap sinkron.
- Batasi `use client` pada interaksi browser. Jangan impor modul database atau sesi server dari komponen klien.
- Validasi input dan otorisasi di server. Gunakan parameter SQL dan transaksi untuk perubahan yang harus berhasil bersama. Pertahankan pesan kesalahan publik tanpa membocorkan detail internal.
- Letakkan aturan khusus di domain terkait. Tambahkan helper bersama jika perilakunya sama dan diuji. Tambahkan tes regresi untuk perubahan alur atau hak akses.
- Jalankan `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build` dan `npm run test:e2e` sebelum penggabungan.

[Laporan refaktor dan inventaris berkas](docs/REFACTOR.md)

## Peta Rute & Endpoint API

### Halaman Utama

| Rute | Akses | Deskripsi |
| :--- | :--- | :--- |
| `/` | Publik | Desa 3D dan kurasi layanan. Isinya menyesuaikan peran setelah masuk |
| `/masuk` | Publik | Masuk dan daftar untuk warga, petugas, dan Admin Instansi |
| `/system-access` | Tidak ditautkan | Masuk Super Admin (verifikasi server, batas percobaan, audit) |
| `/verifikasi`, `/verifikasi/[kode]` | Publik | Pemeriksaan keaslian dokumen terbit |
| `/layanan` | Publik | Direktori 7 layanan usaha dengan pencarian & filter instansi/kategori |
| `/layanan/[id]` | Publik / UMKM | Panduan lengkap persyaratan, tahapan verifikasi & formulir pengajuan |
| `/dasbor` | Masyarakat (`warga`) | Dasbor UMKM: profil usaha, pengajuan, pelacakan, pusat dokumen & notifikasi |
| `/dasbor/permohonan/[id]` | Pemilik UMKM | Detail progres permohonan, catatan revisi & unggah ulang berkas |
| `/pendampingan` | Warga / Petugas | Pengajuan konsultasi pendampingan & meja antrean petugas |
| `/akun` | Terautentikasi | Ringkasan akun |
| `/admin` | Publik / Admin | Portal ringkasan 5 instansi pemerintah |
| `/admin/[institution]` | Admin Instansi / Super Admin | Dasbor antrean verifikasi terisolasi sesuai instansi |
| `/admin/[institution]/permohonan/[id]` | Admin Instansi / Super Admin | Tinjau berkas, minta revisi, teruskan lintas instansi, setujui & terbitkan dokumen |
| `/admin/super` | Super Admin | Dasbor kendali lintas 5 instansi & jejak audit sistem |

### API Routes

| Endpoint | Metode | Proteksi & Fungsi |
| :--- | :---: | :--- |
| `/api/auth/me` | `GET` | Mengembalikan identitas `AuthIdentity` aktif (`401` bila belum login) |
| `/api/map-stats` | `GET` | Statistik badge 7 gedung tersaring per peran/instansi (`401` bila belum login) |
| `/api/admin/[institution]/applications` | `GET` | Daftar permohonan milik instansi tertentu (`401` tamu, `403` lintas instansi/warga) |
| `/api/uploads` | `GET` `POST` | Daftar dan simpan berkas yang belum dikirim (warga, satu berkas per permintaan, maks. 5 MB) |
| `/api/uploads/[id]` | `DELETE` | Hapus berkas yang belum dikirim milik sendiri |
| `/api/documents/[id]` | `GET` | Unduh berkas persyaratan (tervalidasi kepemilikan/kewenangan) |
| `/api/issued/[id]` | `GET` | Pratinjau HTML, atau unduh PDF dengan `?download=1` |

---

## Instalasi & Menjalankan Secara Lokal

### Prasyarat
- **Node.js `24.x`** (wajib `>=24.12.0 <25` karena menggunakan modul bawaan `node:sqlite`)
- **npm `10+`**

### Langkah Menjalankan

```bash
# 1. Clone repositori
git clone https://github.com/Felllyy/civitown.git
cd civitown

# 2. Instal dependensi
npm ci

# 3. (Opsional) Salin konfigurasi lingkungan lokal
cp .env.example .env.local

# 4. Jalankan server pengembangan
npm run dev
```

Aplikasi akan berjalan di **http://localhost:3000**. Pada mode pengembangan (`NODE_ENV !== "production"`), basis data SQLite (`.civitown/assistance.sqlite`) beserta akun demo dan contoh permohonan UMKM akan otomatis diinisialisasi saat pertama kali diakses.

### Build & Jalankan Mode Produksi

```bash
npm run build
npm run start
```

---

## Akun Demo Lokal

Akun berikut otomatis dibuat saat menjalankan aplikasi secara lokal (`NODE_ENV !== "production"` atau `CIVITOWN_SEED_DEMO=1`):

| Peran | Instansi | Nama Pengguna | Kata Sandi Default |
| :--- | :--- | :--- | :--- |
| **Masyarakat / UMKM** | — | `warga.demo` | `WargaCivitown2026!` |
| **Petugas Pendampingan** | — | `petugas.demo` | `PetugasCivitown2026!` |
| **Admin Instansi** | DPMPTSP | `admin.dpmptsp` | `CivitownAdmin2026!` |
| **Admin Instansi** | Dinas Koperasi & UMKM | `admin.umkm` | `CivitownAdmin2026!` |
| **Admin Instansi** | Dinas Kesehatan | `admin.dinkes` | `CivitownAdmin2026!` |
| **Admin Instansi** | Dinas Lingkungan Hidup | `admin.dlh` | `CivitownAdmin2026!` |
| **Admin Instansi** | Dinas PUPR | `admin.pupr` | `CivitownAdmin2026!` |
| **Super Admin** | Lintas 5 Instansi | `superadmin` | `SuperAdminCivitown2026!` |

> **Catatan Keamanan**: Kata sandi di atas hanya berlaku saat pengembangan lokal. Di produksi akun contoh baru dibuat bila `CIVITOWN_SEED_DEMO=1`. Akun tanpa kata sandi dari variabel lingkungan mendapat nilai acak dan hanya dapat dibuka lewat tombol demo di `/masuk`. Super Admin tidak punya tombol demo: di produksi setel `CIVITOWN_SUPER_ADMIN_PASSWORD` agar akun itu dapat dipakai. Dalam mode itu siapa pun dapat membuka akun petugas, jadi jangan gunakan dokumen pribadi asli.

---

## Variabel Lingkungan

Lihat [.env.example](.env.example) untuk contoh konfigurasi dasar:

| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `CIVITOWN_DB_PATH` | `.civitown/assistance.sqlite` | Path file basis data SQLite persisten (arahkan ke volume persisten di produksi) |
| `CIVITOWN_SEED_DEMO` | *(kosong)* | Set `1` jika ingin mengaktifkan data & akun demo pada lingkungan produksi |
| `CIVITOWN_ADMIN_BOOTSTRAP_PASSWORD` | `CivitownAdmin2026!` *(dev)* | Kata sandi awal untuk 5 akun Admin Instansi saat provisioning |
| `CIVITOWN_SUPER_ADMIN_PASSWORD` | `SuperAdminCivitown2026!` *(dev)* | Kata sandi awal untuk akun Super Admin saat provisioning |
| `CIVITOWN_DEMO_CITIZEN_PASSWORD` | `WargaCivitown2026!` *(dev)* | Kata sandi akun demo warga saat seeding |
| `CIVITOWN_DEMO_STAFF_PASSWORD` | `PetugasCivitown2026!` *(dev)* | Kata sandi akun demo petugas pendampingan |
| `CIVITOWN_PUBLIC_URL` | *(alamat permintaan)* | Alamat publik situs untuk QR dokumen |
| `CIVITOWN_STAFF_USERNAME` | — | Username petugas saat menjalankan `scripts/provision-staff.mjs` |
| `CIVITOWN_STAFF_PASSWORD` | — | Kata sandi petugas saat menjalankan `scripts/provision-staff.mjs` |
| `CIVITOWN_STAFF_NAME` | `Petugas CIVITOWN` | Nama tampilan petugas pendampingan |

---

## Memasang Situs Demo di Server

Data dan unggahan disimpan sebagai berkas lokal, jadi pilih server dengan **disk permanen** dan **Node.js 24** (VPS, atau layanan kontainer yang menyediakan volume). Platform fungsi serverless tidak cocok karena berkasnya tidak bertahan.

```bash
npm ci
npm run build
CIVITOWN_DB_PATH=/data/civitown.sqlite \
CIVITOWN_SEED_DEMO=1 \
CIVITOWN_PUBLIC_URL=https://alamat-situs-anda \
npm run start
```

Jalankan satu proses saja untuk satu basis data, pasang HTTPS di depannya (cookie sesi produksi memerlukannya), dan izinkan kiriman minimal 6 MB di reverse proxy. Untuk mengulang data demo, hentikan server lalu hapus isi folder `/data`.

---

## Provisioning Akun Produksi

Untuk menyiapkan akun Admin Instansi, Super Admin, dan Petugas pada lingkungan produksi dengan kata sandi kuat:

```bash
# Provisioning 5 Admin Instansi + Super Admin
CIVITOWN_DB_PATH=/path/to/civitown.sqlite \
CIVITOWN_ADMIN_BOOTSTRAP_PASSWORD="GantiPasswordAdminKuat!" \
CIVITOWN_SUPER_ADMIN_PASSWORD="GantiPasswordSuperAdminKuat!" \
node scripts/provision-institution-admins.mjs

# Provisioning Petugas Pendampingan
CIVITOWN_DB_PATH=/path/to/civitown.sqlite \
CIVITOWN_STAFF_USERNAME="petugas.utama" \
CIVITOWN_STAFF_PASSWORD="GantiPasswordPetugasKuat!" \
CIVITOWN_STAFF_NAME="Petugas Pendampingan CIVITOWN" \
node scripts/provision-staff.mjs
```

---

## Pengujian & Verifikasi

```bash
# Pemeriksaan ESLint
npm run lint

# Pemeriksaan TypeScript + route types Next.js
npm run typecheck

# Unit test workflow pendampingan & penghitung antrean 7 gedung
npm test

# Build produksi
npm run build

# Pengujian End-to-End Playwright (12 skenario pada DB terisolasi)
npm run test:e2e
```

Ringkasan suite Playwright di direktori `tests/`:
- `tests/village.spec.ts` — 7 target kamera gedung 3D, transisi 3 state beranda, fallback 2D, pencarian, mobile sheet, dan direktori tanpa JavaScript.
- `tests/auth-rbac.spec.ts` — Portal autentikasi terpusat, penolakan spoofing instansi, persistensi peran lintas navigasi & refresh, isolasi RBAC/IBAC, dan Super Admin.
- `tests/uploads.spec.ts` — Modal unggah: validasi, penyimpanan, ganti, hapus, klik ganda, hak akses, dan isian yang bertahan setelah ditolak.
- `tests/platform.spec.ts` — Siklus lengkap pendaftaran UMKM, pengajuan izin, revisi berkas, penerusan lintas instansi, penerbitan dokumen, dan pembaruan badge 3D.
- `tests/assistance.spec.ts` — Konsultasi pendampingan privat antara warga dan petugas beserta riwayat percakapan.
