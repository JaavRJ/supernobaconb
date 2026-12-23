/** Primer id libre a partir de `base`: `base`, `base-2`, `base-3`… */
export function freeId(base: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  let id = base;
  for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
  return id;
}
