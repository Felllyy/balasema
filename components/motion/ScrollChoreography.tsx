"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Architectural scroll choreography & damped parallax engine.
 * - 100% progressive enhancement: never hides content when JS is disabled.
 * - Honors `prefers-reduced-motion: reduce` with instant static rendering.
 * - Drives:
 *   1. Top editorial reading-progress hairline (`--scroll-progress`)
 *   2. Damped hero scroll depth on `/` (`--hero-depth`)
 *   3. Subtle damped vertical parallax on `[data-parallax]` miniatures (`--py`)
 *   4. Staggered below-the-fold reveals on `[data-animate]` elements via IntersectionObserver
 *   5. Live re-observation via MutationObserver when directory filters update DOM nodes
 */
export default function ScrollChoreography() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const progressEl = document.getElementById("scroll-progress-bar");

    if (reduced) {
      root.dataset.motion = "reduced";
      document.querySelectorAll<HTMLElement>("[data-animate]").forEach((el) => {
        el.dataset.reveal = "visible";
      });
      return;
    }

    root.dataset.motion = "ready";

    const revealed = new WeakSet<Element>();
    const hiddenNodes = new Set<HTMLElement>();
    const pendingInView: HTMLElement[] = [];
    let parallaxNodes: HTMLElement[] = [];

    const io = new IntersectionObserver(
      (entries) => {
        let batchIndex = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          if (revealed.has(el)) continue;
          revealed.add(el);
          hiddenNodes.delete(el);
          io.unobserve(el);
          if (!el.style.getPropertyValue("--reveal-delay")) {
            const explicitDelay = el.dataset.delay;
            const ms = explicitDelay ? Number(explicitDelay) : Math.min(batchIndex * 65, 360);
            el.style.setProperty("--reveal-delay", `${ms}ms`);
          }
          el.dataset.reveal = "visible";
          batchIndex++;
        }
      },
      { threshold: 0.06, rootMargin: "0px 0px -36px 0px" },
    );

    const registerElements = (scope: ParentNode, isMutation = false) => {
      const nodes = scope.querySelectorAll<HTMLElement>("[data-animate]");
      const fold = window.innerHeight * 0.96;
      let aboveCount = 0;

      nodes.forEach((el) => {
        if (revealed.has(el) || el.dataset.reveal === "visible") return;
        const rect = el.getBoundingClientRect();
        const explicitDelay = el.dataset.delay;

        if (isMutation || rect.top < fold) {
          revealed.add(el);
          hiddenNodes.delete(el);
          const ms = explicitDelay ? Number(explicitDelay) : Math.min(aboveCount * 55, 280);
          el.style.setProperty("--reveal-delay", `${ms}ms`);
          el.dataset.reveal = "enter";
          pendingInView.push(el);
          aboveCount++;
        } else {
          if (explicitDelay) {
            el.style.setProperty("--reveal-delay", `${Number(explicitDelay)}ms`);
          }
          el.dataset.reveal = "hidden";
          hiddenNodes.add(el);
          io.observe(el);
        }
      });

      parallaxNodes = Array.from(contentRoot.querySelectorAll<HTMLElement>("[data-parallax]"));

      if (pendingInView.length) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            while (pendingInView.length) {
              const el = pendingInView.shift();
              if (el) el.dataset.reveal = "visible";
            }
          });
        });
      }
    };

    const contentRoot = document.getElementById("konten") ?? document.body;
    registerElements(contentRoot, false);

    // Watch dynamic client updates (e.g., /layanan live filter results)
    const mo = new MutationObserver((mutations) => {
      let hasNewNodes = false;
      for (const m of mutations) {
        if (m.addedNodes.length > 0) {
          hasNewNodes = true;
          break;
        }
      }
      if (hasNewNodes) registerElements(contentRoot, true);
    });
    mo.observe(contentRoot, { childList: true, subtree: true });

    // Damped rAF loop for scroll progress hairline and miniature parallax (zero per-frame querySelectorAll)
    let rafId = 0;
    let running = false;
    let currentProgress = 0;
    const parallaxState = new WeakMap<HTMLElement, number>();

    // O(remaining hidden) bounding-rect sweep so fast Chrome trackpad scrolling never skips an IO reveal
    const sweepReveals = () => {
      if (hiddenNodes.size === 0) return;
      const thresholdY = window.innerHeight * 0.94;
      let batchIndex = 0;
      for (const el of hiddenNodes) {
        if (revealed.has(el)) {
          hiddenNodes.delete(el);
          continue;
        }
        const rect = el.getBoundingClientRect();
        if (rect.top < thresholdY && rect.bottom > -40) {
          revealed.add(el);
          hiddenNodes.delete(el);
          io.unobserve(el);
          if (!el.style.getPropertyValue("--reveal-delay")) {
            const explicitDelay = el.dataset.delay;
            const ms = explicitDelay ? Number(explicitDelay) : Math.min(batchIndex * 60, 320);
            el.style.setProperty("--reveal-delay", `${ms}ms`);
          }
          el.dataset.reveal = "visible";
          batchIndex++;
        }
      }
    };

    const tick = () => {
      sweepReveals();
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const scrollable = doc.scrollHeight > window.innerHeight + 60;
      const targetProgress = scrollable ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      currentProgress += (targetProgress - currentProgress) * 0.22;
      if (Math.abs(targetProgress - currentProgress) < 0.0006) currentProgress = targetProgress;

      if (progressEl) {
        progressEl.style.transform = `scaleX(${currentProgress.toFixed(4)})`;
        progressEl.style.opacity = scrollable && currentProgress > 0.008 ? "1" : "0";
      }

      let stillMoving = Math.abs(targetProgress - currentProgress) >= 0.0006;

      // Smooth damped parallax on architectural miniature artwork
      const vh = window.innerHeight;
      for (let i = 0; i < parallaxNodes.length; i++) {
        const el = parallaxNodes[i];
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) continue;
        const speed = Number(el.dataset.parallax) || 14;
        const centerOffset = (rect.top + rect.height * 0.5 - vh * 0.5) / (vh * 0.65);
        const clamped = Math.max(-1, Math.min(1, centerOffset));
        const targetY = clamped * speed;
        const prevY = parallaxState.get(el) ?? targetY;
        const nextY = prevY + (targetY - prevY) * 0.15;
        const settled = Math.abs(targetY - nextY) < 0.08;
        const finalY = settled ? targetY : nextY;
        parallaxState.set(el, finalY);
        el.style.setProperty("--py", `${finalY.toFixed(2)}px`);
        if (!settled) stillMoving = true;
      }

      if (stillMoving) {
        rafId = requestAnimationFrame(tick);
      } else {
        running = false;
      }
    };

    const scheduleTick = () => {
      if (running) return;
      running = true;
      rafId = requestAnimationFrame(tick);
    };

    scheduleTick();
    window.addEventListener("scroll", scheduleTick, { passive: true });
    window.addEventListener("resize", scheduleTick, { passive: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", scheduleTick);
      window.removeEventListener("resize", scheduleTick);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [pathname]);

  return <div id="scroll-progress-bar" className="scroll-progress" aria-hidden="true" />;
}
