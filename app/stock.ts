export const modes = {
  single: "Pièce unique",
  multi: "Plusieurs exemplaires",
  lot: "Lot indivisible",
  set: "Ensemble ou éléments séparés",
};
export type Sale = {
  mode: keyof typeof modes;
  count: number;
  min: number;
  pack: number;
  packPrice: number;
  parts: { name: string; qty: number; price: number }[];
};
export const initial: Sale = {
  mode: "single",
  count: 1,
  min: 1,
  pack: 0,
  packPrice: 0,
  parts: [],
};
export const actions = [
  "Réserver",
  "Vendre",
  "Libérer",
  "Confirmer la vente",
  "Remettre en stock",
];
export type Move = { part: number; action: number; qty: number; at: string };
export function saleError(s: Sale, p: number) {
  const valid = (n: number, max = 9999) =>
    Number.isInteger(n) && n > 0 && n <= max;
  if (
    !Object.hasOwn(modes, s.mode) ||
    !valid(s.count) ||
    !valid(s.min, s.count) ||
    (s.mode === "single" && s.count !== 1)
  )
    return "Vérifiez le stock et le minimum d’achat.";
  if (s.mode !== "multi" && (s.min !== 1 || s.pack || s.packPrice))
    return "Tarif incompatible avec ce mode.";
  if (
    (s.pack || s.packPrice) &&
    (!valid(s.pack, s.count) ||
      s.pack < Math.max(2, s.min) ||
      !valid(s.packPrice, 999999999) ||
      s.packPrice >= s.pack * p)
  )
    return "Le prix du groupe doit être inférieur au total à l’unité. Vérifiez aussi la quantité.";
  if (
    s.mode === "set" &&
    (s.parts.length < 2 ||
      s.parts.length > 12 ||
      s.parts.some(
        (a) =>
          !a.name.trim() ||
          a.name.length > 60 ||
          !valid(a.qty, 99) ||
          !valid(a.price, 999999999),
      ) ||
      new Set(s.parts.map((a) => a.name.trim().toLowerCase())).size !==
        s.parts.length)
  )
    return "Indiquez au moins deux éléments distincts, leur nombre et leur prix.";
  if (s.mode !== "set" && s.parts.length) return "Composition incorrecte.";
  return "";
}
export function inventory(s: Sale, price: number, moves: Move[] = []) {
  const options = [
    {
      name:
        s.mode === "set"
          ? "Ensemble complet"
          : s.mode === "lot"
            ? "Lot complet"
            : "Unité",
      price,
      qty: 1,
    },
    ...s.parts,
  ].map((o) => ({ ...o, free: 0, reserved: 0, sold: 0 }));
  for (const m of moves) {
    const o = options[m.part];
    if (m.action < 2 && m.qty < s.min) throw Error("Sous le minimum");
    if (!o || !Number.isInteger(m.qty) || m.qty < 1 || !actions[m.action])
      throw Error("Mouvement incorrect");
    o.reserved += m.qty * [1, 0, -1, -1, 0][m.action];
    o.sold += m.qty * [0, 1, 0, 1, -1][m.action];
    if (o.reserved < 0 || o.sold < 0) throw Error("Quantité insuffisante");
  }
  const whole = options[0];
  whole.free = s.count - whole.reserved - whole.sold;
  const base = whole.free;
  for (const o of options.slice(1)) {
    o.free = base * o.qty - o.reserved - o.sold;
    whole.free = Math.min(whole.free, Math.floor(o.free / o.qty));
  }
  if (whole.free < 0) throw Error("Stock insuffisant");
  const status = options.some((o) => o.free >= s.min)
    ? "Disponible"
    : options.some((o) => o.reserved)
      ? "Réservé"
      : options.some((o) => o.free)
        ? "Sous le minimum"
        : "Vendu";
  return { options, status };
}
export function total(s: Sale, price: number, n: number) {
  return s.pack
    ? Math.floor(n / s.pack) * s.packPrice + (n % s.pack) * price
    : n * price;
}
export const demoSales: Record<number, Sale> = {
  5: {
    ...initial,
    mode: "set",
    parts: [
      { name: "Canapé", qty: 1, price: 150000 },
      { name: "Fauteuil", qty: 2, price: 60000 },
    ],
  },
  12: { ...initial, mode: "lot", count: 4 },
  18: { ...initial, mode: "multi", count: 12, pack: 4, packPrice: 50000 },
};
