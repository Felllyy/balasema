import { Breadcrumb } from "@/components/assistance/Shared";
import styles from "@/components/assistance/assistance.module.css";
import { loadAccount } from "@/controllers/Account";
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
          <p>Sesi administrator Anda aktif dan tersinkronisasi di seluruh halaman BALESEMA.</p>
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
        <section className={styles.profileGrid} aria-label="Pintasan akun administrator">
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
              <h2>Desa 3D BALESEMA</h2>
              <p>Kembali ke peta desa 3D dengan fokus otomatis pada kewenangan akun Anda.</p>
            </div>
            <Link className={styles.secondary} href="/">
              Jelajahi desa <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>
    );
  }
  const { auth, requests } = model;
  return (
    <main className={styles.page}>
      <Breadcrumb current="Akun" />
      <div className={styles.intro}>
        <span className={styles.eyebrow}>
          <UserRound size={14} /> Akun BALESEMA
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
            @{auth.username} · {auth.role === "petugas" ? "Petugas BALESEMA" : "Akun warga"}
          </p>
        </div>
        <form action={unifiedLogoutAction}>
          <button className={styles.secondary}>
            Keluar <LogOut size={16} />
          </button>
        </form>
      </section>
      <section className={styles.profileGrid} aria-label="Pintasan layanan akun">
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
      </section>
    </main>
  );
}
