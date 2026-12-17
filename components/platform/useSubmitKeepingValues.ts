"use client";

import { startTransition, type FormEvent } from "react";

/**
 * React mengosongkan isian setelah `action` formulir selesai, termasuk ketika server menolak data.
 * Mengirim lewat onSubmit mempertahankan isian; `action` tetap dipasang untuk peramban tanpa JavaScript.
 */
export function useSubmitKeepingValues(action: (form: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(() => action(form));
  };
}
