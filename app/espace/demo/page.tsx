import { demoSales } from "../../stock";
import { items, shops } from "../../demo";
import Board from "../board";
import { notFound } from "next/navigation";
export const metadata = {
  title: "Démonstration boutique | Dundaat",
  robots: { index: false, follow: false },
};
export default async function Demo({
  searchParams,
}: {
  searchParams: Promise<{ boutique?: string }>;
}) {
  const options = shops.map((s) => ({
    id: s.slug,
    name: s.name,
    role: "gerant",
  }));
  const { boutique } = await searchParams;
  const selected = boutique ? options.findIndex((s) => s.id === boutique) : 0;
  if (selected < 0) notFound();
  const rows = items
    .filter((i) => i.shop === selected)
    .map((i) => ({
      id: String(i.id),
      titre: i.title,
      offre: demoSales[i.id],
      prix_fcfa: i.price,
      disponibilite: i.status,
      vues: 24 + ((i.id * 37) % 130),
      clics: 1 + ((i.id * 5) % 14),
      image: "/demo/" + i.id + ".webp",
    }));
  return (
    <Board
      demo
      key={options[selected].id}
      shops={options}
      shop={options[selected]}
      rows={rows}
    />
  );
}
