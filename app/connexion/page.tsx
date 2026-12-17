import Link from "next/link";
import { ArrowLeft, LockKeyhole, Store } from "lucide-react";
import { client, access } from "./server";
import Login from "./login";
import { logout } from "./actions";
import "./login.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Connexion boutique | Dundaat",
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  const { erreur } = await searchParams;
  const db = await client();
  const memberships = db ? await access(db).catch(() => null) : [];
  return (
    <div className="auth">
      <header>
        <Link href="/">
          <img
            src="/Dundaat.svg"
            width="212"
            alt="Dundaat · Meubles et déco de seconde main à Dakar"
          />
        </Link>
        <Link href="/">
          <ArrowLeft size={17} />
          Accueil
        </Link>
      </header>
      <main>
        <div className="authimage">
          <img
            src="/demo/0.webp"
            alt="Salon meublé avec une table basse en bois"
          />
          <span>
            <LockKeyhole size={16} />
            Accès sur invitation
          </span>
        </div>
        <div className="authbox">
          {erreur && (
            <p role="alert">
              {erreur === "admin"
                ? "Cette page est réservée aux administrateurs. Revenez à l’accueil ou utilisez un compte autorisé."
                : erreur === "acces"
                  ? "Connectez-vous avec un compte rattaché à cette boutique. Si votre accès a été retiré, contactez Dundaat."
                  : "Lien invalide ou expiré. Demandez un nouveau lien et ouvrez-le dans ce navigateur."}
            </p>
          )}
          {memberships === null ? (
            <p role="alert">
              Impossible de vérifier vos accès. Réessayez dans un instant.
            </p>
          ) : memberships.length ? (
            <>
              <h1>Connexion réussie</h1>
              <Link href="/espace">Ouvrir le tableau de bord</Link>
              <p>Vos boutiques</p>
              {memberships.map((m) => (
                <p key={m.id}>
                  <strong>{m.name}</strong> ·{" "}
                  {m.role === "gerant" ? "Gérant" : "Éditeur"}
                </p>
              ))}
              <form action={logout}>
                <button>Se déconnecter</button>
              </form>
            </>
          ) : (
            <Login enabled={!!db} />
          )}
          {!db && (
            <Link href="/espace/demo">
              Explorer le tableau de bord de démonstration →
            </Link>
          )}
          <div className="join">
            <Store size={22} />
            <div>
              <strong>Vous avez une boutique à Dakar ?</strong>
              <br />
              <Link href="/contact">Demander à devenir partenaire</Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
