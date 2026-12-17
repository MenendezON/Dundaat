import Link from "next/link";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/playfair-display/latin-700.css";
import "./style.css";
const description = "Meubles et déco de seconde main à Dakar";
const title = "Dundaat | " + description;
export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title,
  description,
  robots: { index: false, follow: false },
  openGraph: { title, description, images: ["/partage.png"], locale: "fr_SN" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        {children}
        <div className="storyfoot">
          <Link href="/notre-histoire">Notre histoire</Link>
          <Link href="/boutiques">Boutiques partenaires</Link>
          <Link href="/faq">Questions fréquentes</Link>
          <Link href="/conditions-de-vente">Conditions de vente</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/connexion">Espace boutique</Link>
        </div>
      </body>
    </html>
  );
}
