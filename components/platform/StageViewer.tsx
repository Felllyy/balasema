"use client";
import { useState } from "react";
import Carousel from "../Carousel";
import {
  applicationStatusLabels,
  institutions,
  type WorkflowStageTemplate,
  type ApplicationStatus,
} from "@/lib/platform/institutions";

export default function StageViewer({
  stages,
  currentStageOrder,
  status,
}: {
  stages: WorkflowStageTemplate[];
  currentStageOrder: number;
  status: ApplicationStatus;
}) {
  const current = Math.max(
    0,
    stages.findIndex((stage) => stage.stageOrder === currentStageOrder),
  );
  const [selected, select] = useState(current);
  if (!stages.length) return null;
  return (
    <Carousel
      label="Tahapan pemrosesan izin"
      index={Math.min(selected, stages.length - 1)}
      select={select}
      slides={stages.map((stage, i) => {
        const done = status === "terbit" || i < current;
        const locked = !done && i > current;
        const state = done ? "Selesai" : locked ? "Terkunci" : applicationStatusLabels[status];
        return {
          id: stage.stageCode,
          title: stage.stageName + " · " + state,
          locked,
          content: (
            <div className="task-title">
              <small>
                {stage.stageOrder} / {stages.length} · {state}
              </small>
              <h3>{stage.stageName}</h3>
              <strong>{institutions[stage.institutionId].shortName}</strong>
              <p>{stage.description}</p>
              {i === current && status === "perlu_revisi" && <a href="#revisi">Perbaiki berkas →</a>}
              {!locked && stage.isExternalOfficial && stage.externalPortalUrl && (
                <a href={stage.externalPortalUrl} target="_blank" rel="noopener noreferrer">
                  Lanjut ke portal resmi: {stage.externalPortalLabel} ↗
                </a>
              )}
            </div>
          ),
        };
      })}
    />
  );
}
