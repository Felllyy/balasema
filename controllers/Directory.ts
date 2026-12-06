import "server-only";
type Search = Record<string, string | string[] | undefined>;
export async function loadDirectory({ searchParams }: { searchParams: Promise<Search> }) {
  const query = await searchParams;
  const initial = new URLSearchParams();
  for (const key of ["q", "instansi", "kategori"]) {
    const entry = query[key];
    const value = Array.isArray(entry) ? entry[0] : entry;
    if (value) initial.set(key, value);
  }

  return { initial };
}
