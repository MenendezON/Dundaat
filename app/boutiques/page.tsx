import { catalogue } from "../public-data";
import { Provider } from "../use-inventory";
export const dynamic = "force-dynamic";
import { ShopGrid } from "./shop-stock";
import Link from "next/link";

import MapPanel from "./map-panel";
import { seo } from "../site";
export const metadata = seo(
  "Boutiques partenaires à Dakar | Dundaat",
  "Trouvez une boutique de seconde main à Dakar, ses horaires, son adresse et les articles disponibles.",
  "/boutiques",
);
export default async function Directory() {
  const data = await catalogue();
  return (
    <Provider data={data}>
      <div className="heading">
        <div>
          <Link href="/">Accueil</Link> / Boutiques
        </div>
        <h1>Boutiques partenaires</h1>
        <p>Découvrez les pièces disponibles dans chaque quartier de Dakar.</p>
      </div>
      {data.shops.length ? (
        <MapPanel />
      ) : (
        <p>
          Les premières boutiques seront bientôt en ligne.{" "}
          <Link href="/contact">Proposer une boutique</Link>
        </p>
      )}
      <ShopGrid />
    </Provider>
  );
}
