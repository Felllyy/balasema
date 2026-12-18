"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { markNotificationReadAction } from "@/lib/platform/actions";

export default function NotificationRowLink({
  notificationId,
  unread,
  href,
  className,
  children,
}: {
  notificationId: number;
  unread: boolean;
  href?: string;
  className: string;
  children: ReactNode;
}) {
  const handleMark = () => {
    if (unread) {
      void markNotificationReadAction(notificationId);
    }
  };

  if (href) {
    return (
      <Link href={href} className={className} data-unread={unread} onClick={handleMark}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={className}
      data-unread={unread}
      onClick={handleMark}
      style={{ width: "100%", border: 0, background: "transparent", textAlign: "left" }}
    >
      {children}
    </button>
  );
}
