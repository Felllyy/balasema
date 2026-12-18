"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { AlertCircle, Building2, CheckCircle2, Save } from "lucide-react";
import { saveBusinessAction, type PlatformFormState } from "@/lib/platform/actions";
import {
  businessCategories,
  businessScaleLabels,
  kbliPresets,
  riskLevelLabels,
  type BusinessScale,
  type RiskLevel,
} from "@/lib/platform/institutions";
import type { BusinessRecord } from "@/lib/platform/store";
import styles from "./platform.module.css";
import { useSubmitKeepingValues } from "./useSubmitKeepingValues";

const initialState: PlatformFormState = {};

export default function BusinessForm({
  business,
  submitLabel = "Simpan profil UMKM",
  onSaved,
  onCancel,
}: {
  business?: BusinessRecord;
  submitLabel?: string;
  onSaved?: (message: string) => void;
  onCancel?: () => void;
}) {
  const [state, action, pending] = useActionState(saveBusinessAction, initialState);
  const submit = useSubmitKeepingValues(action);
  const lastSavedStateRef = useRef<PlatformFormState | null>(null);
  const [kbliCode, setKbliCode] = useState(business?.kbliCode ?? "10792");
  const [kbliTitle, setKbliTitle] = useState(business?.kbliTitle ?? "Industri Kue Basah & Makanan Ringan");
  const [riskLevel, setRiskLevel] = useState<RiskLevel>(business?.riskLevel ?? "rendah");
  const [scale, setScale] = useState<BusinessScale>(business?.scale ?? "mikro");

  useEffect(() => {
    if (state.success && onSaved && lastSavedStateRef.current !== state) {
      lastSavedStateRef.current = state;
      onSaved(state.success);
    }
  }, [state, onSaved]);

  return (
    <form action={action} onSubmit={submit} className={styles.form}>
      {business && <input type="hidden" name="id" value={business.id} />}
      <div className={styles.formRow}>
        <div className={styles.field}>
          <label htmlFor={`biz-name-${business?.id ?? "new"}`}>Nama Usaha UMKM</label>
          <input
            id={`biz-name-${business?.id ?? "new"}`}
            name="name"
            required
            minLength={2}
            maxLength={100}
            defaultValue={business?.name}
            placeholder="Contoh: Batik Sekar Lestari"
          />
        </div>
        <div className={styles.field}>
          <label htmlFor={`biz-cat-${business?.id ?? "new"}`}>Kategori Bidang Usaha</label>
          <select
            id={`biz-cat-${business?.id ?? "new"}`}
            name="category"
            defaultValue={business?.category ?? businessCategories[0]}
          >
            {businessCategories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.formRow}>
        <div className={styles.field}>
          <label htmlFor={`biz-preset-${business?.id ?? "new"}`}>Referensi Cepat KBLI</label>
          <select
            id={`biz-preset-${business?.id ?? "new"}`}
            defaultValue={kbliPresets.some((k) => k.code === kbliCode) ? kbliCode : ""}
            onChange={(e) => {
              const found = kbliPresets.find((k) => k.code === e.target.value);
              if (found) {
                setKbliCode(found.code);
                setKbliTitle(found.title);
                setRiskLevel(found.defaultRisk);
              }
            }}
          >
            <option value="">Isi manual atau pilih contoh KBLI…</option>
            {kbliPresets.map((k) => (
              <option key={k.code} value={k.code}>
                {k.code} · {k.title}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.field}>
          <label htmlFor={`biz-risk-${business?.id ?? "new"}`}>Klasifikasi Risiko Usaha</label>
          <select
            id={`biz-risk-${business?.id ?? "new"}`}
            name="riskLevel"
            value={riskLevel}
            onChange={(e) => setRiskLevel(e.target.value as RiskLevel)}
          >
            {Object.entries(riskLevelLabels).map(([id, label]) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.formRow}>
        <div className={styles.field}>
          <label htmlFor={`biz-kbli-${business?.id ?? "new"}`}>Kode KBLI</label>
          <input
            id={`biz-kbli-${business?.id ?? "new"}`}
            name="kbliCode"
            required
            inputMode="numeric"
            pattern="[0-9]{5}"
            maxLength={5}
            title="Kode KBLI terdiri dari 5 angka"
            value={kbliCode}
            onChange={(e) => setKbliCode(e.target.value)}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor={`biz-kbli-title-${business?.id ?? "new"}`}>Uraian KBLI</label>
          <input
            id={`biz-kbli-title-${business?.id ?? "new"}`}
            name="kbliTitle"
            required
            minLength={3}
            maxLength={140}
            value={kbliTitle}
            onChange={(e) => setKbliTitle(e.target.value)}
          />
        </div>
      </div>

      <div className={styles.formRow}>
        <div className={styles.field}>
          <label htmlFor={`biz-scale-${business?.id ?? "new"}`}>Skala Usaha</label>
          <select
            id={`biz-scale-${business?.id ?? "new"}`}
            name="scale"
            value={scale}
            onChange={(e) => setScale(e.target.value as BusinessScale)}
          >
            {Object.entries(businessScaleLabels).map(([id, label]) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </select>
        </div>
        <div className={styles.field}>
          <label htmlFor={`biz-nib-${business?.id ?? "new"}`}>Nomor NIB (Opsional)</label>
          <input
            id={`biz-nib-${business?.id ?? "new"}`}
            name="nibNumber"
            inputMode="numeric"
            pattern="[0-9]{13}"
            maxLength={13}
            title="NIB terdiri dari 13 angka"
            defaultValue={business?.nibNumber}
            placeholder="13 angka, kosongkan bila belum ada"
          />
        </div>
      </div>

      <div className={styles.formRow}>
        <div className={styles.field}>
          <label htmlFor={`biz-address-${business?.id ?? "new"}`}>Alamat Lokasi Usaha</label>
          <input
            id={`biz-address-${business?.id ?? "new"}`}
            name="address"
            required
            minLength={5}
            maxLength={220}
            defaultValue={business?.address}
            placeholder="Jl. Pandanaran No. 12, Desa Balesema, Semarang"
          />
        </div>
        <div className={styles.field}>
          <label htmlFor={`biz-district-${business?.id ?? "new"}`}>Kecamatan / Wilayah</label>
          <input
            id={`biz-district-${business?.id ?? "new"}`}
            name="district"
            maxLength={80}
            defaultValue={business?.district}
            placeholder="Contoh: Kecamatan Tengah"
          />
        </div>
      </div>

      <div className={styles.field}>
        <label htmlFor={`biz-desc-${business?.id ?? "new"}`}>Deskripsi Usaha & Produk</label>
        <textarea
          id={`biz-desc-${business?.id ?? "new"}`}
          name="description"
          required
          minLength={10}
          maxLength={1200}
          rows={3}
          defaultValue={business?.description}
          placeholder="Jelaskan kegiatan usaha, produk utama, dan proses produksinya."
        />
      </div>

      {state.message && (
        <div className={styles.alertError} role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{state.message}</span>
        </div>
      )}
      {state.success && !onSaved && (
        <div className={styles.alertSuccess} role="status">
          <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{state.success}</span>
        </div>
      )}

      <div className={onCancel ? styles.modalActions : undefined}>
        {onCancel && (
          <button type="button" className={styles.secondary} onClick={onCancel} disabled={pending}>
            Batal
          </button>
        )}
        <button type="submit" className={styles.primary} disabled={pending}>
          {business ? <Save size={15} /> : <Building2 size={15} />}
          {pending ? "Menyimpan…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
