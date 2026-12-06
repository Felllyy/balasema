import { AccountForm } from "@/components/assistance/Forms";
import { Breadcrumb } from "@/components/assistance/Shared";
import styles from "@/components/assistance/assistance.module.css";
import { loadAccount } from "@/controllers/Account";
import { logoutAction } from "@/lib/assistance/actions";
import { unifiedLogoutAction } from "@/lib/auth/actions";
import { homePathForAuth, roleBadgeLabel } from "@/lib/auth/types";
import {
  ArrowRight,
  BadgeCheck,
  Compass,
  Landmark,
  LogOut,
  MessagesSquare,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Akun" };
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AccountPage(props: Parameters<typeof loadAccount>[0]) {
  const model = await loadAccount(props);
  if (model.screen === "administrator") {
    const { auth } = model;
    return (
      <main className={styles.page}>
        <Breadcrumb current="Akun" />
        <div className={styles.intro}>
          <span className={styles.eyebrow}>
            <ShieldCheck size={14} /> {roleBadgeLabel(auth)}
          </span>
          <h1>Halo, {auth.name}.</h1>
          <p>Sesi administrator Anda aktif dan tersinkronisasi di seluruh halaman CIVITOWN.</p>
        </div>
        <section className={styles.accountSummary}>
          <div className={styles.userStamp}>
            <Landmark size={34} />
          </div>
          <div className={styles.profileText}>
            <h2>{auth.name}</h2>
            <p>
              @{auth.username} · {auth.title}
              {auth.institutionName ? ` · ${auth.institutionName}` : ""}
            </p>
          </div>
          <form action={unifiedLogoutAction}>
            <button className={styles.secondary}>
              Keluar <LogOut size={16} />
            </button>
          </form>
        </section>
        <div className={styles.profileNext}>
          <ShieldCheck size={22} />
          <div>
            <h2>
              {auth.role === "super_admin" ? "Dasbor Super Admin" : `Dasbor ${auth.institutionShortName}`}
            </h2>
            <p>Kelola antrean permohonan, verifikasi berkas, dan tindak lanjut sesuai kewenangan Anda.</p>
          </div>
          <Link className={styles.primary} href={homePathForAuth(auth)}>
            Buka dasbor <ArrowRight size={16} />
          </Link>
        </div>
        <div className={styles.profileNext}>
          <Compass size={22} />
          <div>
            <h2>Desa 3D CIVITOWN</h2>
            <p>Kembali ke peta desa 3D dengan fokus otomatis pada kewenangan akun Anda.</p>
          </div>
          <Link className={styles.secondary} href="/">
            Jelajahi desa <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }
  if (model.screen === "member") {
    const { auth, requests } = model;
    return (
      <main className={styles.page}>
        <Breadcrumb current="Akun" />
        <div className={styles.intro}>
          <span className={styles.eyebrow}>
            <UserRound size={14} /> Akun CIVITOWN
          </span>
          <h1>Halo, {auth.name}.</h1>
          <p>Kelola akses ke ruang pendampingan dan layanan UMKM Anda.</p>
        </div>
        <section className={styles.accountSummary}>
          <div className={styles.userStamp}>
            <UserRound size={36} />
          </div>
          <div className={styles.profileText}>
            <h2>{auth.name}</h2>
            <p>
              @{auth.username} · {auth.role === "petugas" ? "Petugas CIVITOWN" : "Akun warga"}
            </p>
          </div>
          <form action={logoutAction}>
            <button className={styles.secondary}>
              Keluar <LogOut size={16} />
            </button>
          </form>
        </section>
        {auth.role === "warga" && (
          <div className={styles.profileNext}>
            <BadgeCheck size={22} />
            <div>
              <h2>Dasbor UMKM & Perizinan</h2>
              <p>Kelola profil usaha, ajukan perizinan, pantau status, dan unduh dokumen resmi Anda.</p>
            </div>
            <Link className={styles.primary} href="/dasbor">
              Buka dasbor UMKM <ArrowRight size={16} />
            </Link>
          </div>
        )}
        <div className={styles.profileNext}>
          <MessagesSquare size={22} />
          <div>
            <h2>Ruang pendampingan</h2>
            <p>
              {requests.length} permohonan{" "}
              {auth.role === "petugas" ? "di antrean dan riwayat." : "di riwayat Anda."}
            </p>
          </div>
          <Link className={styles.secondary} href="/pendampingan">
            Buka ruang <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }
  const { back, register, switchUrl } = model;
  return (
    <main className={styles.page}>
      <Breadcrumb current="Akun" />
      <div className={styles.authLayout}>
        <aside className={styles.authArt}>
          <div className={styles.authTag}>
            <MessagesSquare size={18} /> Ruang pendampingan
          </div>
          <div className={styles.tickets} aria-hidden>
            <div className={styles.ticketBack} />
            <div className={styles.ticketFront}>
              <i />
              <b />
              <b />
              <b />
              <span>
                <BadgeCheck size={36} strokeWidth={1.6} />
              </span>
            </div>
          </div>
          <div className={styles.authDescription}>
            <h2>Pendampingan untuk usaha Anda.</h2>
            <p>Diskusikan langkah perizinan dengan petugas CIVITOWN dan simpan riwayatnya dalam satu akun.</p>
          </div>
        </aside>
        <section className={styles.authForm}>
          <span className={styles.eyebrow}>
            <UserRound size={14} /> Akun CIVITOWN
          </span>
          <h1>{register ? "Buat akun warga" : "Selamat datang"}</h1>
          <p>
            {register
              ? "Gunakan nama panggilan dan pilih nama pengguna untuk mengakses pendampingan."
              : "Masuk untuk mengajukan pendampingan atau membaca balasan petugas."}
          </p>
          <AccountForm key={register ? "register" : "login"} register={register} back={back} />
          <p className={styles.switch}>
            {register ? "Sudah punya akun?" : "Belum punya akun?"}{" "}
            <Link href={switchUrl}>{register ? "Masuk" : "Daftar sebagai warga"}</Link>
          </p>
          <p className={styles.switch} style={{ marginTop: 8 }}>
            Administrator Instansi atau Super Admin?{" "}
            <Link href="/masuk?peran=admin">Masuk melalui Portal Terpadu</Link>
          </p>
        </section>
      </div>
    </main>
  );
}
