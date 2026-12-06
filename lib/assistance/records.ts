export type Role = "warga" | "petugas";

export type Status = "diajukan" | "ditinjau" | "perlu_info" | "selesai";

export type Account = { id: string; name: string; username: string; role: Role };

export type CaseSummary = {
  id: string;
  subject: string;
  service: string;
  status: Status;
  ownerName: string;
  createdAt: number;
  updatedAt: number;
};

export type CaseEvent = {
  id: number;
  name: string;
  role: Role;
  status: Status | null;
  body: string;
  createdAt: number;
};

export type CaseRow = CaseSummary & { ownerId: string; body: string };

export class InputError extends Error {}
