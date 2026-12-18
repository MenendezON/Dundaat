import { seo } from "../../site";
import { backend, production, catalogue } from "../../public-data";
import { Provider } from "../../use-inventory";
export const dynamic = "force-dynamic";
import { ShopStock } from "../shop-stock";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, MapPin, ArrowLeft, Store } from "lucide-react";

import MapPanel, { Contact } from "../map-panel";

type Props = { params: Promise<{ slug: string }> };

async function findShop({ params }: Props) {
  const { slug } = await params;
  const { shops } = await catalogue();
  return shops.find((s) => s.slug === slug) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const s = await findShop(props);
  if (s.example) return {title:s.name+" | Dundaat", description:"Boutique fictive de démonstration. Aucun retrait possible.",robots:{index:false,follow:false}};
  return seo(
    s.name + " à " + s.area + " | Dundaat",
    "Meubles et déco de seconde main à Dakar · " + s.landmark + " · " + s.hours,
    "/boutiques/" + s.slug,
  );
}
export default async function Page(props: Props) {
  const s = await findShop(props);
  const { shops } = await catalogue();
  const id = shops.indexOf(s);
  const images = production && !s.example
    ? (await backend().rpc("visuels_boutique", { adresse: s.slug })).data
    : null;
  const data = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: s.name,
    address: {
      "@type": "PostalAddress",
      addressCountry: "SN",
      addressLocality: "Dakar",
      streetAddress: s.area + " · " + s.landmark,
    },
    geo: { "@type": "GeoCoordinates", latitude: s.pin[0], longitude: s.pin[1] },
    telephone: s.phone ?? undefined,
  };
  return (
    <Provider data={await catalogue()}>
      {!s.example && <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(data).replace(/</g, "\\u003c"),
        }}
      />}
      <Link className="back" href="/boutiques">
        <ArrowLeft size={18} />
        Toutes les boutiques
      </Link>
      {images?.couverture && (
        <img
          style={{
            width: "100%",
            maxHeight: 360,
            objectFit: "cover",
            borderRadius: 20,
          }}
          src={"data:image/webp;base64," + images.couverture}
          alt={"Couverture de " + s.name}
        />
      )}
      <div className="profile">
        <div>
          {images?.logo && (
            <img
              width={96}
              height={96}
              style={{ borderRadius: 18 }}
              src={"data:image/webp;base64," + images.logo}
              alt={"Logo de " + s.name}
            />
          )}
          <h1>{s.name}</h1>
          <p>
            <MapPin />
            {s.area}, Dakar · {s.landmark}
          </p>
          <p>
            <Clock />
            {s.hours}
          </p>
          <p>
            <Store />
            {s.example ? "Exemple · Articles fictifs hors vente" : "Retrait en boutique · Paiement à la livraison"}
          </p>
        </div>
        {!s.example && <Contact id={id} />}
      </div>
      {!s.example && <MapPanel id={id} />}
      <ShopStock id={id} />
    </Provider>
  );
}
