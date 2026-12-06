import { ReplyForm } from "@/components/assistance/Forms";
import { Breadcrumb, StatusBadge } from "@/components/assistance/Shared";
import styles from "@/components/assistance/assistance.module.css";
import { loadRequest } from "@/controllers/Request";
import { formatDate, serviceName, statusLabels } from "@/lib/assistance/display";
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  CornerDownRight,
  MessageCircle,
  NotebookPen,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { randomUUID } from "node:crypto";

export const metadata: Metadata = { title: "Detail permohonan", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function RequestPage(props: Parameters<typeof loadRequest>[0]) {
  const model = await loadRequest(props);
  const { account, id, query, request, events } = model;
  return (
    <main className={styles.page}>
      <Breadcrumb parent current="Detail permohonan" />
      {query.dikirim === "1" && account.id === request.ownerId && request.status === "diajukan" && (
        <div className={styles.receipt} role="status">
          <CheckCircle2 size={21} />
          <div>
            <strong>Permohonan Anda terkirim.</strong>
            <p>Simpan nomor permohonan ini. Buka halaman ini kembali untuk melihat balasan petugas.</p>
          </div>
        </div>
      )}
      <header className={styles.intro}>
        <div className={styles.detailMeta}>
          <span className={styles.eyebrow}>
            <NotebookPen size={15} /> Detail permohonan
          </span>
          <StatusBadge value={request.status} />
        </div>
        <h1 className={styles.topic}>{request.subject}</h1>
        <p>{serviceName(request.service)}</p>
      </header>
      <div className={styles.detailLayout}>
        <div>
          <section className={styles.card}>
            <div className={styles.sectionTitle}>
              <ClipboardList size={20} />
              <h2>Pertanyaan warga</h2>
            </div>
            <p className={styles.preserved}>{request.body}</p>
            <small className={styles.muted}>
              Dikirim oleh {request.ownerName} · {formatDate(request.createdAt, true)}
            </small>
          </section>
          <section className={styles.card}>
            <div className={styles.sectionTitle}>
              <MessageCircle size={20} />
              <h2>Percakapan dan status</h2>
            </div>
            <ol className={styles.timeline}>
              {events.map((event) => (
                <li key={event.id}>
                  <i className={styles.timelineDot} data-staff={event.role === "petugas"} />
                  <div>
                    <div className={styles.eventMeta}>
                      <strong>{event.name}</strong>
                      {event.role === "petugas" && (
                        <span className={styles.staffLabel}>
                          <BadgeCheck size={13} /> Petugas
                        </span>
                      )}
                      <time dateTime={new Date(event.createdAt).toISOString()}>
                        {formatDate(event.createdAt, true)}
                      </time>
                    </div>
                    {event.status && (
                      <div className={styles.eventStatus}>
                        <CornerDownRight size={14} />
                        Status · {statusLabels[event.status]}
                      </div>
                    )}
                    {event.body && <p className={styles.preserved}>{event.body}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
          {request.status !== "selesai" && (
            <section className={styles.card}>
              <h2>Tanggapi permohonan</h2>
              <ReplyForm
                key={events.at(-1)?.id}
                id={id}
                status={request.status}
                role={account.role}
                actionKey={randomUUID()}
              />
            </section>
          )}
        </div>
        <aside className={styles.detailAside}>
          <h2>Ringkasan permohonan</h2>
          <dl>
            <dt>Nomor permohonan</dt>
            <dd className={styles.number}>CT-{request.id}</dd>
            <dt>Pemohon</dt>
            <dd>{request.ownerName}</dd>
            <dt>Terakhir diperbarui</dt>
            <dd>{formatDate(request.updatedAt, true)}</dd>
          </dl>
          <Link href={"/layanan/" + request.service}>
            Buka panduan layanan <ArrowUpRight size={15} />
          </Link>
          <Link href="/pendampingan">
            <ArrowLeft size={15} /> Kembali ke pendampingan
          </Link>
        </aside>
      </div>
    </main>
  );
}
