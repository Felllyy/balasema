"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

/**
 * Route-level cross-fade between pages.
 *
 * - Opacity only: a transform on this wrapper would become the containing block for
 *   `position: fixed` descendants (3D map HUD, dialogs) and shift them mid-transition.
 * - The very first render is never animated, so server HTML is visible immediately
 *   (no blank first paint, no dependency on JavaScript for content).
 * - Skipped entirely for `prefers-reduced-motion: reduce`.
 */
let hasRenderedOnce = false;

export default function Template({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  // Captured once per mount: false on the initial page load, true on later client navigations.
  const [animateIn] = useState(() => hasRenderedOnce && !reduceMotion);

  useEffect(() => {
    hasRenderedOnce = true;
  }, []);

  return (
    <motion.div
      initial={animateIn ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
