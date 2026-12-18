"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Headset,
  Landmark,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { services } from "@/data/catalog";
import { unifiedLogoutAction } from "@/lib/auth/actions";
import { useAuth } from "@/lib/auth/context";
import { roleBadgeLabel, type AuthIdentity } from "@/lib/auth/types";
import type { HeaderNotificationsPayload } from "@/lib/platform/dashboards";
import { institutions } from "@/lib/platform/institutions";
import Brand from "./Brand";
import NotificationBell from "./NotificationBell";

interface NavItem {
  href: string;
  text: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  exact?: boolean;
}

function getNavigationItems(auth: AuthIdentity | null): NavItem[] {
  if (!auth) {
    return [
      { href: "/", text: "Jelajahi Desa", icon: Compass, exact: true },
      { href: "/layanan", text: "Direktori Layanan", icon: BookOpen },
      { href: "/verifikasi", text: "Periksa Dokumen", icon: ShieldCheck },
    ];
  }
  if (auth.role === "super_admin") {
    return [
      { href: "/", text: "Jelajahi Desa", icon: Compass, exact: true },
      { href: "/admin/super", text: "Dasbor Super Admin", icon: ShieldCheck, exact: true },
      { href: "/admin", text: "5 Instansi", icon: Landmark, exact: true },
      { href: "/layanan", text: "Direktori Layanan", icon: BookOpen },
    ];
  }
  if (auth.role === "admin_instansi" && auth.institutionId) {
    return [
      { href: "/", text: "Jelajahi Desa", icon: Compass, exact: true },
      {
        href: `/admin/${auth.institutionId}`,
        text: `Dasbor ${auth.institutionShortName ?? "Instansi"}`,
        icon: Landmark,
      },
      { href: "/layanan", text: "Direktori Layanan", icon: BookOpen },
    ];
  }
  if (auth.role === "petugas") {
    return [
      { href: "/", text: "Jelajahi Desa", icon: Compass, exact: true },
      { href: "/pendampingan", text: "Meja Petugas", icon: Headset },
      { href: "/layanan", text: "Direktori Layanan", icon: BookOpen },
    ];
  }
  return [
    { href: "/", text: "Jelajahi Desa", icon: Compass, exact: true },
    { href: "/layanan", text: "Direktori Layanan", icon: BookOpen },
    { href: "/dasbor", text: "Dasbor UMKM", icon: LayoutDashboard },
    { href: "/pendampingan", text: "Pendampingan", icon: Headset },
  ];
}

function identityDestination(auth: AuthIdentity): string {
  if (auth.role === "super_admin") return "/admin/super";
  if (auth.role === "admin_instansi" && auth.institutionId) return `/admin/${auth.institutionId}`;
  return "/akun";
}

export default function Header({
  auth: serverAuth,
  notifications,
}: {
  auth?: AuthIdentity | null;
  notifications?: HeaderNotificationsPayload | null;
}) {
  const ctxAuth = useAuth();
  const auth = serverAuth !== undefined ? serverAuth : ctxAuth;
  const pathname = usePathname();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const mobileNav = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [inStory, setInStory] = useState(false);
  const menu = openMenuPath === `${pathname}:${auth?.id ?? "guest"}`;
  const setMenu = (next: boolean) =>
    setOpenMenuPath(next ? `${pathname}:${auth?.id ?? "guest"}` : null);
  const [query, setQuery] = useState("");
  const isHome = pathname === "/";
  const navigation = getNavigationItems(auth);
  const results = services.filter((s) =>
    [s.title, s.buildingName, s.category, ...s.keywords]
      .join(" ")
      .toLocaleLowerCase("id")
      .includes(query.toLocaleLowerCase("id").trim()),
  );

  const instAccent =
    auth?.role === "admin_instansi" && auth.institutionId
      ? institutions[auth.institutionId].color
      : auth?.role === "super_admin"
        ? "#1d2822"
        : undefined;

  function isNavActive(item: NavItem) {
    if (item.exact || item.href === "/") return pathname === item.href;
    return pathname.startsWith(item.href);
  }

  function openSearch() {
    setOpenMenuPath(null);
    setQuery("");
    dialog.current?.showModal();
  }

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else {
          setOpenMenuPath(null);
          setQuery("");
          dialog.current?.showModal();
        }
      }
      if (event.key === "Escape" && menu) {
        setOpenMenuPath(null);
        menuButton.current?.focus();
      }
    }
    window.addEventListener("keydown", keydown);
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
      if (isHome) {
        const story = document.getElementById("cerita-desa");
        if (story) {
          const rect = story.getBoundingClientRect();
          setInStory(rect.top <= 68 && rect.bottom >= 86);
        } else {
          setInStory(false);
        }
      } else {
        setInStory(false);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [menu, isHome]);

  // Keep Safari's top scroll-edge tint & html canvas synced to deep forest while inside #cerita-desa
  // so macOS Safari never bleeds a cream-white gradient behind the transparent story navbar.
  useEffect(() => {
    const active = isHome && inStory;
    const root = document.documentElement;
    if (active) root.dataset.inStory = "true";
    else delete root.dataset.inStory;

    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = active ? "#172a22" : "#f3efe5";

    return () => {
      delete root.dataset.inStory;
      if (meta) meta.content = "#f3efe5";
    };
  }, [isHome, inStory]);

  // Close the mobile menu on a tap outside it, the same way Esc already does.
  useEffect(() => {
    if (!menu) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (mobileNav.current?.contains(target) || menuButton.current?.contains(target)) return;
      setOpenMenuPath(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [menu]);

  return (
    <>
      <header
        className="global-header"
        data-auth-role={auth?.role ?? "guest"}
        data-overlay={isHome ? "true" : "false"}
        data-scrolled={scrolled ? "true" : "false"}
        data-in-story={isHome && inStory ? "true" : "false"}
      >
        <div className="nav-inner shell">
          <Brand />

          <nav className="desktop-nav" aria-label="Navigasi utama">
            {navigation.map((item) => {
              const active = isNavActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={
                    item.href === "/" && isHome
                      ? (event) => {
                          event.preventDefault();
                          window.dispatchEvent(
                            new CustomEvent("civitown:village-mode", { detail: "explore" }),
                          );
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }
                      : undefined
                  }
                >
                  {item.text}
                </Link>
              );
            })}
          </nav>

          <div className="nav-actions">
            <button
              className="search-trigger"
              onClick={openSearch}
              aria-label="Cari layanan"
              title="Cari layanan (⌘K)"
            >
              <Search size={17} strokeWidth={1.85} />
            </button>

            {notifications && <NotificationBell payload={notifications} />}

            {auth ? (
              <>
                <Link
                  href={identityDestination(auth)}
                  className={
                    auth.role === "admin_instansi" || auth.role === "super_admin"
                      ? "admin-identity-pill"
                      : "account-link"
                  }
                  data-role={auth.role}
                  data-institution={auth.institutionId ?? ""}
                  title={`${roleBadgeLabel(auth)} · ${auth.name}`}
                >
                  {instAccent ? (
                    <span className="identity-dot" style={{ backgroundColor: instAccent }} />
                  ) : (
                    <UserRound size={15} />
                  )}
                  <span className="identity-text">
                    {auth.role === "admin_instansi"
                      ? `${auth.institutionCode} · ${auth.name}`
                      : auth.role === "super_admin"
                        ? `Super Admin · ${auth.name}`
                        : auth.name}
                  </span>
                </Link>
                <form action={unifiedLogoutAction} className="header-logout-form">
                  <button
                    type="submit"
                    className="header-logout-btn"
                    aria-label="Keluar dari akun"
                    title="Keluar"
                  >
                    <span>Keluar</span>
                    <span className="btn-orb" aria-hidden="true">
                      <LogOut size={13} />
                    </span>
                  </button>
                </form>
              </>
            ) : pathname === "/masuk" ? (
              <Link href="/layanan" className="header-cta-pill">
                <span>Lihat Layanan</span>
                <span className="btn-orb" aria-hidden="true">
                  <ArrowRight size={14} />
                </span>
              </Link>
            ) : (
              <Link href="/masuk" className="header-cta-pill">
                <span>Masuk / Daftar</span>
                <span className="btn-orb" aria-hidden="true">
                  <ArrowRight size={14} />
                </span>
              </Link>
            )}

            <button
              ref={menuButton}
              className="mobile-menu-button"
              aria-expanded={menu}
              aria-controls="mobile-menu"
              aria-label={menu ? "Tutup menu" : "Buka menu"}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
        {menu && (
          <motion.nav
            ref={mobileNav}
            className="mobile-nav"
            id="mobile-menu"
            aria-label="Navigasi seluler"
            style={{ transformOrigin: "top right" }}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.985 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            {auth && (
              <div className="mobile-identity-card" data-role={auth.role}>
                <div>
                  <span className="mobile-identity-role">{roleBadgeLabel(auth)}</span>
                  <strong>{auth.name}</strong>
                  <small>@{auth.username}</small>
                </div>
                <form action={unifiedLogoutAction}>
                  <button type="submit" className="mobile-logout-btn">
                    <LogOut size={14} /> Keluar
                  </button>
                </form>
              </div>
            )}

            {navigation.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item);
              return (
                <Link
                  href={item.href}
                  key={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMenu(false)}
                >
                  <Icon size={17} />
                  {item.text}
                  <ArrowRight size={15} />
                </Link>
              );
            })}

            {auth && auth.role === "warga" && (
              <Link
                href="/akun"
                aria-current={pathname.startsWith("/akun") ? "page" : undefined}
                onClick={() => setMenu(false)}
              >
                <UserRound size={17} />
                Akun saya
                <ArrowRight size={15} />
              </Link>
            )}

            {!auth && (
              <Link
                href="/masuk"
                aria-current={pathname.startsWith("/masuk") ? "page" : undefined}
                onClick={() => setMenu(false)}
              >
                <LogIn size={17} />
                Masuk / Daftar
                <ArrowRight size={15} />
              </Link>
            )}
          </motion.nav>
        )}
        </AnimatePresence>
      </header>

      <dialog
        ref={dialog}
        className="search-dialog"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current?.close();
        }}
        aria-labelledby="search-title"
      >
        <div className="search-content">
          <div className="dialog-heading">
            <h2 id="search-title">Cari layanan</h2>
            <button
              aria-label="Tutup pencarian"
              onClick={() => dialog.current?.close()}
            >
              <X size={20} />
            </button>
          </div>
          <form
            className="search-field"
            onSubmit={(event) => {
              event.preventDefault();
              dialog.current?.close();
              router.push("/layanan?q=" + encodeURIComponent(query.trim()));
            }}
          >
            <Search size={18} />
            <input
              autoFocus
              aria-label="Kata kunci layanan"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari NIB, izin pangan, halal…"
            />
            <button aria-label="Cari di direktori">
              <ArrowRight size={18} />
            </button>
          </form>
          <p className="search-caption" aria-live="polite">
            {query
              ? results.length + " panduan ditemukan"
              : "Panduan yang tersedia"}
          </p>
          <ul>
            {results.map((s) => (
              <li key={s.id}>
                <Link
                  href={s.actions.guide}
                  onClick={() => dialog.current?.close()}
                >
                  <span>
                    <strong>{s.title}</strong>
                    <small>{s.buildingName}</small>
                  </span>
                  <ArrowRight size={17} />
                </Link>
              </li>
            ))}
          </ul>
          {!results.length && (
            <p className="search-empty">
              Coba kata kunci seperti “NIB”, “pangan”, atau “halal”.
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}
