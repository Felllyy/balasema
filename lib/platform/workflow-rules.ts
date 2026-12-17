import { institutions, type WorkflowStageTemplate } from "./institutions.ts";

/**
 * Aturan urutan tahap yang dipakai server saat memproses dan UI saat menampilkan pilihan,
 * sehingga tombol yang terlihat selalu sama dengan yang diizinkan.
 */
export function workflowOptions(
  stages: WorkflowStageTemplate[],
  app: { currentStageOrder: number; currentInstitutionId: string },
  documentStatuses: string[],
) {
  const finalStage = stages[stages.length - 1];
  const upcoming: WorkflowStageTemplate | undefined = stages[app.currentStageOrder];
  const forwardStage =
    upcoming && upcoming.institutionId !== app.currentInstitutionId ? upcoming : undefined;
  const atFinal =
    app.currentInstitutionId === finalStage.institutionId && app.currentStageOrder >= stages.length - 1;
  const hasRejected = documentStatuses.some((status) => status === "ditolak" || status === "perlu_revisi");

  const finalizeBlocker = !atFinal
    ? `Belum dapat disetujui. Setelah semua tahap selesai, keputusan akhir ada di ${institutions[finalStage.institutionId].shortName}.`
    : hasRejected
      ? "Masih ada berkas berstatus Ditolak atau Perlu Revisi. Minta pemohon memperbaikinya dulu."
      : undefined;

  return { forwardStage, finalizeBlocker };
}
