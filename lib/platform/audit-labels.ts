const labels: Record<string, string> = {
  admin_login: "Petugas masuk",
  super_admin_login: "Super Admin masuk",
  business_created: "Profil usaha dibuat",
  business_updated: "Profil usaha diubah",
  application_submitted: "Permohonan diajukan",
  application_resubmitted: "Perbaikan dikirim",
  application_ditinjau: "Peninjauan dimulai",
  application_perlu_revisi: "Perbaikan diminta",
  application_diteruskan: "Permohonan diteruskan",
  application_disetujui: "Permohonan disetujui",
  application_ditolak: "Permohonan ditolak",
  application_terbit: "Dokumen diterbitkan",
  document_terverifikasi: "Berkas diverifikasi",
  document_perlu_revisi: "Berkas perlu diperbaiki",
  document_ditolak: "Berkas ditolak",
};

const actors: Record<string, string> = { warga: "warga", admin: "petugas", super_admin: "Super Admin" };

export const auditActionLabel = (action: string) => labels[action] ?? action.replace(/_/g, " ");
export const auditActorLabel = (type: string) => actors[type] ?? type.replace(/_/g, " ");
