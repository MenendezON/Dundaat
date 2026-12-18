import "server-only";
import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { items, shops, type Item } from "./demo";
import { demoSales, inventory, type Sale, type Move } from "./stock";
import { categories } from "./espace/nouveau/model";
import type { Data } from "./use-inventory";
export const production = Boolean(
  process.env.SUPABASE_URL ||
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY,
);
export function backend() {
  const url = process.env.SUPABASE_URL,
    key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw Error("Configuration du catalogue incomplète");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (url, init) => fetch(url, { ...init, cache: "no-store" }),
    },
  });
}
type Row = Omit<Item, "category" | "shop"> & {
  count: number;
  slug: string;
  sale: Sale | null;
  moves: Move[];
};
export const catalogue = cache(async (): Promise<Data> => {
  if (!production)
    return {
      items: items.map((item, index) => ({
        ...item,
        publishedAt: new Date(
          Date.now() - (1 + index * 2) * 86400000,
        ).toISOString(),
      })),
      shops,
      sales: demoSales,
      version: "",
    };
  const db = backend();
  const [{ data, error }, spots] = await Promise.all([
    db.rpc("catalogue"),
    db
      .from("vedettes")
      .select("numero,fin,sponsor")
      .gt("fin", new Date().toISOString()),
  ]);
  const placements = new Map(
    (spots.data || []).map((v) => [
      Number(v.numero),
      { fin: v.fin as string, sponsor: v.sponsor as boolean },
    ]),
  );
  if (error || !data) throw Error("Catalogue indisponible");
  const sales: Record<number, Sale> = {};
  const locations = new Map<string, number>(
    data.shops.map((s: (typeof shops)[number], i: number) => [s.slug, i]),
  );
  const list = data.items.map(({ slug, sale, moves, count, ...item }: Row) => {
    let options: ReturnType<typeof inventory>["options"] = [];
    if (sale && sale.mode !== "single") {
      sales[item.id] = sale;
      options = inventory(sale, item.price, moves).options;
    }
    return {
      ...item,
      promo: placements.get(item.id),
      category: categories.Meubles.includes(item.type)
        ? "Meubles"
        : "Décoration",
      shop: locations.get(slug)!,
      options,
      photos: Array.from(
        { length: count },
        (_, n) => "/media/" + item.id + "/" + n,
      ),
    };
  });
  // The sample IDs (1–20) are separate from production numbers (10001+).
  const examples = items.map(i => {
    const sale = demoSales[i.id];
    const options = sale ? inventory(sale, i.price, []).options : [];
    return {
      ...i,
      title: "Exemple · " + i.title,
      shop: data.shops.length + i.shop,
      photos: ["/demo/" + i.id + ".webp"],
      options,
    };
  });
  const sampleShops = shops.map(s => ({
    ...s, slug: "exemple-" + s.slug, name: "Exemple · " + s.name,
    landmark: "Boutique fictive", hours: "Aucun retrait", pin: [],
  }));
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const realtime = key?.startsWith("sb_publishable_")
    ? { url: process.env.SUPABASE_URL!, key }
    : undefined;
  return {
    realtime,
    shops: [...data.shops, ...sampleShops],
    items: [...list, ...examples],
    version: data.version,
    sales: {...demoSales, ...sales},
  };
});
