import { RequestForm } from "@/components/assistance/Forms";
import { Breadcrumb, StatusBadge, Steps } from "@/components/assistance/Shared";
import styles from "@/components/assistance/assistance.module.css";
import { loadAssistance } from "@/controllers/Assistance";
import { services } from "@/data/catalog";
import { formatDate, serviceName, statusLabels } from "@/lib/assistance/display";
import { type CaseSummary } from "@/lib/assistance/store";
import { homePathForAuth, roleBadgeLabel } from "@/lib/auth/types";
import {
  ArrowDown,
  ArrowRight,
  ClipboardList,
  Inbox,
  LogIn,
  MessagesSquare,
  NotebookPen,
  Plus,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { randomUUID } from "node:crypto";

export const metadata: Metadata = { title: "Pendampingan" };
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function History({ entries, staff }: { entries: CaseSummary[]; staff: boolean }) {
  return (
    <div className={styles.history}>
      {entries.length ? (
        entries.map((row) => (
          <Link key={row.id} href={"/pendampingan/" + row.id} className={styles.caseLink}>
            <div>
              <span className={styles.caseCategory}>{serviceName(row.service)}</span>
              <strong>{row.subject}</strong>
              <small>
                {staff ? row.ownerName + " · " : ""}
                {formatDate(row.updatedAt)}
              </small>
            </div>
            <StatusBadge value={row.status} />
            <ArrowRight size={17} aria-hidden />
          </Link>
        ))
      ) : (
        <div className={styles.empty}>
          <Inbox size={26} strokeWidth={1.5} />
          <strong>{staff ? "Antrean ini kosong" : "Belum ada permohonan"}</strong>
          <span>
            {staff
              ? "Permohonan yang sesuai dengan pilihan Anda akan tampil di sini."
              : "Permohonan yang Anda kirim akan muncul di sini."}
          </span>
        </div>
      )}
    </div>
  );
}

export default async function AssistancePage(props: Parameters<typeof loadAssistance>[0]) {
  const model = await loadAssistance(props);
  if (model.screen === "restricted") {
    const { auth } = model;
    return (
      <main className={styles.page}>
        <Breadcrumb current="Pendampingan" />
        <header className={styles.intro}>
          <span className={styles.eyebrow}>
            <ShieldCheck size={15} /> {roleBadgeLabel(auth)}
          </span>
          <h1>Ruang pendampingan warga</h1>
          <p>
            Anda masuk sebagai {auth.name} ({roleBadgeLabel(auth)}). Ruang konsultasi pendampingan
            diperuntukkan bagi masyarakat/UMKM dan petugas pendampingan BALESEMA.
          </p>
        </header>
        <section className={styles.card}>
          <h2>Kembali ke workspace administratif Anda</h2>
          <p className={styles.cardLead}>
            Kelola permohonan perizinan instansi Anda melalui dasbor admin atau jelajahi desa 3D.
          </p>
          <div className={styles.actions}>
            <Link className={styles.primary} href={homePathForAuth(auth)}>
              Buka Dasbor Anda <ArrowRight size={16} />
            </Link>
            <Link className={styles.secondary} href="/">
              Jelajahi Desa 3D
            </Link>
          </div>
        </section>
      </main>
    );
  }
  const { account, preset, login, staff, entries, statusFilter, visible } = model;
  return (
    <main className={styles.page}>
      <Breadcrumb current="Pendampingan" />
      <header className={styles.intro} data-animate="mask" data-delay="0">
        <span className={styles.eyebrow}>
          <MessagesSquare size={15} /> Pendampingan BALESEMA
        </span>
        <h1>{staff ? "Meja petugas" : "Ruang pendampingan"}</h1>
        <p>
          {staff
            ? "Tinjau permohonan warga, jawab pertanyaan, dan perbarui status pendampingan."
            : "Butuh arahan untuk legalitas usaha? Ceritakan kebutuhan Anda dan ikuti tanggapan petugas BALESEMA."}
        </p>
      </header>
      {staff ? (
        <section className={styles.card} data-animate="rise" data-delay="60">
          <div className={styles.sectionTitle}>
            <Inbox size={21} />
            <h2>Antrean permohonan</h2>
            <span className={styles.count}>{entries.length}</span>
          </div>
          <form className={styles.filters}>
            <label htmlFor="status">Filter status</label>
            <select id="status" name="status" defaultValue={statusFilter ?? ""}>
              <option value="">Semua status</option>
              {Object.entries(statusLabels).map(([id, text]) => (
                <option value={id} key={id}>
                  {text}
                </option>
              ))}
            </select>
            <button className={styles.secondary}>Terapkan</button>
          </form>
          <History entries={visible} staff />
        </section>
      ) : (
        <>
          {account && (
            <nav
              className={styles.roomNav}
              aria-label="Isi ruang pendampingan"
              data-animate="rise"
              data-delay="50"
            >
              <a href="#formulir">
                <Plus size={16} />
                Ajukan permohonan
              </a>
              <a href="#riwayat">
                <ArrowDown size={15} />
                Riwayat ({entries.length})
              </a>
              <Link href="/akun">
                <UserRound size={15} />
                {account.name}
              </Link>
            </nav>
          )}
          <div className={styles.layout}>
            <section className={styles.card} id="formulir" data-animate="card" data-delay="70">
              <span className={styles.iconTile}>
                <NotebookPen size={23} strokeWidth={1.7} />
              </span>
              <h2>{account ? "Ajukan permohonan" : "Mulai pendampingan"}</h2>
              <p className={styles.cardLead}>
                {account
                  ? "Tuliskan satu kebutuhan usaha agar petugas dapat menanggapi dengan tepat."
                  : "Masuk dengan akun warga untuk mengirim pertanyaan dan memantau jawabannya."}
              </p>
              {account ? (
                <RequestForm
                  options={services.map(({ id, title }) => ({ id, title }))}
                  preset={preset?.id ?? ""}
                  actionKey={randomUUID()}
                />
              ) : (
                <>
                  {preset && (
                    <div className={styles.selectedService}>
                      <ClipboardList size={17} />
                      <span>
                        Layanan pilihan<strong>{preset.title}</strong>
                      </span>
                    </div>
                  )}
                  <div className={styles.actions}>
                    <Link className={styles.primary} href={login}>
                      Masuk untuk mengajukan <LogIn size={17} />
                    </Link>
                    <Link className={styles.secondary} href={login + "&mode=daftar"}>
                      Buat akun warga <ArrowRight size={16} />
                    </Link>
                  </div>
                  <p className={styles.guestFooter}>
                    Panduan layanan tetap dapat diakses melalui <Link href="/layanan">direktori layanan</Link>
                    .
                  </p>
                </>
              )}
            </section>
            <Steps />
          </div>
          {account && (
            <section className={styles.historySection} id="riwayat" data-animate="rise">
              <div className={styles.sectionTitle}>
                <ClipboardList size={21} />
                <h2>Riwayat permohonan</h2>
                <span className={styles.count}>{entries.length}</span>
              </div>
              <History entries={entries} staff={false} />
            </section>
          )}
        </>
      )}
    </main>
  );
}
