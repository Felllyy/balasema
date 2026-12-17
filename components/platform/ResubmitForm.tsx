"use client";

import { useActionState, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import DocumentUploads, { type PreviousDocument } from "@/components/uploads/DocumentUploads";
import type { DocumentSpec, ServiceId } from "@/data/catalog";
import { resubmitApplicationAction, type PlatformFormState } from "@/lib/platform/actions";
import type { UploadedFileInfo } from "@/lib/platform/upload-rules";
import styles from "./platform.module.css";
import { useSubmitKeepingValues } from "./useSubmitKeepingValues";

const initialState: PlatformFormState = {};

export default function ResubmitForm({
  applicationId,
  serviceId,
  requiredDocuments,
  previousDocuments,
  initialFiles,
  demo,
}: {
  applicationId: string;
  serviceId: ServiceId;
  requiredDocuments: DocumentSpec[];
  previousDocuments: PreviousDocument[];
  initialFiles: UploadedFileInfo[];
  demo: boolean;
}) {
  const [state, action, pending] = useActionState(resubmitApplicationAction, initialState);
  const [files, setFiles] = useState(initialFiles);
  const [missing, setMissing] = useState<string[]>([]);
  const submit = useSubmitKeepingValues(action);

  return (
    <form
      action={action}
      className={styles.form}
      encType="multipart/form-data"
      onSubmit={(event) => {
        const absent = previousDocuments
          .filter((doc) => doc.needsRevision && !files.some((f) => f.requirementCode === doc.requirementCode))
          .map((doc) => doc.requirementCode);
        setMissing(absent);
        if (absent.length) {
          event.preventDefault();
          document.getElementById(`doc_${absent[0]}`)?.focus();
          return;
        }
        submit(event);
      }}
    >
      <input type="hidden" name="applicationId" value={applicationId} />
      <input type="hidden" name="serviceId" value={serviceId} />

      <div role="group" className={styles.formSection} aria-labelledby="revision-documents">
        <div className={styles.formSectionHead}>
          <h3 id="revision-documents">Berkas permohonan</h3>
          <span>Ganti hanya berkas yang perlu diperbaiki</span>
        </div>
        <DocumentUploads
          scope={`permohonan:${applicationId}`}
          documents={requiredDocuments}
          files={files}
          onFilesChange={setFiles}
          previous={previousDocuments}
          demo={demo}
          disabled={pending}
          missing={missing}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="resubmit-note">Penjelasan Perbaikan Revisi</label>
        <textarea
          id="resubmit-note"
          name="note"
          required
          minLength={5}
          maxLength={2000}
          rows={3}
          placeholder="Jelaskan bagian yang sudah Anda perbaiki."
        />
      </div>

      {state.message && (
        <div className={styles.alertError} role="alert">
          <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{state.message}</span>
        </div>
      )}

      <button type="submit" className={styles.primary} disabled={pending}>
        <RefreshCw size={15} />
        {pending ? "Mengirim perbaikan…" : "Ajukan Ulang Permohonan"}
      </button>
    </form>
  );
}
