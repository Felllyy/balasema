"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  Bell,
  CheckCheck,
  ChevronRight,
  FileCheck2,
  FilePlus2,
  Send,
  Settings,
  ShieldCheck,
} from "lucide-react";
import {
  markNotificationReadAction,
  markNotificationsReadAction,
} from "@/lib/platform/actions";
import type { HeaderNotificationsPayload } from "@/lib/platform/dashboards";
import type { NotificationRecord } from "@/lib/platform/records";

function formatNotifDate(ts: number): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ts));
}

function NotifKindIcon({ kind }: { kind: NotificationRecord["kind"] }) {
  switch (kind) {
    case "revisi":
      return <AlertCircle size={16} strokeWidth={2} />;
    case "diteruskan":
      return <Send size={15} strokeWidth={2} />;
    case "terbit":
      return <FileCheck2 size={16} strokeWidth={2} />;
    case "verifikasi":
      return <ShieldCheck size={16} strokeWidth={2} />;
    case "baru":
      return <FilePlus2 size={15} strokeWidth={2} />;
    default:
      return <Bell size={15} strokeWidth={2} />;
  }
}

export default function NotificationBell({
  payload,
}: {
  payload: HeaderNotificationsPayload;
}) {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [readIds, setReadIds] = useState<ReadonlySet<number>>(() => new Set());
  const [markedAllLatestId, setMarkedAllLatestId] = useState<number | null>(null);
  const open = openPath === pathname;
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const latestItemId = payload.items[0]?.id ?? -1;
  const allOptimisticallyRead = markedAllLatestId !== null && markedAllLatestId === latestItemId;
  const optimisticReadDelta = payload.items.filter(
    (item) => item.isRead === 0 && readIds.has(item.id),
  ).length;
  const unreadCount = allOptimisticallyRead
    ? 0
    : Math.max(0, payload.unreadCount - optimisticReadDelta);

  const toggle = () => setOpenPath((curr) => (curr === pathname ? null : pathname));
  const close = () => setOpenPath(null);

  const handleNotificationClick = (item: NotificationRecord) => {
    close();
    if (!allOptimisticallyRead && item.isRead === 0 && !readIds.has(item.id)) {
      setReadIds((prev) => {
        const next = new Set(prev);
        next.add(item.id);
        return next;
      });
      void markNotificationReadAction(item.id);
    }
  };

  const handleMarkAllRead = () => {
    setMarkedAllLatestId(latestItemId);
    void markNotificationsReadAction();
  };

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) {
        setOpenPath(null);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenPath(null);
        btnRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const badgeLabel = unreadCount > 9 ? "9+" : String(unreadCount);

  return (
    <div ref={wrapRef} className="notif-bell-wrap">
      <button
        ref={btnRef}
        type="button"
        className="notif-bell-btn"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0
            ? `Notifikasi (${unreadCount} belum dibaca)`
            : "Notifikasi"
        }
        title="Notifikasi"
        onClick={toggle}
      >
        <Bell size={17} strokeWidth={1.85} />
        {unreadCount > 0 && (
          <span className="notif-bell-badge" aria-hidden="true">
            {badgeLabel}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="notif-popover"
            role="dialog"
            aria-label="Daftar notifikasi terbaru"
            style={{ transformOrigin: "top right" }}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.975 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="notif-popover-head">
              <div className="notif-popover-title-wrap">
                <h3>Notifikasi</h3>
                {unreadCount > 0 && (
                  <span className="notif-popover-pill">{unreadCount} baru</span>
                )}
              </div>
              <div className="notif-popover-head-actions">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="notif-head-icon-btn"
                    title="Tandai semua dibaca"
                    aria-label="Tandai semua dibaca"
                    onClick={handleMarkAllRead}
                  >
                    <CheckCheck size={16} />
                  </button>
                )}
                <Link
                  href={payload.viewAllHref}
                  className="notif-head-icon-btn"
                  title="Buka pusat notifikasi"
                  aria-label="Buka pusat notifikasi"
                  onClick={close}
                >
                  <Settings size={16} />
                </Link>
              </div>
            </header>

            {payload.items.length > 0 ? (
              <ul className="notif-popover-list">
                {payload.items.slice(0, 3).map((item) => {
                  const href = item.applicationId
                    ? `${payload.itemBaseHref}/${item.applicationId}`
                    : payload.viewAllHref;
                  const unread = !allOptimisticallyRead && item.isRead === 0 && !readIds.has(item.id);
                  return (
                    <li key={item.id}>
                      <Link
                        href={href}
                        className="notif-pop-row"
                        data-unread={unread}
                        onClick={() => handleNotificationClick(item)}
                      >
                        <span
                          className="notif-icon-circle"
                          data-kind={item.kind}
                          aria-hidden="true"
                        >
                          <NotifKindIcon kind={item.kind} />
                        </span>
                        <span className="notif-pop-content">
                          <span className="notif-pop-text">
                            <strong>{item.title}</strong>
                            <span>{item.message}</span>
                          </span>
                          <time className="notif-pop-time">
                            {formatNotifDate(item.createdAt)}
                          </time>
                        </span>
                        <span className="notif-pop-trailing" aria-hidden="true">
                          {unread && <span className="notif-unread-dot" />}
                          <ChevronRight size={15} />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="notif-popover-empty">
                <span className="notif-icon-circle" data-kind="status" aria-hidden="true">
                  <Bell size={16} />
                </span>
                <p>Belum ada pembaruan notifikasi untuk akun Anda.</p>
              </div>
            )}

            <footer className="notif-popover-foot">
              <Link href={payload.viewAllHref} className="notif-see-all" onClick={close}>
                Lihat Semua Notifikasi
              </Link>
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
