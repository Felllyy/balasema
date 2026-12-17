import CentralPortal from "@/components/auth/CentralPortal";
import { loadCentralLogin } from "@/controllers/CentralLogin";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Portal Masuk",
  description:
    "Masuk atau daftar di CIVITOWN untuk mengajukan izin usaha, memeriksa permohonan, dan memantau prosesnya.",
};

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function CentralLoginPage(props: Parameters<typeof loadCentralLogin>[0]) {
  const model = await loadCentralLogin(props);
  const { initialTab, initialMode, initialInstitution, returnTo, demo } = model;
  return (
    <CentralPortal
      initialTab={initialTab}
      initialMode={initialMode}
      initialInstitution={initialInstitution}
      returnTo={returnTo}
      demo={demo}
    />
  );
}
