/** Convert Node 24 `node:sqlite` null-prototype row objects into plain RSC-serializable objects. */
export function plain<T>(row: unknown): T | undefined {
  return row ? ({ ...(row as Record<string, unknown>) } as T) : undefined;
}

export function plainAll<T>(rows: unknown[]): T[] {
  return rows.map((row) => ({ ...(row as Record<string, unknown>) }) as T);
}
