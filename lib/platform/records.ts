import { type BuildingId, type InstitutionId, type ServiceId } from "../../data/catalog.ts";
import {
  type ApplicationStatus,
  type BusinessScale,
  type DocumentStatus,
  type RiskLevel,
} from "./institutions.ts";

export class PlatformInputError extends Error {}

export class PlatformAccessError extends Error {}

export interface InstitutionAdmin {
  id: string;
  institutionId: InstitutionId;
  username: string;
  name: string;
  title: string;
}

export interface BusinessRecord {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  kbliCode: string;
  kbliTitle: string;
  riskLevel: RiskLevel;
  scale: BusinessScale;
  address: string;
  district: string;
  description: string;
  nibNumber: string;
  createdAt: number;
  updatedAt: number;
}

export interface ApplicationSummary {
  id: string;
  ownerId: string;
  ownerName: string;
  businessId: string;
  businessName: string;
  serviceId: ServiceId;
  title: string;
  kbliCode: string;
  riskLevel: RiskLevel;
  currentInstitutionId: InstitutionId;
  currentStageOrder: number;
  totalStages: number;
  status: ApplicationStatus;
  notes: string;
  externalRefUrl: string;
  externalRefCode: string;
  submittedAt: number;
  updatedAt: number;
  pendingDocsCount: number;
  totalDocsCount: number;
}

export interface ApplicationDocumentRecord {
  id: string;
  applicationId: string;
  businessId: string;
  ownerId: string;
  requirementCode: string;
  requirementLabel: string;
  fileName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
  status: DocumentStatus;
  reviewNote: string;
  reviewedByAdminId: string | null;
  uploadedAt: number;
  reviewedAt: number | null;
}

export interface ApplicationHistoryRecord {
  id: number;
  applicationId: string;
  stageOrder: number;
  stageName: string;
  institutionId: InstitutionId | null;
  actorType: "warga" | "admin" | "sistem";
  actorId: string;
  actorName: string;
  action: string;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  note: string;
  createdAt: number;
}

export interface NotificationRecord {
  id: number;
  recipientType: "warga" | "instansi";
  recipientId: string;
  applicationId: string | null;
  kind: "status" | "revisi" | "verifikasi" | "terbit" | "diteruskan" | "baru";
  title: string;
  message: string;
  isRead: number;
  createdAt: number;
}

export interface IssuedDocumentRecord {
  id: string;
  applicationId: string;
  ownerId: string;
  institutionId: InstitutionId;
  documentNumber: string;
  documentType: string;
  title: string;
  issuanceMode: "internal_official" | "official_referral_letter";
  externalPortalUrl: string;
  externalPortalLabel: string;
  validUntil: number;
  verificationCode: string;
  issuedByName: string;
  issuedAt: number;
  summaryJson: string;
}

export interface AuditLogRecord {
  id: number;
  actorType: string;
  actorId: string;
  actorName: string;
  institutionId: InstitutionId | null;
  action: string;
  targetType: string;
  targetId: string;
  metadataJson: string;
  createdAt: number;
}

export interface BuildingMapStat {
  buildingId: BuildingId;
  institutionId: InstitutionId;
  institutionName: string;
  shortName: string;
  pendingApplications: number;
  newApplications: number;
  documentsToReview: number;
  totalApplications: number;
  badgeText: string;
  locked?: boolean;
  scope?: "all" | "institution" | "citizen" | "public";
}

export interface SuperAdmin {
  id: string;
  username: string;
  name: string;
  title: string;
}

export interface UploadedFilePayload {
  requirementCode: string;
  requirementLabel: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}

/** Berkas yang sudah tersimpan di server lewat unggahan terpisah. */
export interface StoredFilePayload {
  requirementCode: string;
  requirementLabel: string;
  fileName: string;
  mimeType: string;
  storedName: string;
  sizeBytes: number;
}

export type SubmittedFile = UploadedFilePayload | StoredFilePayload;

export type AdminWorkflowAction =
  "ditinjau" | "perlu_revisi" | "diteruskan" | "disetujui" | "ditolak" | "terbit";
