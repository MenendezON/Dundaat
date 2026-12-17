import { redirect, notFound } from "next/navigation";
import { client, access } from "../connexion/server";
import Board, { type Row } from "./board";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Tableau de bord | Dundaat",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ boutique?: string }>;
}) {
  const db = await client();
  if (!db) redirect("/connexion");
  const shops = await access(db);
  if (!shops.length) redirect("/connexion?erreur=acces");
  const { boutique } = await searchParams;
  const shop = boutique ? shops.find((s) => s.id === boutique) : shops[0];
  if (!shop) redirect("/connexion?erreur=acces");
  const rows: Row[] = [];
  for (let start = 0; ; start += 250) {
    const { data, error } = await db
      .from("inventaire")
      .select(
        "id,titre,prix_fcfa,disponibilite,vues,clics,offre,journal,revision",
      )
      .eq("boutique_id", shop.id)
      .order("created_at", { ascending: false })
      .order("id")
      .range(start, start + 249);
    if (error) throw new Error("Inventaire indisponible");
    rows.push(...data);
    if (data.length < 250) break;
  }
  const { data: pending, error } = await db
    .from("articles")
    .select("titre")
    .eq("boutique_id", shop.id)
    .eq("moderation", "en_attente");
  if (error) throw new Error("Soumissions indisponibles");
  const refused = await db
    .from("articles")
    .select("id,titre,motif")
    .eq("boutique_id", shop.id)
    .eq("moderation", "refuse")
    .order("traite_le", { ascending: false })
    .limit(10);
  return (
    <>
      {" "}
      {refused.data?.map((a) => (
        <p className="notice" key={a.id}>
          Fiche refusée · {a.titre} — {a.motif}
        </p>
      ))}{" "}
      <Board
        pending={pending.map((row) => row.titre)}
        key={shop.id}
        shops={shops}
        shop={shop}
        rows={rows}
      />
    </>
  );
}
