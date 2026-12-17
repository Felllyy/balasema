import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import platform from "@/components/platform/platform.module.css";
import styles from "./verification.module.css";

async function openVerification(form: FormData) {
  "use server";
  const code = String(form.get("kode") ?? "")
    .trim()
    .toUpperCase()
    .slice(0, 40);
  redirect(code ? `/verifikasi/${encodeURIComponent(code)}` : "/verifikasi");
}

export default function VerifyForm({ defaultValue = "" }: { defaultValue?: string }) {
  return (
    <form action={openVerification} className={styles.form}>
      <label htmlFor="kode-validasi">Kode validasi</label>
      <div>
        <input
          id="kode-validasi"
          name="kode"
          required
          defaultValue={defaultValue}
          placeholder="CVT-1A2B3C4D"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
        />
        <button type="submit" className={platform.primary}>
          Periksa dokumen <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
      <small>Kode tercetak di bagian bawah dokumen, di sebelah QR.</small>
    </form>
  );
}
