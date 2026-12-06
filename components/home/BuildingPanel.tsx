"use client";

import { locationIds, locations } from "@/components/world/locations";
import { buildings } from "@/data/catalog";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  LayoutDashboard,
  Lock,
  Phone,
  ShieldCheck,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { ExplorerState } from "./useExplorer";
export default function BuildingPanel({ state }: { state: ExplorerState }) {
  const {
    auth,
    isSuperAdmin,
    authorizedBuildingId,
    ownInstitution,
    selected,
    item,
    selectedInstitution,
    selectedStat,
    isSelectedLocked,
    canManageSelected,
    institutionServices,
    selectedIndex,
    choose,
    stepLocation,
    camera,
  } = state;
  return (
    item &&
    selected &&
    selectedInstitution && (
      <article
        key={selected}
        className={"building-panel" + (isSelectedLocked ? " is-locked-panel" : "")}
        data-building-panel={selected}
        data-locked={isSelectedLocked ? "true" : "false"}
        aria-live="polite"
      >
        <div className="panel-top">
          <span className="panel-badge-row">
            <span
              className="panel-number"
              style={{
                backgroundColor: isSelectedLocked ? "#7c776e" : locations[selected].ink,
              }}
            >
              {isSelectedLocked ? <Lock size={11} aria-hidden="true" /> : locations[selected].number}
            </span>
            <span>{selectedInstitution.shortName}</span>
            {canManageSelected && (
              <span className="panel-authority-pill">{isSuperAdmin ? "Super Admin" : "Instansi Anda"}</span>
            )}
          </span>
          <button aria-label="Tutup informasi bangunan" onClick={() => choose(null)}>
            <X size={17} />
          </button>
        </div>

        <div className="panel-header-row">
          <div>
            <h2>{buildings[selected].name}</h2>
            <p className="panel-inst-name">{selectedInstitution.name}</p>
          </div>
          <Image
            className="building-thumb"
            src={"/world/" + selected + ".webp"}
            width={108}
            height={74}
            alt=""
          />
        </div>

        {isSelectedLocked && ownInstitution && (
          <div className="panel-locked-banner" role="status" data-locked-notice="true">
            <Lock size={14} aria-hidden="true" />
            <div>
              <strong>Di Luar Kewenangan Instansi</strong>
              <p>
                Anda masuk sebagai Admin {ownInstitution.shortName}. Gedung {selectedInstitution.shortName}{" "}
                hanya menampilkan informasi publik (read-only) dan fitur pengelolaannya dinonaktifkan.
              </p>
            </div>
          </div>
        )}

        <p className="panel-desc">{selectedInstitution.description}</p>

        {canManageSelected && (
          <div className="panel-metrics" aria-label="Ringkasan antrean instansi">
            <div>
              <strong>{String(selectedStat?.pendingApplications ?? 0).padStart(2, "0")}</strong>
              <span>Permohonan menunggu</span>
            </div>
            <div>
              <strong>{String(selectedStat?.documentsToReview ?? 0).padStart(2, "0")}</strong>
              <span>Berkas perlu verifikasi</span>
            </div>
          </div>
        )}

        {auth.role === "warga" && selectedStat && selectedStat.totalApplications > 0 && (
          <div className="panel-metrics" aria-label="Status pengajuan Anda di instansi ini">
            <div>
              <strong>{String(selectedStat.pendingApplications).padStart(2, "0")}</strong>
              <span>Ajuan Anda aktif</span>
            </div>
            <div>
              <strong>{String(selectedStat.totalApplications).padStart(2, "0")}</strong>
              <span>Total ajuan Anda</span>
            </div>
          </div>
        )}

        <div className="panel-services-list">
          <span className="panel-sublabel">
            <FileCheck2 size={12} /> {isSelectedLocked ? "Informasi layanan publik" : "Layanan tersedia"}
          </span>
          <div className="panel-service-chips">
            {institutionServices.map((svc) => (
              <Link key={svc.id} href={svc.actions.guide} className="panel-service-chip">
                <span>{svc.title}</span>
                <ArrowRight size={12} />
              </Link>
            ))}
          </div>
        </div>

        <details className="panel-prep">
          <summary>
            <Phone size={12} /> Kontak & jam layanan
          </summary>
          <p>
            {selectedInstitution.address}
            <br />
            Telp: {selectedInstitution.phone} · {selectedInstitution.email}
            <br />
            {selectedInstitution.serviceHours}
          </p>
        </details>

        <div className="panel-actions">
          {isSelectedLocked && ownInstitution && authorizedBuildingId ? (
            <>
              <button
                type="button"
                className="panel-locked-btn"
                disabled
                aria-disabled="true"
                title={`Fitur pengelolaan ${selectedInstitution.shortName} berada di luar kewenangan Admin ${ownInstitution.shortName}`}
              >
                <Lock size={13} aria-hidden="true" />
                Kelola Terkunci
              </button>
              <button type="button" className="primary-action" onClick={() => choose(authorizedBuildingId)}>
                Ke {buildings[authorizedBuildingId].name}
                <ArrowRight size={14} />
              </button>
            </>
          ) : canManageSelected ? (
            <>
              <Link className="primary-action" href={`/admin/${selectedInstitution.id}`}>
                <ShieldCheck size={14} />
                {isSuperAdmin
                  ? `Kelola ${selectedInstitution.shortName}`
                  : `Dasbor ${selectedInstitution.shortName}`}
                <ArrowRight size={14} />
              </Link>
              <Link
                className="panel-admin-btn"
                href={isSuperAdmin ? "/admin/super" : `/admin/${selectedInstitution.id}?status=diajukan`}
              >
                {isSuperAdmin ? "Super Admin" : "Antrean Masuk"}
              </Link>
            </>
          ) : (
            <>
              <Link className="primary-action" href={item.actions.guide}>
                Buka panduan
                <ArrowRight size={15} />
              </Link>
              {auth.role === "warga" && (
                <Link className="panel-admin-btn" href="/dasbor">
                  <LayoutDashboard size={13} />
                  Dasbor UMKM
                </Link>
              )}
              {auth.role === "petugas" && (
                <Link className="panel-admin-btn" href="/pendampingan">
                  Meja Petugas
                </Link>
              )}
            </>
          )}
        </div>

        <div className="panel-footer">
          <button className="overview-link" onClick={() => camera("reset")}>
            <ArrowLeft size={13} />
            Kembali ke desa
          </button>
          <div className="panel-tour" role="group" aria-label="Jelajah antar bangunan">
            <button
              type="button"
              aria-label="Lokasi sebelumnya"
              title="Lokasi sebelumnya"
              onClick={() => stepLocation(-1)}
            >
              <ChevronLeft size={14} />
            </button>
            <span>
              {selectedIndex + 1}/{locationIds.length}
            </span>
            <button
              type="button"
              aria-label="Lokasi berikutnya"
              title="Lokasi berikutnya"
              onClick={() => stepLocation(1)}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </article>
    )
  );
}
