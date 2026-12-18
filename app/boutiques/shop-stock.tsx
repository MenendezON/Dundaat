"use client";
import NewBadge from "../new-badge";
import Link from "next/link";
import { useData } from "../use-inventory";
import { Clock, MapPin, ArrowRight } from "lucide-react";
import ArticleLink from "../article-link";
import { articlePath, formatPrice } from "../demo";
import { useInventory } from "../use-inventory";

import { url } from "../catalogue/search";
export function ShopGrid() {
  const { shops, sales: demoSales } = useData();
  const items = useInventory();
  return (
    <div className="shopgrid">
      {shops.map((s, id) => {
        const available = items.filter(
          (i) => i.shop === id && (s.example || i.status === "Disponible"),
        );
        return (
          <Link className="shopcard" key={s.slug} href={"/boutiques/" + s.slug}>
            <div className="mosaic">
              {available.slice(0, 3).map((i) => (
                <img
                  key={i.id}
                  loading="lazy"
                  alt={i.title}
                  src={i.photos?.[0] ?? "/demo/" + i.id + ".webp"}
                />
              ))}
            </div>
            <div className="shoptext">
              <h2>{s.name}</h2>
              <p>
                <MapPin />
                {s.area} · {s.landmark}
              </p>
              <p>
                <Clock />
                {s.hours}
              </p>
              <strong>
                {available.length} {s.example ? "articles fictifs" : "articles disponibles"} <ArrowRight />
              </strong>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
export function ShopStock({ id }: { id: number }) {
  const { shops, sales: demoSales } = useData();
  const s = shops[id];
  const available = useInventory().filter(
    (i) => i.shop === id && (s.example || i.status === "Disponible"),
  );
  return (
    <>
      <div className="row">
        <h2>{available.length} {s.example ? "articles fictifs" : "articles disponibles"}</h2>
        <Link href={url({ boutique: s.name })}>Filtrer</Link>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {available.map((i) => (
          <ArticleLink className="stocklink" href={articlePath(i)} key={i.id}>
            <NewBadge sponsor={i.promo?.sponsor} date={i.publishedAt} overlay />
            <img
              className="tile"
              src={i.photos?.[0] ?? "/demo/" + i.id + ".webp"}
              loading="lazy"
              alt={i.title}
            />
            {i.promo && !i.promo.sponsor && (
              <em className="spotlabel">
                ★ En vedette
              </em>
            )}
            <b>
              {demoSales[i.id]?.mode === "set" ? "Dès " : ""}
              {formatPrice(i.price)}
            </b>
            <br />
            {i.title}
            <br />
            <span>{i.state}</span>
          </ArticleLink>
        ))}
      </div>
    </>
  );
}
