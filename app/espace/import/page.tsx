import { notFound, redirect } from "next/navigation";
import { shops } from "../../demo";
import { access, client } from "../../connexion/server";
import Importer from "./importer";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Importer un arrivage | Dundaat",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ boutique?: string; demo?: string }>;
}) {
  const { boutique, demo } = await searchParams;
  if (demo === "1") {
    const shop = shops.find((s) => s.slug === boutique);
    if (!shop) notFound();
    return (
      <Importer
        key={shop.slug}
        shop={shop.slug}
        name={shop.name}
        user="demo"
        demo
      />
    );
  }
  const db = await client();
  if (!db) redirect("/connexion");
  const list = await access(db);
  if (!list.length) redirect("/connexion?erreur=acces");
  const shop = boutique ? list.find((s) => s.id === boutique) : list[0];
  if (!shop) redirect("/connexion?erreur=acces");
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect("/connexion");
  return (
    <Importer key={shop.id} shop={shop.id} name={shop.name} user={user.id} />
  );
}
