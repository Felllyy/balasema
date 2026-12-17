import platform from "@/components/platform/platform.module.css";
import VerifyForm from "@/components/verification/VerifyForm";
import { ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Periksa dokumen",
  description: "Masukkan kode validasi untuk melihat penerbit, masa berlaku, dan tahap yang dilalui dokumen CIVITOWN.",
};

export default function VerifyPage() {
  return (
    <main className={platform.page}>
      <nav aria-label="Jejak navigasi" className={platform.crumb}>
        <Link href="/">Desa</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">Periksa dokumen</span>
      </nav>
      <header className={platform.hero}>
        <div>
          <h1>Periksa dokumen</h1>
          <p>
            Pastikan sebuah dokumen CIVITOWN memang terbit dari instansinya dan sudah melewati tahap
            pemeriksaan. Tidak perlu masuk akun.
          </p>
        </div>
      </header>
      <section className={platform.card} aria-label="Periksa kode validasi">
        <VerifyForm />
      </section>
    </main>
  );
}
