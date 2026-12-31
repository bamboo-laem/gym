/** One thing the app keeps, as plain data. */
export type Content = Record<string, unknown>;

const isObject = (value: unknown): value is Content => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Whatever the order of the fields. A field that is undefined counts as missing. */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!isObject(a) || !isObject(b)) return false;
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((key) => same(a[key], b[key]));
}

/**
 * Brings together what this phone has and what is online, given what both were before. Null means deleted, or never there.
 * Whoever changed something wins. A change wins over a deletion, so nothing that was logged is lost.
 */
export function mergeRecord(before: Content | null, here: Content | null, there: Content | null): Content | null {
  if (same(here, there) || same(here, before)) return there;
  if (same(there, before)) return here;
  if (!here || !there) return here ?? there;
  return mergeFields(before ?? {}, here, there);
}

function mergeFields(before: Content, here: Content, there: Content): Content {
  const merged: Content = {};
  for (const key of new Set([...Object.keys(here), ...Object.keys(there)])) {
    const value = mergeField(key, before[key], here[key], there[key]);
    if (value !== undefined) merged[key] = value;
  }
  return merged;
}

function mergeField(key: string, before: unknown, here: unknown, there: unknown): unknown {
  if (same(here, there) || same(here, before)) return there;
  if (same(there, before)) return here;
  // The sets of a workout are looked at one by one. A single set is never mixed from two.
  if (key === 'sets' && isObject(here) && isObject(there)) return mergeFields(isObject(before) ? before : {}, here, there);
  return there ?? here;
}
