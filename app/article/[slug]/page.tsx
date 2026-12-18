import { site } from "../../site";
import { catalogue } from "../../public-data";
import { Provider } from "../../use-inventory";
export const dynamic = "force-dynamic";
import { notFound } from "next/navigation";
import { articlePath, formatPrice } from "../../demo";
import Product from "./product";

type Props = { params: Promise<{ slug: string }> };

async function resolve({ params }: Props) {
  const { slug } = await params;
  const { items, shops } = await catalogue();
  const item = items.find((i) => articlePath(i) === "/article/" + slug);
  if (!item) notFound();
  const base = site;
  const url = new URL(articlePath(item), base).href;
  const image = new URL(item.photos?.[0] ?? "/demo/" + item.id + ".webp", base)
    .href;
  const shop = shops[item.shop];
  const description = [
    item.state,
    item.note,
    shop.name,
    shop.area,
    item.status,
    "Meubles et déco de seconde main à Dakar",
  ].join(" · ");
  return { item, url, image, shop, description };
}
export async function generateMetadata(props: Props) {
  const { item, url, image, description } = await resolve(props);
  const title = item.title + " – " + formatPrice(item.price) + " | Dundaat";
  return {
    title,
    robots: item.example ? {index:false,follow:false} : undefined,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "Dundaat",
      locale: "fr_SN",
      images: [{ url: image, alt: item.title }],
    },
  };
}
export default async function Page(props: Props) {
  const { item, url, image, shop, description } = await resolve(props);
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: item.title,
    description,
    image,
    sku: String(item.id),
    category: item.type,
    offers: {
      "@type": "Offer",
      priceCurrency: "XOF",
      price: item.price,
      url,
      itemCondition: "https://schema.org/UsedCondition",
      availability:
        "https://schema.org/" +
        (item.status === "Disponible"
          ? "InStock"
          : item.status === "Vendu"
            ? "SoldOut"
            : "OutOfStock"),
      seller: { "@type": "Organization", name: shop.name },
    },
  };
  return (
    <Provider data={await catalogue()}>
      {!item.example && <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />}
      <Product
        key={item.id}
        item={item}
        shop={shop}
        photos={item.photos ?? [image.replace(new URL(image).origin, "")]}
        phone={shop.phone}
        whatsapp={shop.whatsapp}
      />
    </Provider>
  );
}
