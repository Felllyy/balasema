import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { dbLocation } from "../config/storage.ts";

export function uploadsDir() {
  const dir = join(dirname(dbLocation()), "uploads");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  return dir;
}
