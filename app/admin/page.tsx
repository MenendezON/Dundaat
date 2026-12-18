import { client } from "../connexion/server";
import { redirect, notFound } from "next/navigation";
import { logout } from "../connexion/actions";
import Review from "./review";
import "./review.css";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Validation des articles | Dundaat",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>;
}) {
  const demo = (await searchParams).demo === "1";
  const rows = [];
  if (!demo) {
    const db = await client();
    if (!db || !(await db.auth.getUser()).data.user) redirect("/connexion");
    if ((await db.rpc("est_admin")).data !== true)
      redirect("/connexion?erreur=admin");
    const { data, error } = await db
      .from("articles")
      .select(
        "id,titre,categorie,prix_fcfa,dimensions_cm,description,defauts,etat,photos,offre,boutiques(nom,active)",
      )
      .eq("moderation", "en_attente")
      .order("created_at")
      .order("id")
      .limit(25);
    if (error) throw Error("File indisponible");
    for (const a of data) {
      const shop = Array.isArray(a.boutiques) ? a.boutiques[0] : a.boutiques;
      const photos =
        (
          await db.storage.from("arrivages").createSignedUrls(a.photos, 1800)
        ).data
          ?.map((p) => p.signedUrl)
          .filter(Boolean) || [];
      rows.push({
        id: a.id,
        title: a.titre,
        category: a.categorie,
        price: a.prix_fcfa,
        size: a.dimensions_cm,
        description: a.description,
        marks: a.defauts,
        state: a.etat,
        sale: a.offre,
        shop: shop?.nom,
        photos,
        blocked:
          !shop?.active || !photos.length || photos.length !== a.photos.length,
      });
    }
  }
  return (
    <div className="moder">
      {demo && (
        <div className="notice">Démonstration · Aucune publication réelle</div>
      )}
      <div className="mbar">
        <img src="/Dundaat.svg" width="155" alt="Dundaat" />
        <a href={demo ? "/admin/vedettes?demo=1" : "/admin/vedettes"}>
          ★ Articles en vedette
        </a>
        <a href={demo ? "/admin/statistiques?demo=1" : "/admin/statistiques"}>
          Statistiques
        </a>
        <a href={demo ? "/admin/boutiques?demo=1" : "/admin/boutiques"}>
          Boutiques partenaires
        </a>
        {demo ? (
          <a href="/espace/demo">Espace boutique ↗</a>
        ) : (
          <form action={logout}>
            <button>Déconnexion</button>
          </form>
        )}
      </div>
      <Review demo={demo} rows={rows} />
    </div>
  );
}
