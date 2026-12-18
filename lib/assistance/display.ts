import { services } from "@/data/catalog";
import type { Status } from "./store";

export const statusLabels: Record<Status, string> = {
  diajukan: "Diajukan", ditinjau: "Dalam peninjauan", perlu_info: "Menunggu jawaban warga", selesai: "Selesai"
};
export function serviceName(id: string) {
  return services.find((service) => service.id === id)?.title ?? "Layanan BALESEMA";
}
export function formatDate(epoch: number, time = false) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric", month: "short", year: "numeric", ...(time ? { hour: "2-digit", minute: "2-digit" } as const : {}),
    timeZone: "Asia/Jakarta"
  }).format(epoch) + (time ? " WIB" : "");
}
