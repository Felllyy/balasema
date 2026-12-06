import { DatabaseSync } from "node:sqlite";
import { services } from "../../data/catalog.ts";
import { institutionList, resolveWorkflowStages, type RiskLevel } from "./institutions.ts";

export function seedReferenceCatalog(db: DatabaseSync) {
  const upsertInst = db.prepare(`
    INSERT INTO institutions (id, code, name, shortName, buildingId, description, address, phone, email, serviceHours, officialPortalUrl, officialPortalLabel)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      shortName = excluded.shortName,
      buildingId = excluded.buildingId,
      description = excluded.description,
      address = excluded.address,
      phone = excluded.phone,
      email = excluded.email,
      serviceHours = excluded.serviceHours,
      officialPortalUrl = excluded.officialPortalUrl,
      officialPortalLabel = excluded.officialPortalLabel
  `);
  for (const inst of institutionList) {
    upsertInst.run(
      inst.id,
      inst.code,
      inst.name,
      inst.shortName,
      inst.buildingId,
      inst.description,
      inst.address,
      inst.phone,
      inst.email,
      inst.serviceHours,
      inst.officialPortalUrl,
      inst.officialPortalLabel,
    );
  }

  const upsertReq = db.prepare(`
    INSERT INTO licensing_requirements (id, serviceId, code, label, description, required, acceptedFormats, sortOrder)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      label = excluded.label,
      description = excluded.description,
      required = excluded.required,
      acceptedFormats = excluded.acceptedFormats,
      sortOrder = excluded.sortOrder
  `);
  const upsertStage = db.prepare(`
    INSERT INTO workflow_stages (id, serviceId, riskLevel, stageOrder, stageCode, stageName, institutionId, isExternalOfficial, externalPortalUrl, description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      stageName = excluded.stageName,
      institutionId = excluded.institutionId,
      isExternalOfficial = excluded.isExternalOfficial,
      externalPortalUrl = excluded.externalPortalUrl,
      description = excluded.description
  `);

  const risks: RiskLevel[] = ["rendah", "menengah_rendah", "menengah_tinggi", "tinggi"];
  for (const svc of services) {
    svc.requiredDocuments.forEach((doc, index) => {
      upsertReq.run(
        `${svc.id}:${doc.code}`,
        svc.id,
        doc.code,
        doc.label,
        doc.description,
        doc.required ? 1 : 0,
        doc.acceptedFormats,
        index + 1,
      );
    });
    for (const risk of risks) {
      const stages = resolveWorkflowStages(svc.id, risk);
      for (const stage of stages) {
        upsertStage.run(
          `${svc.id}:${risk}:${stage.stageOrder}`,
          svc.id,
          risk,
          stage.stageOrder,
          stage.stageCode,
          stage.stageName,
          stage.institutionId,
          stage.isExternalOfficial ? 1 : 0,
          stage.externalPortalUrl ?? "",
          stage.description,
        );
      }
    }
  }
}
