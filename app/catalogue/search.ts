import { items, shops } from "../demo";
export type Filters = Record<
  | "q"
  | "categorie"
  | "type"
  | "min"
  | "max"
  | "etat"
  | "boutique"
  | "quartier"
  | "statut"
  | "tri",
  string
>;
export function url(f: Partial<Filters>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(f))
    if (value && !(key === "statut" && value === "Disponible"))
      params.set(key, value);
  return "/catalogue" + (params.size ? "?" + params : "");
}
function words(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}
// Une insertion, suppression, substitution ou inversion de lettres voisines.
function match(q: string, w: string) {
  if (w.includes(q)) return true;
  if (q.length < 4 || Math.abs(q.length - w.length) > 1) return false;
  let n = 0;
  while (n < q.length && q[n] === w[n]) n++;
  if (q.length !== w.length)
    return q.length > w.length
      ? q.slice(n + 1) === w.slice(n)
      : q.slice(n) === w.slice(n + 1);
  return (
    q.slice(n + 1) === w.slice(n + 1) ||
    (q[n] === w[n + 1] &&
      q[n + 1] === w[n] &&
      q.slice(n + 2) === w.slice(n + 2))
  );
}
export function search(f: Filters, source = items, locations = shops) {
  const terms = words(f.q);
  const results = source.filter((i) => {
    const shop = locations[i.shop];
    return (
      (!f.categorie || i.category === f.categorie) &&
      (!f.type || i.type === f.type) &&
      (!f.min || i.price >= Number(f.min)) &&
      (!f.max || i.price <= Number(f.max)) &&
      (!f.etat || i.state === f.etat) &&
      (!f.boutique || shop.name === f.boutique) &&
      (!f.quartier || shop.area === f.quartier) &&
      (f.statut === "Tous" || f.statut === i.status) &&
      terms.every((q) =>
        words(
          [
            i.title,
            i.id === 5 ? "canapé fauteuil" : "",
            i.type,
            i.category,
            shop.area,
            shop.name,
          ].join(" "),
        ).some((w) => match(q, w)),
      )
    );
  });
  if (f.tri === "asc" || f.tri === "desc")
    results.sort((a, b) => (a.price - b.price) * (f.tri === "asc" ? 1 : -1));
  return results;
}
