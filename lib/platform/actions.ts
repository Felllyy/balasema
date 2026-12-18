"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { findService, type InstitutionId, type ServiceId } from "@/data/catalog";
import {
  clearAllAuthCookies,
  getCurrentAuth,
  resolveInstitutionActor,
} from "@/lib/auth/session";
import { isInstitutionId, type DocumentStatus } from "./institutions";
import {
  applicationScope,
  assertRequiredFiles,
  createLicensingApplication,
  markCitizenNotificationsRead,
  markInstitutionNotificationsRead,
  markSingleNotificationRead,
  PlatformAccessError,
  PlatformInputError,
  processApplicationAction,
  readDraftFiles,
  resubmitCitizenApplication,
  saveBusiness,
  serviceScope,
  verifyApplicationDocument,
  type AdminWorkflowAction,
  type SubmittedFile,
  type UploadedFilePayload,
} from "./store";

export interface PlatformFormState {
  message?: string;
  success?: string;
}

function str(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

async function extractUploadedFiles(
  form: FormData,
  specs: { code: string; label: string }[],
): Promise<UploadedFilePayload[]> {
  const files: UploadedFilePayload[] = [];
  for (const spec of specs) {
    const entry = form.get(`doc_${spec.code}`);
    if (entry instanceof File && entry.size > 0) {
      const arrayBuffer = await entry.arrayBuffer();
      files.push({
        requirementCode: spec.code,
        requirementLabel: spec.label,
        fileName: entry.name || `${spec.code}.pdf`,
        mimeType: entry.type || "application/octet-stream",
        buffer: Buffer.from(arrayBuffer),
      });
    }
  }
  return files;
}

/** Berkas dari modal unggah, ditambah berkas formulir biasa ketika JavaScript tidak aktif. */
function mergeFiles(drafts: SubmittedFile[], attached: SubmittedFile[]) {
  const replaced = new Set(attached.map((file) => file.requirementCode));
  return [...drafts.filter((file) => !replaced.has(file.requirementCode)), ...attached];
}

export async function adminLogoutAction(form: FormData) {
  const switchTo = str(form, "switchInstitutionId");
  await clearAllAuthCookies();
  revalidatePath("/", "layout");
  if (isInstitutionId(switchTo)) {
    redirect(`/masuk?peran=admin&instansi=${switchTo}`);
  }
  redirect("/masuk");
}

export async function saveBusinessAction(
  _previous: PlatformFormState,
  form: FormData,
): Promise<PlatformFormState> {
  const auth = await getCurrentAuth();
  if (!auth) redirect("/masuk?kembali=%2Fdasbor");
  if (auth.role !== "warga") {
    return { message: "Pendaftaran usaha hanya tersedia untuk akun warga/UMKM." };
  }
  const returnTo = str(form, "returnTo");
  try {
    saveBusiness(auth.id, auth.name, {
      id: str(form, "id") || undefined,
      name: form.get("name"),
      category: form.get("category"),
      kbliCode: form.get("kbliCode"),
      kbliTitle: form.get("kbliTitle"),
      riskLevel: form.get("riskLevel"),
      scale: form.get("scale"),
      address: form.get("address"),
      district: form.get("district"),
      description: form.get("description"),
      nibNumber: form.get("nibNumber"),
    });
  } catch (error) {
    if (error instanceof PlatformInputError) return { message: error.message };
    throw error;
  }
  revalidatePath("/dasbor");
  if (returnTo && /^\/layanan\/[a-z-]{2,32}$/.test(returnTo)) {
    revalidatePath(returnTo);
    redirect(`${returnTo}#ajukan`);
  }
  return { success: "Profil usaha UMKM berhasil disimpan." };
}

export async function submitApplicationAction(
  _previous: PlatformFormState,
  form: FormData,
): Promise<PlatformFormState> {
  const auth = await getCurrentAuth();
  const serviceId = str(form, "serviceId") as ServiceId;
  const svc = findService(serviceId);
  if (!svc) return { message: "Layanan tidak ditemukan." };
  if (!auth) {
    redirect(`/masuk?kembali=${encodeURIComponent(`/layanan/${serviceId}`)}`);
  }
  if (auth.role !== "warga") {
    return { message: "Pengajuan izin usaha memerlukan akun warga/UMKM." };
  }

  let applicationId: string;
  try {
    const attached = await extractUploadedFiles(
      form,
      svc.requiredDocuments.map((d) => ({ code: d.code, label: d.label })),
    );
    const files = mergeFiles(readDraftFiles(auth.id, serviceScope(serviceId)), attached);
    // Periksa berkas lebih dulu supaya profil usaha baru tidak tersimpan dari pengajuan yang gagal.
    assertRequiredFiles(serviceId, files);

    let businessId = str(form, "businessId");
    if (businessId === "__new__") {
      const created = saveBusiness(auth.id, auth.name, {
        name: form.get("newBusinessName"),
        category: form.get("newBusinessCategory"),
        kbliCode: form.get("newBusinessKbli"),
        kbliTitle: form.get("newBusinessKbliTitle"),
        riskLevel: form.get("newBusinessRisk"),
        scale: form.get("newBusinessScale") || "mikro",
        address: form.get("newBusinessAddress"),
        district: form.get("newBusinessDistrict"),
        description: form.get("newBusinessDescription"),
        nibNumber: form.get("newBusinessNib"),
      });
      businessId = created.id;
    }

    const createdApp = createLicensingApplication(
      { id: auth.id, name: auth.name },
      {
        businessId,
        serviceId,
        notes: form.get("notes"),
        files,
      },
    );
    applicationId = createdApp.id;
  } catch (error) {
    if (error instanceof PlatformInputError || error instanceof PlatformAccessError) {
      return { message: error.message };
    }
    throw error;
  }

  revalidatePath("/");
  revalidatePath("/dasbor");
  revalidatePath("/admin/super");
  revalidatePath(`/layanan/${serviceId}`);
  redirect(`/dasbor/permohonan/${applicationId}?terkirim=1`);
}

export async function resubmitApplicationAction(
  _previous: PlatformFormState,
  form: FormData,
): Promise<PlatformFormState> {
  const auth = await getCurrentAuth();
  const applicationId = str(form, "applicationId");
  const serviceId = str(form, "serviceId") as ServiceId;
  if (!auth) {
    redirect(`/masuk?kembali=${encodeURIComponent(`/dasbor/permohonan/${applicationId}`)}`);
  }
  if (auth.role !== "warga") {
    return { message: "Pengajuan ulang hanya dapat dilakukan oleh pemohon UMKM." };
  }
  const svc = findService(serviceId);
  if (!svc) return { message: "Layanan tidak valid." };

  try {
    const attached = await extractUploadedFiles(
      form,
      svc.requiredDocuments.map((d) => ({ code: d.code, label: d.label })),
    );
    const files = mergeFiles(readDraftFiles(auth.id, applicationScope(applicationId)), attached);
    resubmitCitizenApplication({ id: auth.id, name: auth.name }, applicationId, form.get("note"), files);
  } catch (error) {
    if (error instanceof PlatformInputError || error instanceof PlatformAccessError) {
      return { message: error.message };
    }
    throw error;
  }

  revalidatePath("/");
  revalidatePath("/dasbor");
  revalidatePath(`/dasbor/permohonan/${applicationId}`);
  redirect(`/dasbor/permohonan/${applicationId}?diperbarui=1`);
}

export async function markNotificationsReadAction() {
  const auth = await getCurrentAuth();
  if (!auth) return;
  if (auth.role === "warga") {
    markCitizenNotificationsRead(auth.id);
    revalidatePath("/dasbor");
    revalidatePath("/", "layout");
    return;
  }
  if (auth.role === "admin_instansi" && auth.institutionId) {
    markInstitutionNotificationsRead(auth.institutionId);
    revalidatePath(`/admin/${auth.institutionId}`);
    revalidatePath("/", "layout");
  }
}

export async function markNotificationReadAction(notificationId: number) {
  if (!Number.isInteger(notificationId) || notificationId <= 0) return;
  const auth = await getCurrentAuth();
  if (!auth) return;
  if (auth.role === "warga") {
    const changed = markSingleNotificationRead(notificationId, "warga", auth.id);
    if (changed) {
      revalidatePath("/dasbor");
      revalidatePath("/", "layout");
    }
    return;
  }
  if (auth.role === "admin_instansi" && auth.institutionId) {
    const changed = markSingleNotificationRead(notificationId, "instansi", auth.institutionId);
    if (changed) {
      revalidatePath(`/admin/${auth.institutionId}`);
      revalidatePath("/", "layout");
    }
  }
}

export async function verifyDocumentAction(
  _previous: PlatformFormState,
  form: FormData,
): Promise<PlatformFormState> {
  const institutionId = str(form, "institutionId");
  if (!isInstitutionId(institutionId)) return { message: "Instansi tidak valid." };
  const auth = await getCurrentAuth();
  if (!auth) redirect("/masuk");
  const actor = resolveInstitutionActor(auth, institutionId);
  if (!actor) {
    return { message: "Akses ditolak: Anda tidak berwenang memverifikasi berkas pada instansi ini." };
  }

  const documentId = str(form, "documentId");
  const decision = str(form, "decision") as DocumentStatus;
  let applicationId: string;
  try {
    applicationId = verifyApplicationDocument(
      actor.admin,
      documentId,
      decision,
      form.get("reviewNote"),
      actor.isSuperAdmin,
    );
  } catch (error) {
    if (error instanceof PlatformInputError || error instanceof PlatformAccessError) {
      return { message: error.message };
    }
    throw error;
  }

  revalidatePath("/");
  revalidatePath("/admin/super");
  revalidatePath(`/admin/${institutionId}`);
  revalidatePath(`/admin/${institutionId}/permohonan/${applicationId}`);
  revalidatePath(`/dasbor/permohonan/${applicationId}`);
  return { success: "Status verifikasi dokumen diperbarui." };
}

export async function processApplicationActionHandler(
  _previous: PlatformFormState,
  form: FormData,
): Promise<PlatformFormState> {
  const institutionId = str(form, "institutionId");
  if (!isInstitutionId(institutionId)) return { message: "Instansi tidak valid." };
  const auth = await getCurrentAuth();
  if (!auth) redirect("/masuk");
  const actor = resolveInstitutionActor(auth, institutionId);
  if (!actor) {
    return { message: "Akses ditolak: Anda tidak berwenang memproses permohonan instansi ini." };
  }

  const applicationId = str(form, "applicationId");
  const action = str(form, "action") as AdminWorkflowAction;
  const targetRaw = str(form, "targetInstitutionId");
  const targetInstitutionId = isInstitutionId(targetRaw) ? (targetRaw as InstitutionId) : undefined;

  try {
    processApplicationAction(
      actor.admin,
      applicationId,
      action,
      form.get("note"),
      targetInstitutionId,
      actor.isSuperAdmin,
    );
  } catch (error) {
    if (error instanceof PlatformInputError || error instanceof PlatformAccessError) {
      return { message: error.message };
    }
    throw error;
  }

  revalidatePath("/");
  revalidatePath("/dasbor");
  revalidatePath("/admin/super");
  revalidatePath(`/dasbor/permohonan/${applicationId}`);
  revalidatePath(`/admin/${institutionId}`);
  revalidatePath(`/admin/${institutionId}/permohonan/${applicationId}`);
  if (targetInstitutionId) {
    revalidatePath(`/admin/${targetInstitutionId}`);
  }
  redirect(`/admin/${institutionId}/permohonan/${applicationId}?diproses=1`);
}
