import "server-only";
export const site = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.NODE_ENV === "development"
      ? "http://localhost:3000"
      : "https://dundaat.vercel.app"),
);
if (!["localhost", "127.0.0.1"].includes(site.hostname))
  site.protocol = "https:";
export function seo(title: string, description: string, path: string) {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      images: ["/partage.png"],
      locale: "fr_SN",
      siteName: "Dundaat",
    },
  };
}
