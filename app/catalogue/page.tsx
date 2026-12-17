import { catalogue } from "../public-data";
import { Provider } from "../use-inventory";
export const dynamic = "force-dynamic";
import Storefront from "../storefront";
import { seo } from "../site";
export const metadata = seo(
  "Meubles et décoration d’occasion à Dakar | Dundaat",
  "Filtrez les articles par prix en FCFA, état et quartier. Vérifiez leur disponibilité et contactez directement la boutique.",
  "/catalogue",
);
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const get = (key: string) =>
    typeof params[key] === "string" ? (params[key] as string) : "";
  return (
    <Provider data={await catalogue()}>
      <Storefront
        key={JSON.stringify(params)}
        filters={{
          q: get("q").slice(0, 100),
          categorie: get("categorie"),
          type: get("type"),
          min: get("min"),
          max: get("max"),
          etat: get("etat"),
          boutique: get("boutique"),
          quartier: get("quartier"),
          statut: get("statut") || "Disponible",
          tri: get("tri"),
        }}
      />
    </Provider>
  );
}
