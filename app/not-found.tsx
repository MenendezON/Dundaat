import Link from "next/link";
export const metadata = { title: "Page introuvable | Dundaat" };
export default function Missing() {
  return (
    <main className="du-state">
      <strong>Dundaat · 404</strong>
      <h1>Cette page est introuvable</h1>
      <p>Le lien a peut-être changé ou l’article a été retiré.</p>
      <Link className="cta" href="/catalogue">
        Explorer le catalogue
      </Link>
    </main>
  );
}
