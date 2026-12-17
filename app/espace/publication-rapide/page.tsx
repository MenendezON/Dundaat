import { notFound, redirect } from "next/navigation";
import { shops } from "../../demo";
import { access, client } from "../../connexion/server";
import Editor from "../nouveau/editor";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Publication rapide | Dundaat",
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
      <Editor
        quick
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
    <Editor
      quick
      key={shop.id}
      shop={shop.id}
      name={shop.name}
      user={user.id}
    />
  );
}
