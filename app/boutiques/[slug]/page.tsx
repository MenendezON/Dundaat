import { seo } from "../../site";
import { catalogue } from "../../public-data";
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(data).replace(/</g, "\\u003c"),
        }}
      />
      <Link className="back" href="/boutiques">
        <ArrowLeft size={18} />
        Toutes les boutiques
      </Link>
      <div className="profile">
        <div>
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
            Retrait en boutique · Paiement à la livraison
          </p>
        </div>
        <Contact id={id} />
      </div>
      <MapPanel id={id} />
      <ShopStock id={id} />
    </Provider>
  );
}
