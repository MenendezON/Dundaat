import { client, access } from "../../connexion/server";
import Directory from "../../admin/boutiques/directory";
import { redirect } from "next/navigation";
import "../../admin/review.css";
import "../../admin/boutiques/directory.css";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams,
    db = await client();
  if (!db) redirect("/connexion");
  if (
    !id ||
    !(await access(db)).some((s) => s.id === id && s.role === "gerant")
  )
    redirect("/espace");
  const { data, error } = await db.rpc("annuaire", { cible: id });
  if (error || !data?.length)
    return (
      <p>
        Fiche indisponible. <a href="/espace">Retour au tableau de bord</a>
      </p>
    );
  return <Directory initial={data} manager />;
}
