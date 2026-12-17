import { production } from "../public-data";
import Link from "next/link";
import { Grid2X2 } from "lucide-react";
import "./shops.css";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="partners">
      {!production && (
        <div className="notice">
          Démonstration · Boutiques et adresses fictives
        </div>
      )}
      <header>
        <Link href="/">
          <img
            width="208"
            src="/Dundaat.svg"
            alt="Dundaat · Meubles et déco de seconde main à Dakar"
          />
        </Link>
        <Link href="/catalogue">
          <Grid2X2 size={18} />
          Catalogue
        </Link>
      </header>
      <main>{children}</main>
    </div>
  );
}
