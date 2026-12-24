// Reads and writes the part of the address after "#": #research, #projects/plumbline.
// Anyone can type anything there, so only names on the given lists ever open something.

export type Route = { view: string | null; item: string | null };

export function parseRoute(hash: string, items: Record<string, readonly string[]>): Route {
  let text = '';
  try { text = decodeURIComponent(hash.replace(/^#\/?/, '')); } catch { /* broken % code: treat as home */ }
  const [view = '', item = '', ...extra] = text.toLowerCase().split('/');
  if (!Object.hasOwn(items, view)) return { view: null, item: null };
  const known = extra.length ? undefined : items[view]?.find((name) => name.toLowerCase() === item);
  return { view, item: known ?? null };
}

export const routeHash = ({ view, item }: Route): string =>
  view ? `#${view}${item ? `/${encodeURIComponent(item)}` : ''}` : '';
