import { redirect } from "next/navigation";
import { client } from "../../connexion/server";
import { catalogue } from "../../public-data";
import { items, shops } from "../../demo";
import Panel from "./panel";
import "../review.css";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Articles en vedette | Dundaat",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>;
}) {
  const demo = (await searchParams).demo === "1";
  if (!demo) {
    const db = await client();
    if (!db || !(await db.auth.getUser()).data.user) redirect("/connexion");
    if ((await db.rpc("est_admin")).data !== true)
      redirect("/connexion?erreur=admin");
  }
  const data = demo ? { items, shops } : await catalogue();
  return (
    <Panel
      demo={demo}
      rows={data.items.filter(i=>demo || !i.example).map((i) => ({
        id: i.id,
        title: i.title,
        status: i.status,
        shop: data.shops[i.shop].name,
        price: i.price,
        promo: i.promo,
      }))}
    />
  );
}
