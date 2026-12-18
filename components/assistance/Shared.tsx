import Link from "next/link";
import { Check, ChevronRight, ClipboardList, CornerDownRight, MessageSquare, Route } from "lucide-react";
import type { Status } from "@/lib/assistance/store";
import { statusLabels } from "@/lib/assistance/display";
import styles from "./assistance.module.css";

export function Breadcrumb({ current, parent }: { current: string; parent?: boolean }) {
  return <nav aria-label="Jejak halaman" className={styles.crumb}><Link href="/">Desa</Link><ChevronRight size={14} aria-hidden/>
    {parent && <><Link href="/pendampingan">Pendampingan</Link><ChevronRight size={14} aria-hidden/></>}
    <span aria-current="page">{current}</span></nav>;
}
export function StatusBadge({ value }: { value: Status }) {
  return <span data-status={value} className={styles.status}><i aria-hidden/>{statusLabels[value]}</span>;
}
export function Steps() {
  return <aside className={styles.steps}>
    <div className={styles.sideIcon}><Route size={23} strokeWidth={1.6}/></div>
    <h2>Alur pendampingan</h2>
    <ol>
      <li><ClipboardList size={18}/><div><strong>Kirim permohonan</strong><span>Pilih layanan dan ceritakan kebutuhan usaha Anda.</span></div></li>
      <li><MessageSquare size={18}/><div><strong>Diskusi dengan petugas</strong><span>Baca balasan dan lengkapi informasi jika diperlukan.</span></div></li>
      <li><Check size={18}/><div><strong>Pantau penyelesaian</strong><span>Periksa status dan buka kembali riwayat diskusi kapan saja.</span></div></li>
    </ol>
    <div className={styles.scope}><CornerDownRight size={15}/><p>Pendampingan dilakukan di BALESEMA. Untuk penerbitan izin, gunakan portal pemerintah yang tercantum di panduan.</p></div>
  </aside>;
}
