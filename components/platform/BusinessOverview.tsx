"use client";
import { useState } from "react";
import Link from "next/link";
import type { BusinessRecord, ApplicationSummary } from "@/lib/platform/records";
import { businessScaleLabels, riskLevelLabels } from "@/lib/platform/institutions";
import styles from "./platform.module.css";

export default function BusinessOverview({
  businesses,
  applications,
}: {
  businesses: BusinessRecord[];
  applications: Pick<ApplicationSummary, "businessId" | "id" | "title" | "status">[];
}) {
  const [id, setId] = useState("");
  const business = businesses.find((item) => item.id === id) ?? businesses[0];
  if (!business)
    return (
      <section className={styles.overview}>
        <h2>Mulai dengan profil usaha</h2>
        <Link href="/dasbor?tab=usaha">Daftarkan usaha →</Link>
      </section>
    );
  const permits = applications.filter((item) => item.businessId === business.id);
  const revision = permits.find((item) => item.status === "perlu_revisi");
  return (
    <section className={styles.overview} aria-label="Profil usaha">
      <div>
        {businesses.length > 1 ? (
          <select aria-label="Pilih profil usaha" value={business.id} onChange={(e) => setId(e.target.value)}>
            {businesses.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        ) : (
          <small>USAHA SAYA</small>
        )}
        <h2>{business.name}</h2>
        <p>
          {business.category} · {business.address}
        </p>
        <Link href={`/dasbor?tab=usaha#${business.id}`}>Kelola profil →</Link>
      </div>
      <div>
        <dl>
          {Object.entries({
            KBLI: business.kbliCode,
            Skala: businessScaleLabels[business.scale],
            Risiko: riskLevelLabels[business.riskLevel],
            NIB: business.nibNumber || "Belum tercatat",
          }).map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {revision && (
          <Link href={`/dasbor/permohonan/${revision.id}#revisi`}>Perlu revisi · {revision.title} →</Link>
        )}
        {permits.length > 0 && (
          <details>
            <summary>Permohonan usaha ini ({permits.length})</summary>
            {permits.map((item) => (
              <Link key={item.id} href={`/dasbor/permohonan/${item.id}`}>
                {item.title} · {item.id}
              </Link>
            ))}
          </details>
        )}
      </div>
    </section>
  );
}
