import { client } from "../../connexion/server";
import { redirect, notFound } from "next/navigation";
import Directory from "./directory";
import "../review.css";
import "./directory.css";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Boutiques partenaires | Dundaat",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>;
}) {
  const demo = (await searchParams).demo === "1";
  if (demo) return <Directory demo initial={[]} />;
  const db = await client();
  if (!db || !(await db.auth.getUser()).data.user) redirect("/connexion");
  if ((await db.rpc("est_admin")).data !== true)
    redirect("/connexion?erreur=admin");
  const { data, error } = await db.rpc("partenaires");
  if (error) throw Error("Liste indisponible");
  return <Directory initial={data} />;
}
