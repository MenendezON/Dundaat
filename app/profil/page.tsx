import { redirect } from "next/navigation";
import { ArrowLeft, CircleUserRound, Store, LogOut, ShieldCheck } from "lucide-react";
import { client, access } from "../connexion/server";
import { logout } from "../connexion/actions";
import "./profil.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Mon profil | Dundaat",
  robots: { index: false, follow: false },
};

export default async function Profile() {
  const db = await client();
  if (!db) redirect("/connexion");
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/connexion");
  const [shops, admin] = await Promise.all([
    access(db).catch(() => null),
    db.rpc("est_admin"),
  ]);
  const name = user.user_metadata?.full_name;
  return (
    <main className="account">
      <a href="/"><ArrowLeft size={18}/> Retour à l’accueil</a>
      <h1>Mon profil</h1>
      <section className="identity">
        <CircleUserRound size={44} aria-hidden />
        <div>
          {typeof name === "string" && name.trim() && <h2>{name}</h2>}
          <p>{user.email}</p>
          {admin.data === true && <p>Administrateur Dundaat</p>}
        </div>
      </section>
      {admin.data === true && <a className="account-action" href="/admin"><ShieldCheck/> Ouvrir l’administration</a>}
      <h2>Mes boutiques</h2>
      {(!shops || admin.error) && <p role="alert">Certains accès n’ont pas pu être chargés. <a href="/profil">Réessayer</a></p>}
      {shops?.length === 0 && <p>Aucune boutique active associée à votre compte. <a href="/contact">Contacter Dundaat</a></p>}
      {shops?.map(shop => (
        <section key={shop.id}>
          <h3><Store size={20}/> {shop.name}</h3>
          <p>{shop.role === "gerant" ? "Gérant" : "Éditeur"}</p>
          <a className="account-action" href={"/espace?boutique="+shop.id}>Tableau de bord</a>
          {shop.role === "gerant" && <a href={"/espace/boutique?id="+shop.id}>Modifier ma boutique</a>}
        </section>
      ))}
      <form action={logout}><button><LogOut size={18}/> Se déconnecter</button></form>
    </main>
  );
}
