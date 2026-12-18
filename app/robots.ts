import { site } from "./site";
export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/profil", "/admin", "/connexion", "/espace", "/api/"],
    },
    sitemap: new URL("/sitemap.xml", site).href,
  };
}
