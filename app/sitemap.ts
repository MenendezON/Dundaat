import { site } from "./site";
import { catalogue, production } from "./public-data";
import { articlePath } from "./demo";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const paths = [
    "/",
    "/catalogue",
    "/boutiques",
    "/faq",
    "/notre-histoire",
    "/conditions-de-vente",
    "/contact",
  ];
  if (production) {
    const { items, shops } = await catalogue();
    paths.push(
      ...shops.map((s) => "/boutiques/" + s.slug),
      ...items.map(articlePath),
    );
  }
  return paths.map((path) => ({ url: new URL(path, site).href }));
}
