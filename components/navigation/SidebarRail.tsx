"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ClipboardList, Compass, Headset, Home, Landmark, MapPin, ShieldCheck } from "lucide-react";
import { useAuth } from "@/lib/auth/context";
import type { AuthIdentity } from "@/lib/auth/types";

interface RailLink {
  href: string;
  label: string;
  icon: typeof Compass;
}

/** Satu jalan pintas sesuai peran. Navigasi antarhalaman lainnya ada di menu utama. */
function getRailLink(auth: AuthIdentity | null): RailLink | null {
  if (auth?.role === "warga") {
    return { href: "/dasbor?tab=pelacakan", label: "Riwayat pengajuan", icon: ClipboardList };
  }
  if (auth?.role === "admin_instansi" && auth.institutionId) {
    return {
      href: `/admin/${auth.institutionId}?status=diajukan`,
      label: "Antrean baru",
      icon: Landmark,
    };
  }
  if (auth?.role === "super_admin") return { href: "/admin", label: "Portal 5 instansi", icon: ShieldCheck };
  if (auth?.role === "petugas") return { href: "/pendampingan", label: "Meja petugas", icon: Headset };
  return null;
}

/** Rel kendali desa 3D. Hanya tampil di halaman desa agar tidak mengulang menu utama di halaman lain. */
export default function SidebarRail({ auth: serverAuth }: { auth?: AuthIdentity | null }) {
  const ctxAuth = useAuth();
  const auth = serverAuth !== undefined ? serverAuth : ctxAuth;
  const pathname = usePathname();
  const [homeState, setHomeState] = useState<"showcase" | "explore" | "focus">("showcase");
  const [pastCanvas, setPastCanvas] = useState(false);

  useEffect(() => {
    function onVillageState(event: Event) {
      const detail = (event as CustomEvent<"showcase" | "explore" | "focus">).detail;
      if (detail === "showcase" || detail === "explore" || detail === "focus") setHomeState(detail);
    }
    // The rail controls only the 3D canvas; hide it once the canvas has mostly scrolled away.
    function onScroll() {
      setPastCanvas(window.scrollY > window.innerHeight * 0.55);
    }
    onScroll();
    window.addEventListener("civitown:village-state", onVillageState);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("civitown:village-state", onVillageState);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  if (pathname !== "/") return null;

  const shortcut = getRailLink(auth);
  const ownBuilding = auth?.role === "admin_instansi" ? auth.managedBuildingId : null;
  const modes = [
    { mode: "showcase", label: "Ringkasan desa", icon: Home, active: homeState === "showcase" },
    { mode: "explore", label: "Mode jelajah", icon: Compass, active: homeState !== "showcase" },
  ] as const;

  return (
    <aside
      className="sidebar-rail"
      data-home-canvas="true"
      data-hidden={pastCanvas ? "true" : "false"}
      aria-label="Kendali tampilan desa"
    >
      <div className="rail-group">
        {modes.map(({ mode, label, icon: Icon, active }) => (
          <button
            key={mode}
            type="button"
            className="rail-item"
            data-active={active ? "true" : "false"}
            aria-pressed={active}
            aria-label={label}
            onClick={() => {
              window.dispatchEvent(new CustomEvent("civitown:village-mode", { detail: mode }));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
            <span className="rail-tooltip" aria-hidden="true">
              {label}
            </span>
          </button>
        ))}
        {ownBuilding && (
          <RailShortcut href={`/?lokasi=${ownBuilding}`} label="Gedung instansi Anda" icon={MapPin} />
        )}
      </div>
      {shortcut && (
        <>
          <span className="rail-divider" aria-hidden="true" />
          <div className="rail-group">
            <RailShortcut {...shortcut} />
          </div>
        </>
      )}
    </aside>
  );
}

function RailShortcut({ href, label, icon: Icon }: RailLink) {
  return (
    <Link href={href} className="rail-item" data-active="false" aria-label={label}>
      <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
      <span className="rail-tooltip" aria-hidden="true">
        {label}
      </span>
    </Link>
  );
}
