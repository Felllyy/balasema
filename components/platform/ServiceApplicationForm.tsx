"use client";

import Carousel from "../Carousel";
import { useActionState, useState, useRef } from "react";
import { AlertCircle, CheckCircle2, Send } from "lucide-react";
import type { DocumentSpec, ServiceId } from "@/data/catalog";
import { submitApplicationAction, type PlatformFormState } from "@/lib/platform/actions";
import {
  businessCategories,
  businessScaleLabels,
  institutions,
  kbliPresets,
  resolveWorkflowStages,
  riskLevelLabels,
  type RiskLevel,
} from "@/lib/platform/institutions";
import type { BusinessRecord } from "@/lib/platform/store";
import DocumentUploads from "@/components/uploads/DocumentUploads";
import type { UploadedFileInfo } from "@/lib/platform/upload-rules";
import styles from "./platform.module.css";
import PrivacyNotice from "./PrivacyNotice";
import { useSubmitKeepingValues } from "./useSubmitKeepingValues";

const initialState: PlatformFormState = {};

export default function ServiceApplicationForm({
  serviceId,
  serviceTitle,
  requiredDocuments,
  businesses,
  initialFiles,
  demo,
}: {
  serviceId: ServiceId;
  serviceTitle: string;
  requiredDocuments: DocumentSpec[];
  businesses: BusinessRecord[];
  initialFiles: UploadedFileInfo[];
  demo: boolean;
}) {
  const [state, action, pending] = useActionState(submitApplicationAction, initialState);
  const submit = useSubmitKeepingValues(action);
  const [files, setFiles] = useState(initialFiles);
  const [missing, setMissing] = useState<string[]>([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string>(businesses[0]?.id ?? "__new__");
  const [newRisk, setNewRisk] = useState<RiskLevel>("rendah");
  const [newKbli, setNewKbli] = useState<string>("10792");
  const [newKbliTitle, setNewKbliTitle] = useState<string>("Industri Kue Basah & Makanan Ringan");

  const activeBusiness = businesses.find((b) => b.id === selectedBusinessId);
  const activeRisk: RiskLevel = activeBusiness ? activeBusiness.riskLevel : newRisk;
  const activeKbli = activeBusiness ? activeBusiness.kbliCode : newKbli;
  const computedStages = resolveWorkflowStages(serviceId, activeRisk, activeKbli);

  const required = requiredDocuments.filter((doc) => doc.required);
  const isUploaded = (code: string) => files.some((file) => file.requirementCode === code);
  const uploadedCount = required.filter((doc) => isUploaded(doc.code)).length;

  const form = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(0);
  const [profileName, setProfileName] = useState("");
  const complete = uploadedCount === required.length;
  const limit = !complete ? 0 : step === 0 ? 1 : 2;
  const tasks = [
    {
      title: "Siapkan berkas",
    },
    {
      title: "Profil usaha",
    },
    {
      title: "Periksa pengajuan",
    },
  ];
  function go(next: number) {
    if (pending || next > limit) return;
    if (next === 2 && !form.current?.reportValidity()) return;
    setStep(next);
    form.current?.scrollIntoView({ block: "start" });
  }

  return (
    <form
      ref={form}
      style={{ scrollMarginTop: 100 }}
      action={action}
      className={styles.form}
      encType="multipart/form-data"
      onSubmit={(event) => {
        if (step !== 2) {
          event.preventDefault();
          go(step + 1);
          return;
        }
        const absent = required.filter((doc) => !isUploaded(doc.code)).map((doc) => doc.code);
        setMissing(absent);
        if (absent.length) {
          event.preventDefault();
          document.getElementById(`doc_${absent[0]}`)?.focus();
          return;
        }
        submit(event);
      }}
    >
      <input type="hidden" name="serviceId" value={serviceId} />

      <Carousel
        label="Persiapan pengajuan"
        index={step}
        select={go}
        slides={tasks.map((task, i) => ({
          id: task.title,
          title: task.title,
          locked: pending || i > limit,
          content: (
            <div className="task-title">
              <small>
                {i + 1} / {tasks.length} ·{" "}
                {i === step ? "Sedang diisi" : i > limit ? "Terkunci" : i < step ? "Selesai" : "Tersedia"}
              </small>
              <h3>{task.title}</h3>
            </div>
          ),
        }))}
      />
      <div hidden={step !== 0}>
        {" "}
        <div role="group" className={styles.formSection} aria-labelledby="app-documents">
          <div className={styles.formSectionHead}>
            <h3 id="app-documents">Dokumen persyaratan</h3>
            <span aria-live="polite">
              {uploadedCount} dari {required.length} berkas wajib terunggah
            </span>
          </div>
          <DocumentUploads
            scope={`layanan:${serviceId}`}
            documents={requiredDocuments}
            files={files}
            onFilesChange={setFiles}
            compact
            demo={demo}
            disabled={pending}
            missing={missing}
          />
          <PrivacyNotice />
        </div>
      </div>
      <div hidden={step !== 1} className="task-fields">
        {" "}
        <div className={styles.field}>
          <label htmlFor="app-business">Pilih Usaha UMKM</label>
          <select
            id="app-business"
            name="businessId"
            value={selectedBusinessId}
            onChange={(e) => setSelectedBusinessId(e.target.value)}
          >
            {businesses.map((biz) => (
              <option key={biz.id} value={biz.id}>
                {biz.name} · KBLI {biz.kbliCode} ({riskLevelLabels[biz.riskLevel]})
              </option>
            ))}
            <option value="__new__">+ Daftarkan usaha UMKM baru sekarang</option>
          </select>
        </div>
        {selectedBusinessId === "__new__" && (
          <div className={styles.cardMuted} style={{ display: "grid", gap: 13 }}>
            <strong style={{ fontSize: 14, color: "var(--ink)" }}>Profil Usaha UMKM Baru</strong>
            <div className={styles.formRow}>
              <div className={styles.field}>
                <label htmlFor="nb-name">Nama Usaha</label>
                <input
                  id="nb-name"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  name="newBusinessName"
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="Contoh: Keripik Sari Nusantara"
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="nb-cat">Kategori Usaha</label>
                <select id="nb-cat" name="newBusinessCategory" defaultValue={businessCategories[0]}>
                  {businessCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className={styles.formRow}>
              <div className={styles.field}>
                <label htmlFor="nb-preset">Pilih Referensi KBLI (Opsional)</label>
                <select
                  id="nb-preset"
                  defaultValue="10792"
                  onChange={(e) => {
                    const found = kbliPresets.find((k) => k.code === e.target.value);
                    if (found) {
                      setNewKbli(found.code);
                      setNewKbliTitle(found.title);
                      setNewRisk(found.defaultRisk);
                    }
                  }}
                >
                  {kbliPresets.map((k) => (
                    <option key={k.code} value={k.code}>
                      {k.code} · {k.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor="nb-risk">Klasifikasi Risiko Usaha</label>
                <select
                  id="nb-risk"
                  name="newBusinessRisk"
                  value={newRisk}
                  onChange={(e) => setNewRisk(e.target.value as RiskLevel)}
                >
                  {Object.entries(riskLevelLabels).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className={styles.formRow}>
              <div className={styles.field}>
                <label htmlFor="nb-kbli">Kode KBLI</label>
                <input
                  id="nb-kbli"
                  name="newBusinessKbli"
                  value={newKbli}
                  onChange={(e) => setNewKbli(e.target.value)}
                  required
                  inputMode="numeric"
                  pattern="[0-9]{5}"
                  maxLength={5}
                  title="Kode KBLI terdiri dari 5 angka"
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="nb-kbli-title">Uraian Bidang KBLI</label>
                <input
                  id="nb-kbli-title"
                  name="newBusinessKbliTitle"
                  value={newKbliTitle}
                  onChange={(e) => setNewKbliTitle(e.target.value)}
                  required
                  minLength={3}
                  maxLength={140}
                />
              </div>
            </div>
            <div className={styles.formRow}>
              <div className={styles.field}>
                <label htmlFor="nb-scale">Skala Usaha</label>
                <select id="nb-scale" name="newBusinessScale" defaultValue="mikro">
                  {Object.entries(businessScaleLabels).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor="nb-nib">Nomor NIB (Opsional)</label>
                <input
                  id="nb-nib"
                  name="newBusinessNib"
                  inputMode="numeric"
                  pattern="[0-9]{13}"
                  maxLength={13}
                  title="NIB terdiri dari 13 angka"
                  placeholder="13 angka, kosongkan bila belum ada"
                />
              </div>
            </div>
            <div className={styles.field}>
              <label htmlFor="nb-addr">Alamat Lokasi Usaha</label>
              <input
                id="nb-addr"
                name="newBusinessAddress"
                required
                minLength={5}
                maxLength={220}
                placeholder="Jl. Contoh No. 10, Kelurahan, Kecamatan"
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="nb-desc">Deskripsi Kegiatan Usaha</label>
              <textarea
                id="nb-desc"
                name="newBusinessDescription"
                required
                minLength={10}
                maxLength={1200}
                rows={3}
                placeholder="Jelaskan produk/jasa utama, proses produksi, dan kapasitas usaha."
              />
            </div>
          </div>
        )}
      </div>
      <div hidden={step !== 2} className="task-fields">
        <strong>
          {activeBusiness?.name || profileName} · {uploadedCount}/{required.length} dokumen wajib
        </strong>
        <details className={styles.workflowPreview}>
          <summary>
            Lihat alur pemeriksaan · Risiko {riskLevelLabels[activeRisk]}, KBLI {activeKbli}
          </summary>
          <ol className={styles.workflowSteps}>
            {computedStages.map((stage) => (
              <li key={stage.stageCode}>
                <span className={styles.stepNum}>{stage.stageOrder}</span>
                <div>
                  <strong style={{ color: "var(--ink)" }}>{stage.stageName}</strong>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>
                    Instansi: {institutions[stage.institutionId].shortName}. {stage.description}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </details>

        <div className={styles.field}>
          <label htmlFor="app-notes">Catatan Tambahan untuk Petugas (Opsional)</label>
          <textarea
            id="app-notes"
            name="notes"
            rows={3}
            maxLength={2000}
            placeholder={`Tuliskan rincian tambahan terkait pengajuan ${serviceTitle}.`}
          />
        </div>
      </div>
      {state.message && (
        <div className={styles.alertError} role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{state.message}</span>
        </div>
      )}
      {state.success && (
        <div className={styles.alertSuccess} role="status">
          <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{state.success}</span>
        </div>
      )}

      {step < 2 ? (
        <button
          type="button"
          disabled={step === 0 && !complete}
          className={styles.primary}
          onClick={() => go(step + 1)}
        >
          {step === 0 ? "Lanjut ke profil usaha" : "Periksa pengajuan"}
        </button>
      ) : (
        <>
          {" "}
          <button type="submit" className={styles.primary} disabled={pending}>
            {pending ? "Mengirim permohonan…" : `Ajukan ${serviceTitle}`}
            <Send size={15} />
          </button>
        </>
      )}
    </form>
  );
}
