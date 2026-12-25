// Reads and writes the address of every page: /research/, /projects/plumbline/. Old links with a "#" (#projects/plumbline) still open.
// Anyone can type anything there, so only names on the given lists ever open something.

export type Route = { view: string | null; item: string | null };

// "yuragi-" -> "yuragi", "Routewise" -> "routewise"
export const slug = (name: string): string => name.toLowerCase().replace(/-+$/, '');

export function parseRoute(address: string, items: Record<string, readonly string[]>): Route {
  let text = '';
  try { text = decodeURIComponent(address.replace(/^#?\/?/, '')); } catch { /* broken % code: treat as home */ }
  const [view = '', item = '', ...extra] = text.toLowerCase().replace(/\/(index\.html)?$/, '').split('/');
  if (!Object.hasOwn(items, view)) return { view: null, item: null };
  const known = extra.length ? undefined : items[view]?.find((name) => slug(name) === slug(item));
  return { view, item: known ?? null };
}

export const routePath = ({ view, item }: Route): string => (view ? `/${view}/${item ? `${encodeURIComponent(slug(item))}/` : ''}` : '/');
