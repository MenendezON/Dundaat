import Preferences from "./preferences";
import { site } from "./site";
import Link from "next/link";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/playfair-display/latin-700.css";
import "./style.css";
const description = "Meubles et déco de seconde main à Dakar";
const title = "Dundaat | " + description;
export const metadata = {
  metadataBase: site,
  title,
  description,
  twitter: { card: "summary_large_image" },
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
          <Preferences />
        </div>
      </body>
    </html>
  );
}
