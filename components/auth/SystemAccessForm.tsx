"use client";

import { useActionState, useState } from "react";
import { AlertCircle, ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { centralSuperAdminAuthAction, type AuthActionState } from "@/lib/auth/actions";
import styles from "./portal.module.css";

const initialState: AuthActionState = {};

/**
 * Formulir masuk koordinator lintas instansi. Halaman ini tidak ditautkan dari portal publik, tetapi
 * kerahasiaan URL bukan pengaman: centralSuperAdminAuthAction memverifikasi kredensial di server,
 * membatasi percobaan, dan mencatat setiap login Super Admin ke riwayat audit.
 */
export default function SystemAccessForm() {
  const [state, action, pending] = useActionState(centralSuperAdminAuthAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className={styles.systemPage}>
      <section className={styles.systemCard} aria-labelledby="system-access-title">
        <div className={styles.formHeader}>
          <span className={styles.formEyebrow}>
            <ShieldCheck size={13} aria-hidden="true" /> Akses sistem
          </span>
          <h1 id="system-access-title">Koordinator lintas instansi</h1>
          <p>Hanya untuk akun Super Admin yang sudah terdaftar. Akun ini tidak dapat dibuat lewat pendaftaran.</p>
        </div>

        <form action={action} className={styles.form} noValidate>
          {state.message && (
            <div className={styles.alertError} role="alert">
              <AlertCircle size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{state.message}</span>
            </div>
          )}

          <div className={styles.field}>
            <label htmlFor="system-username">Nama pengguna</label>
            <input
              id="system-username"
              name="username"
              type="text"
              required
              autoComplete="username"
              defaultValue={state.values?.username ?? ""}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="system-password">Kata sandi</label>
            <div className={styles.passwordWrap}>
              <input
                id="system-password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className={styles.eyeBtn}
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <p className={styles.securityNote}>
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Percobaan masuk dibatasi, dan setiap aktivitas tercatat dalam riwayat audit.</span>
          </p>

          <button type="submit" className={styles.submitBtn} disabled={pending}>
            {pending ? "Memverifikasi..." : "Masuk"}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </form>
      </section>
    </main>
  );
}
