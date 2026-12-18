# BALESEMA · Platform Layanan Digital & Perizinan UMKM Semarang Berbasis Desa 3D Interaktif

![Desa Layanan 3D BALESEMA](public/world/overview.webp)

**BALESEMA** (*Bale Semarang*) adalah platform pelayanan pemerintahan digital (*Smart Governance*) dan perizinan berusaha UMKM terpadu khas Semarang berbasis **desa 3D interaktif**. Aplikasi ini menggabungkan eksplorasi spasial 7 gedung layanan pemerintah, portal autentikasi terpusat dengan kontrol akses ketat berbasis peran dan instansi (**RBAC + IBAC**), alur pengajuan hingga penerbitan dokumen resmi ber-QR, ruang pendampingan warga, serta dasbor administratif terisolasi untuk 5 instansi pemerintah dan Super Admin.

> Dibangun dengan **Next.js 16 (App Router + Turbopack)**, **React 19**, **TypeScript Strict**, **Tailwind CSS v4**, **Three.js / React Three Fiber**, dan **Node.js 24 Native SQLite (`node:sqlite`)** menggunakan arsitektur **MVC (Model-View-Controller)** dan prinsip *clean code*.

---

## Masalah dan Subtema

Subtema: **Smart Governance & Public Service** (SDG 16). Pelaku UMKM sering harus berhadapan dengan beberapa instansi berbeda untuk satu usaha dan sulit mengetahui posisi berkasnya. **BALESEMA** menyatukan pengajuan dalam satu akun, menjaga urutan pemeriksaan di sisi server, memisahkan kewenangan antarinstansi secara ketat, serta menyediakan halaman verifikasi publik agar keaslian dokumen yang terbit dapat diperiksa siapa pun tanpa login.

BALESEMA merupakan purwarupa layanan pemerintahan digital. Dokumen yang diterbitkan ditandai sebagai simulasi, dan tautan ke sistem nasional (OSS BKPM, SPPIRT BPOM, SIHALAL BPJPH, SIMBG, dan Amdalnet) berfungsi sebagai rujukan resmi sesuai kewenangan hukum masing-masing lembaga.

---

## Daftar Isi

- [Fitur Utama](#fitur-utama)
- [7 Gedung 3D & 5 Instansi Pemerintah](#7-gedung-3d--5-instansi-pemerintah)
- [Arsitektur MVC & Clean Code](#arsitektur-mvc--clean-code)
- [Arsitektur Keamanan & Kontrol Akses (RBAC + IBAC)](#arsitektur-keamanan--kontrol-akses-rbac--ibac)
- [Teknologi yang Digunakan](#teknologi-yang-digunakan)
- [Peta Rute & Endpoint API](#peta-rute--endpoint-api)
- [Instalasi & Menjalankan Secara Lokal](#instalasi--menjalankan-secara-lokal)
- [Panduan Membuka di Google Chrome & Aktivasi 3D WebGL (60 FPS)](#panduan-membuka-di-google-chrome--aktivasi-3d-webgl-60-fps)
- [Akun Demo Lokal](#akun-demo-lokal)
- [Variabel Lingkungan](#variabel-lingkungan)
- [Memasang Situs Demo di Server](#memasang-situs-demo-di-server)
- [Provisioning Akun Produksi](#provisioning-akun-produksi)
- [Pengujian & Verifikasi](#pengujian--verifikasi)

---

## Fitur Utama

### 1. Desa Layanan 3D Interaktif (3 Mode Interaksi)
- **Homepage Showcase State (`showcase`)**: Kanvas arsitektural penuh dengan navigasi melayang beridentitas logo Pendopo Semarang **BALESEMA**, rel kendali desa di sisi kiri, tajuk editorial, komposisi kamera 3D asimetris, serta kartu ringkasan berbasis data SQLite aktual.
- **Village Exploration State (`explore`)**: Mode jelajah layar penuh dengan orbit 360°, zoom, kompas arah utara aktif, pergantian suasana **Siang / Senja** (pencahayaan PMREM studio), mode layar penuh, serta panel **Denah Desa** interaktif.
- **Building Focus State (`focus`)**: Fokus kamera presisi ke gedung terpilih di samping kartu informasi instansi, dilengkapi navigasi tur `‹ 1/7 ›`, daftar layanan, kontak & jam operasional Semarang `(024)`, serta badge notifikasi antrean real-time.
- **Role-Aware 3D Environment**:
  - **Masyarakat / UMKM**: Dapat menjelajahi seluruh 7 gedung dan melihat penghitung ajuan miliknya sendiri.
  - **Admin Instansi**: Kamera otomatis fokus ke gedung utama instansinya dengan sorotan aktif dan antrean real-time; gedung di luar kewenangan diredupkan dengan indikator terkunci (`read-only`) tanpa kebocoran data instansi lain.
  - **Super Admin**: Akses terbuka lintas 5 instansi dan 7 gedung dengan tautan langsung ke masing-masing dasbor.
- **Cinematic Scroll Storytelling (`#cerita-desa`)**: Perjalanan kamera 3D mengikuti guliran halaman menuju gedung utama perizinan, pangan, dan halal dengan garis penunjuk SVG dinamis serta transisi fade aman agar kartu tidak menabrak navbar.

### 2. Portal Autentikasi Terpusat (`/masuk`)
- Gerbang masuk terpadu untuk masyarakat/UMKM, petugas pendampingan, dan Admin Instansi. Rute lama `/akun` (bagi tamu) dan `/admin/[institution]/login` diarahkan ke sini.
- Akses **Super Admin** dipisahkan pada `/system-access` (tidak ditautkan dari portal publik, `noindex`), diverifikasi di server terhadap tabel `super_admins`, lengkap dengan batas percobaan login dan audit `super_admin_login`.
- Verifikasi kewenangan dilakukan sepenuhnya di server pada SQLite. Pemilihan instansi di antarmuka tidak pernah otomatis memberikan hak akses.
- Sistem sesi tunggal (*single-session mutual exclusion*) mencegah kebocoran peran saat berganti akun atau berpindah antara dasbor admin dan desa 3D.

### 3. Alur Perizinan UMKM End-to-End (`/dasbor` & `/layanan`)
- **Direktori Layanan (`/layanan`)**: Pencarian kata kunci real-time, filter instansi, filter kategori, pop-up autentikasi bergaya kaca transparan bagi pengunjung belum login, serta dukungan pencarian **tanpa JavaScript** (*progressive enhancement*).
- **Pendaftaran Profil UMKM**: Pop-up modal pendaftaran usaha dengan pencatatan kode KBLI, klasifikasi risiko, skala usaha, lokasi Semarang, dan NIB.
- **Pengajuan Izin & Unggah Berkas**: Formulir 3 langkah dengan unggah berkas per persyaratan lewat modal, pemeriksaan isi berkas di server, dan penyimpanan draf persisten.
- **Pelacakan, Revisi, Notifikasi & Dokumen Terbit**: Lini masa tahap pemeriksaan, lonceng notifikasi real-time di header (angka belum dibaca berkurang saat diklik dan tersimpan di SQLite), unggah ulang revisi, serta unduhan dokumen PDF resmi lengkap dengan kode QR.
- **Urutan Tahap Dijaga Server** ([lib/platform/workflow-rules.ts](lib/platform/workflow-rules.ts)): Permohonan hanya dapat diteruskan ke tahap berikutnya yang sah, dan dokumen hanya terbit di instansi tahap akhir ketika seluruh berkas memenuhi syarat.
- **Verifikasi Publik (`/verifikasi`)**: Siapa pun dapat memasukkan kode validasi (atau memindai QR) tanpa login untuk memeriksa penerbit, masa berlaku, dan urutan tahap pemeriksaan dokumen tanpa membocorkan data pribadi pemilik.

### 4. Dasbor Instansi & Super Admin (`/admin/*`)
- **5 Dasbor Admin Instansi Terisolasi (`/admin/[institution]`)**: Antrean permohonan terfilter status, verifikasi dokumen per berkas, permintaan revisi, penerusan lintas instansi teknis, persetujuan, penerbitan dokumen resmi, serta umpan aktivitas terbaru.
- **Dasbor Super Admin (`/admin/super`)**: KPI global lintas 5 instansi, pemantauan seluruh antrean permohonan, dan log audit sistem.

### 5. Ruang Pendampingan Warga (`/pendampingan`)
- Konsultasi privat antara pelaku UMKM dan petugas **BALESEMA** dengan riwayat percakapan persisten, pembaruan status tiket (`Diajukan`, `Ditinjau`, `Perlu Info`, `Selesai`), serta meja antrean khusus peran `petugas`.

---

## 7 Gedung 3D & 5 Instansi Pemerintah

| No. | ID Gedung | Nama Gedung 3D | Layanan Utama | Instansi Penanggung Jawab | Kode |
| :-: | :--- | :--- | :--- | :--- | :---: |
| `01` | `perizinan` | **Pusat Perizinan** | Nomor Induk Berusaha (NIB) & Pemetaan Risiko OSS | Dinas Penanaman Modal dan Pelayanan Terpadu Satu Pintu | `DPMPTSP` |
| `02` | `umkm` | **Sentra UMKM** | Konsultasi & Pendampingan UMKM | Dinas Koperasi & UMKM | `KOPUKM` |
| `03` | `pangan` | **Layanan Pangan** | Panduan & Rekomendasi SPP-IRT | Dinas Kesehatan | `DINKES` |
| `04` | `halal` | **Paviliun Halal** | Fasilitasi Sertifikasi Halal (SIHALAL) | Dinas Koperasi & UMKM (verifikasi kebersihan oleh DLH) | `KOPUKM` |
| `05` | `informasi` | **Balai Informasi** | Informasi Layanan & Verifikasi KBLI | DPMPTSP | `DPMPTSP` |
| `06` | `bangunan` | **Balai Tata Ruang** | Persyaratan Bangunan (PBG & Tata Ruang) | Dinas Pekerjaan Umum dan Penataan Ruang | `PUPR` |
| `07` | `lingkungan` | **Rumah Lingkungan** | Persetujuan Lingkungan (SPPL UMKM) | Dinas Lingkungan Hidup | `DLH` |

---

## Arsitektur MVC & Clean Code

BALESEMA menerapkan pola **Model-View-Controller (MVC)** secara disiplin di atas Next.js App Router. Lapisan tampilan (`app/` dan `components/`) tidak pernah mengakses SQLite secara langsung; seluruh akses data, validasi peran, dan aturan bisnis dipisahkan pada Controller dan Model per domain.

| Lapisan MVC | Direktori | Tanggung Jawab |
| :--- | :--- | :--- |
| **Model** | `lib/platform/`, `lib/assistance/`, `lib/auth/`, `data/catalog.ts` | Skema & kueri SQLite (`database.ts`, `records.ts`, `businesses.ts`, `applications.ts`, `documents.ts`, `verification.ts`), layanan aturan alur kerja (`workflow-rules.ts`, `workflow-service.ts`, `submission-service.ts`), identitas sesi, dan katalog referensi. |
| **Controller** | `controllers/*.ts`, `app/api/**/route.ts`, `lib/*/actions.ts` | 15 controller halaman (`Home.ts`, `CitizenDashboard.ts`, `InstitutionDashboard.ts`, `AdminApplicationReview.ts`, `SuperAdminDashboard.ts`, `Guide.ts`, `Directory.ts`, `Verification.ts`, dll.), API Route Handlers, serta Server Actions yang memvalidasi sesi, otorisasi RBAC/IBAC, dan membentuk *view model*. |
| **View** | `app/**/page.tsx`, `app/layout.tsx`, `components/**` | Halaman App Router, komponen UI modular, formulir klien, navigasi, serta modul kanvas 3D (`components/world/`). |
| **Utilitas & Aset** | `lib/config/`, `lib/utils/`, `public/`, `scripts/`, `tests/` | Konfigurasi penyimpanan, utilitas transaksi, aset logo & model 3D (`public/world/village.glb`), skrip provisioning, serta suite uji otomatis. |

```mermaid
flowchart TD
  Browser["Browser / Pengguna"] --> Page["View: App Router Page (app/**/page.tsx)"]
  Page --> Controller["Controller: Page Loader (controllers/*.ts)"]
  Controller --> Model["Model & Domain Services (lib/*, data/*)"]
  Controller --> ViewComp["View: Komponen UI & 3D (components/**)"]
  ViewComp --> Browser
  Browser --> Action["Controller: Server Action / API Route"]
  Action --> Service["Domain Service (workflow-service, submission-service)"]
  Service --> Model
  Model --> Storage["SQLite WAL & Penyimpanan Berkas Privat"]
```

### Standar Clean Code Proyek
- **TypeScript Strict**: Seluruh kontrak data antara Controller dan View diturunkan dari tipe fungsi loader tanpa `any` bebas.
- **Pemisahan Batas Server & Klien**: `use client` dibatasi hanya pada interaksi browser (peta 3D, formulir interaktif, modal, notifikasi). Modul database dan sesi tidak pernah diimpor di komponen klien.
- **Otorisasi di Server**: Setiap kueri SQL menggunakan *prepared statements* berparameter dan transaksi atomik untuk perubahan status permohonan.
- **Kode Teruji**: Setiap perubahan diverifikasi dengan `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, dan `npm run test:e2e`.

---

## Arsitektur Keamanan & Kontrol Akses (RBAC + IBAC)

- **Sumber Kebenaran Sesi Tunggal**: `getCurrentAuth()` pada [lib/auth/session.ts](lib/auth/session.ts) memverifikasi cookie `HttpOnly` langsung ke tabel sesi SQLite pada setiap request server.
- **Mutual Exclusion Antar Sesi**: Setiap login baru atau logout memanggil `clearAllAuthCookies()` dan mencabut token sesi sebelumnya agar peran tidak pernah bocor atau berubah saat navigasi.
- **Isolasi Instansi (IBAC)**:
  - Admin instansi diblokir (`403 Forbidden` pada API dan halaman penolakan eksplisit) bila mengakses rute `/admin/[institution]` atau `/api/admin/[institution]/applications` instansi lain.
  - `/api/map-stats` menyaring penghitung gedung sesuai kewenangan peran aktif; gedung di luar kewenangan admin selalu mengembalikan `locked: true` dan `0`.
  - `/api/documents/[id]` dan `/api/issued/[id]` memverifikasi kepemilikan warga, kewenangan instansi terkait, atau peran Super Admin.
- **Security Headers**: Diterapkan di [next.config.ts](next.config.ts) (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `poweredByHeader: false`).

---

## Teknologi yang Digunakan

| Lapisan | Teknologi |
| :--- | :--- |
| Framework & Runtime | Next.js `16.4.6` (App Router, Turbopack, Server Actions), React `19.3.1`, Node.js `24.x` |
| Bahasa & Styling | TypeScript `5.9`, Tailwind CSS `v4`, CSS Modules, Plus Jakarta Sans, DM Sans, Instrument Serif |
| Grafis 3D & Motion | Three.js `0.187`, `@react-three/fiber`, `@react-three/drei`, GLTF + Meshopt (`public/world/village.glb`), Framer Motion |
| Basis Data & PDF | Node.js Built-in SQLite (`node:sqlite`, mode WAL), `pdf-lib`, `qrcode` |
| Ikon & Pengujian | `lucide-react`, Node Test Runner (`node --test`), Playwright E2E (`@playwright/test`) |

---

## Peta Rute & Endpoint API

### Halaman Utama

| Rute | Akses | Deskripsi |
| :--- | :--- | :--- |
| `/` | Publik | Desa 3D BALESEMA, cerita 3D interaktif, dan kurasi layanan (menyesuaikan peran setelah masuk) |
| `/masuk` | Publik | Portal masuk & daftar untuk masyarakat/UMKM, petugas, dan Admin Instansi |
| `/system-access` | Tidak ditautkan | Portal masuk Super Admin (verifikasi server, batas percobaan, audit) |
| `/verifikasi`, `/verifikasi/[kode]` | Publik | Pemeriksaan keaslian dokumen terbit dengan kode validasi / QR |
| `/layanan` | Publik | Direktori 7 layanan usaha dengan pencarian & filter instansi/kategori |
| `/layanan/[id]` | Publik / UMKM | Panduan persyaratan, tahapan verifikasi & formulir pengajuan 3 langkah |
| `/dasbor` | Masyarakat (`warga`) | Dasbor UMKM: ringkasan, profil usaha, layanan, pelacakan, dan pusat dokumen |
| `/dasbor/permohonan/[id]` | Pemilik UMKM | Detail progres permohonan, catatan revisi & unggah ulang berkas |
| `/pendampingan` | Warga / Petugas | Pengajuan konsultasi pendampingan & meja antrean petugas |
| `/akun` | Terautentikasi | Ringkasan profil & sesi akun |
| `/admin` | Publik / Admin | Portal ringkasan 5 instansi pemerintah |
| `/admin/[institution]` | Admin Instansi / Super Admin | Dasbor antrean verifikasi terisolasi sesuai kewenangan instansi |
| `/admin/[institution]/permohonan/[id]` | Admin Instansi / Super Admin | Verifikasi berkas, permintaan revisi, penerusan lintas instansi & penerbitan dokumen |
| `/admin/super` | Super Admin | Dasbor kendali lintas 5 instansi & jejak audit sistem |

### API Routes

| Endpoint | Metode | Proteksi & Fungsi |
| :--- | :---: | :--- |
| `/api/auth/me` | `GET` | Mengembalikan identitas `AuthIdentity` aktif (`401` bila belum login) |
| `/api/map-stats` | `GET` | Statistik badge 7 gedung tersaring per peran/instansi (`401` bila belum login) |
| `/api/admin/[institution]/applications` | `GET` | Daftar permohonan milik instansi tertentu (`401` tamu, `403` lintas instansi/warga) |
| `/api/uploads` | `GET` `POST` | Daftar dan simpan berkas draf (warga, maks. 5 MB per berkas) |
| `/api/uploads/[id]` | `DELETE` | Hapus berkas draf milik sendiri |
| `/api/documents/[id]` | `GET` | Unduh berkas persyaratan (tervalidasi kepemilikan/kewenangan) |
| `/api/issued/[id]` | `GET` | Pratinjau HTML dokumen terbit, atau unduh PDF dengan `?download=1` |

---

## Instalasi & Menjalankan Secara Lokal

### Prasyarat
- **Node.js `24.x`** (wajib `>=24.12.0 <25` karena menggunakan modul bawaan `node:sqlite`)
- **npm `10+`**

### Langkah Menjalankan

```bash
# 1. Clone repositori
git clone https://github.com/Felllyy/balasema.git
cd balasema

# 2. Instal dependensi
npm ci

# 3. (Opsional) Salin konfigurasi lingkungan lokal
cp .env.example .env.local

# 4. Jalankan server pengembangan
npm run dev
```

Aplikasi akan berjalan di **http://localhost:3000**. Pada mode pengembangan (`NODE_ENV !== "production"`), basis data SQLite (`.civitown/assistance.sqlite`) beserta akun demo dan contoh permohonan UMKM Semarang akan otomatis diinisialisasi saat pertama kali diakses.

### Build & Jalankan Mode Produksi

```bash
npm run build
npm run start
```

---

## Panduan Membuka di Google Chrome & Aktivasi 3D WebGL (60 FPS)

BALESEMA merender **Desa 3D Interaktif** menggunakan **WebGL2 (Three.js)** pada **60 FPS VSync** dengan manajemen memori ketat (hanya 1 konteks WebGL2 aktif dalam satu waktu, pin gedung berbasis GPU `translate3d`, dan deteksi otomatis renderer perangkat keras di [components/world/webgl.ts](components/world/webgl.ts)).

### Jika di Google Chrome Muncul `Mode 2D (WebGL nonaktif)` atau 3D Tidak Berputar

Pada sebagian profil Google Chrome (terutama di macOS / MacBook), pengaturan akselerasi grafis bawaan bisa dalam kondisi mati (`GL_VENDOR = Disabled`, `GL_RENDERER = Disabled`). Ketika kondisi itu terjadi, Chrome menonaktifkan WebGL di tingkat browser.

Untuk mengaktifkan tampilan **Desa 3D WebGL penuh (orbit 360°, mobil berjalan, burung terbang, air mancur, dan kamera 3D `#cerita-desa`)** di Google Chrome:

1. Buka tab baru di Google Chrome, lalu ketik alamat berikut pada address bar dan tekan **Enter**:
   ```text
   chrome://settings/system
   ```
2. Aktifkan opsi **"Use graphics acceleration when available"** *(atau dalam bahasa Indonesia: **"Gunakan akselerasi grafis jika tersedia"**)*.
3. Klik tombol **Relaunch** *(Luncurkan ulang)* yang muncul di samping tombol tersebut agar Chrome memulai ulang proses GPU-nya.
4. Setelah Chrome terbuka kembali, buka **http://localhost:3000** lalu lakukan *hard reload* (`Cmd + Shift + R` di macOS atau `Ctrl + Shift + R` di Windows/Linux).
5. Pastikan pada bar kendali bagian bawah peta desa tampil tulisan **`Seret untuk memutar · Klik bangunan`**, yang menandakan mode **3D WebGL2 Hardware** telah aktif penuh di 60 FPS.

### Bagaimana Jika Perangkat / Browser Tidak Mendukung GPU WebGL?
BALESEMA tidak akan memaksa CPU menjalankan WebGL lambat (*SwiftShader*) yang menyebabkan lag 2 sampai 5 FPS. Jika GPU tidak tersedia atau WebGL dinonaktifkan di browser:
- Sistem otomatis menandai `html[data-gpu="software"]` dan beralih ke **Mode Peta 2D Interaktif 60 FPS** (mendukung *drag-to-pan*, zoom gulir/tombol, fokus tiap gedung, suasana Siang/Senja, serta animasi scroll `#cerita-desa` 60 FPS tanpa error console).
- Efek `backdrop-filter` berat secara otomatis dinonaktifkan pada mode CPU agar pengguliran halaman tetap mulus.

---

## Akun Demo Lokal

Akun berikut otomatis dibuat saat menjalankan aplikasi secara lokal (`NODE_ENV !== "production"` atau `CIVITOWN_SEED_DEMO=1`):

| Peran | Instansi | Nama Pengguna | Kata Sandi Default |
| :--- | :--- | :--- | :--- |
| **Masyarakat / UMKM** | - | `warga.demo` | `WargaCivitown2026!` |
| **Petugas Pendampingan** | - | `petugas.demo` | `PetugasCivitown2026!` |
| **Admin Instansi** | DPMPTSP | `admin.dpmptsp` | `CivitownAdmin2026!` |
| **Admin Instansi** | Dinas Koperasi & UMKM | `admin.umkm` | `CivitownAdmin2026!` |
| **Admin Instansi** | Dinas Kesehatan | `admin.dinkes` | `CivitownAdmin2026!` |
| **Admin Instansi** | Dinas Lingkungan Hidup | `admin.dlh` | `CivitownAdmin2026!` |
| **Admin Instansi** | Dinas PUPR | `admin.pupr` | `CivitownAdmin2026!` |
| **Super Admin** | Lintas 5 Instansi | `superadmin` | `SuperAdminCivitown2026!` |

> **Catatan Keamanan**: Kata sandi bawaan di atas hanya berlaku saat pengembangan lokal. Di lingkungan produksi, akun contoh hanya dibuat apabila `CIVITOWN_SEED_DEMO=1`, dan akun tanpa kata sandi dari variabel lingkungan akan diberi kata sandi acak. Untuk Super Admin di produksi, selalu setel `CIVITOWN_SUPER_ADMIN_PASSWORD`.

---

## Variabel Lingkungan

Lihat [.env.example](.env.example) untuk contoh konfigurasi dasar (nama variabel lingkungan `CIVITOWN_*` dipertahankan untuk kompatibilitas mundur):

| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `CIVITOWN_DB_PATH` | `.civitown/assistance.sqlite` | Path file basis data SQLite persisten |
| `CIVITOWN_SEED_DEMO` | *(kosong)* | Set `1` untuk mengaktifkan data & akun demo pada produksi |
| `CIVITOWN_ADMIN_BOOTSTRAP_PASSWORD` | `CivitownAdmin2026!` *(dev)* | Kata sandi awal 5 akun Admin Instansi saat provisioning |
| `CIVITOWN_SUPER_ADMIN_PASSWORD` | `SuperAdminCivitown2026!` *(dev)* | Kata sandi awal akun Super Admin saat provisioning |
| `CIVITOWN_DEMO_CITIZEN_PASSWORD` | `WargaCivitown2026!` *(dev)* | Kata sandi akun demo warga saat seeding |
| `CIVITOWN_DEMO_STAFF_PASSWORD` | `PetugasCivitown2026!` *(dev)* | Kata sandi akun demo petugas pendampingan |
| `CIVITOWN_PUBLIC_URL` | *(alamat permintaan)* | Alamat publik situs untuk tautan QR dokumen terbit |
| `CIVITOWN_STAFF_USERNAME` | - | Username petugas untuk `scripts/provision-staff.mjs` |
| `CIVITOWN_STAFF_PASSWORD` | - | Kata sandi petugas untuk `scripts/provision-staff.mjs` |
| `CIVITOWN_STAFF_NAME` | `Petugas BALESEMA` | Nama tampilan petugas pendampingan |

---

## Memasang Situs Demo di Server

Data dan berkas unggahan disimpan lokal pada disk, sehingga pilih server dengan **volume permanen** dan **Node.js 24** (VPS atau kontainer bervolume).

```bash
npm ci
npm run build
CIVITOWN_DB_PATH=/data/balesema.sqlite \
CIVITOWN_SEED_DEMO=1 \
CIVITOWN_PUBLIC_URL=https://alamat-situs-anda \
npm run start
```

Jalankan satu proses per basis data, pasang HTTPS di depan aplikasi (diperlukan oleh cookie sesi `Secure` di produksi), dan izinkan ukuran unggahan minimal 6 MB pada reverse proxy.

---

## Provisioning Akun Produksi

```bash
# Provisioning 5 Admin Instansi + Super Admin
CIVITOWN_DB_PATH=/path/to/balesema.sqlite \
CIVITOWN_ADMIN_BOOTSTRAP_PASSWORD="GantiPasswordAdminKuat!" \
CIVITOWN_SUPER_ADMIN_PASSWORD="GantiPasswordSuperAdminKuat!" \
node scripts/provision-institution-admins.mjs

# Provisioning Petugas Pendampingan
CIVITOWN_DB_PATH=/path/to/balesema.sqlite \
CIVITOWN_STAFF_USERNAME="petugas.utama" \
CIVITOWN_STAFF_PASSWORD="GantiPasswordPetugasKuat!" \
CIVITOWN_STAFF_NAME="Petugas Pendampingan BALESEMA" \
node scripts/provision-staff.mjs
```

---

## Pengujian & Verifikasi

```bash
# Pemeriksaan ESLint
npm run lint

# Pemeriksaan TypeScript + route types Next.js
npm run typecheck

# Unit test domain pendampingan & penghitung antrean 7 gedung
npm test

# Build produksi
npm run build

# Pengujian End-to-End Playwright pada basis data terisolasi
npm run test:e2e
```

Ringkasan suite Playwright di direktori `tests/`:
- `tests/village.spec.ts`: 7 target kamera gedung 3D, transisi 3 state beranda, fallback 2D, pencarian, mobile sheet, dan direktori tanpa JavaScript.
- `tests/auth-rbac.spec.ts`: Portal autentikasi terpusat, penolakan spoofing instansi, persistensi peran lintas navigasi & refresh, isolasi RBAC/IBAC, dan Super Admin.
- `tests/uploads.spec.ts`: Modal unggah, validasi isi berkas, simpan/ganti/hapus, proteksi klik ganda, dan hak akses berkas.
- `tests/platform.spec.ts`: Siklus penuh pendaftaran UMKM, pengajuan izin, revisi berkas, penerusan lintas instansi, penerbitan dokumen, dan pembaruan badge 3D.
- `tests/assistance.spec.ts`: Konsultasi pendampingan privat warga dan petugas beserta riwayat percakapan.
