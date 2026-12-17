import { catalogue } from "../public-data";
import { Provider } from "../use-inventory";
export const dynamic = "force-dynamic";
import { ShopGrid } from "./shop-stock";
import Link from "next/link";

import MapPanel from "./map-panel";
export const metadata = { title: "Boutiques partenaires à Dakar | Dundaat" };
export default async function Directory() {
  return (
    <Provider data={await catalogue()}>
      <div className="heading">
        <div>
          <Link href="/">Accueil</Link> / Boutiques
        </div>
        <h1>Boutiques partenaires</h1>
        <p>Découvrez les pièces disponibles dans chaque quartier de Dakar.</p>
      </div>
      <MapPanel />
      <ShopGrid />
    </Provider>
  );
}
