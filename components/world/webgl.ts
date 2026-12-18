"use client";

const SOFTWARE_RENDERER_RE =
  /swiftshader|llvmpipe|software|basic render driver|mesa offscreen|subzero/i;

let cachedResult: boolean | null = null;

function markGpuMode(hasHardware: boolean) {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.gpu = hasHardware ? "hardware" : "software";
  }
}

/**
 * Checks whether Chrome/browser provides a genuine hardware-accelerated WebGL2 context.
 * Rejects CPU software fallbacks (e.g. Google SwiftShader when Chrome Graphics Acceleration
 * is disabled) and marks `html[data-gpu="software"]` so heavy CSS backdrop-filters are also
 * automatically disabled on CPU-composited Chrome sessions.
 */
export function hasHardwareWebGL2(): boolean {
  if (typeof window === "undefined" || typeof WebGL2RenderingContext === "undefined") {
    return false;
  }
  if (cachedResult !== null) {
    markGpuMode(cachedResult);
    return cachedResult;
  }

  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      failIfMajorPerformanceCaveat: true,
    });
    if (!gl || gl.isContextLost()) {
      cachedResult = false;
      markGpuMode(false);
      return false;
    }

    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    if (dbg) {
      const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? "");
      if (SOFTWARE_RENDERER_RE.test(renderer)) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        cachedResult = false;
        markGpuMode(false);
        return false;
      }
    }

    gl.getExtension("WEBGL_lose_context")?.loseContext();
    cachedResult = true;
    markGpuMode(true);
    return true;
  } catch {
    cachedResult = false;
    markGpuMode(false);
    return false;
  }
}
