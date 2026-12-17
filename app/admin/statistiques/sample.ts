import { items, shops } from "../../demo";
export type Score = {
  label: string;
  boutique?: string;
  vues: number;
  clics: number;
};
export type Stats = {
  actives: number;
  attente: number;
  disponibles: number;
  reserves: number;
  vendus: number;
  serie: { jour: string; vues: number; clics: number }[];
  articles: Score[];
  boutiques: Score[];
};
export function sample(days: number): Stats {
  const articles = items.map((i) => ({
    label: i.title,
    boutique: shops[i.shop].name,
    vues: 0,
    clics: 0,
  }));
  const boutiques = shops.map((s) => ({ label: s.name, vues: 0, clics: 0 }));
  const today = new Date();
  const serie = Array.from({ length: days }, (_, index) => {
    const ago = days - index - 1;
    const jour = new Date(today.getTime() - ago * 86400000)
      .toISOString()
      .slice(0, 10);
    const row = { jour, vues: 0, clics: 0 };
    items.forEach((item, i) => {
      const vues = Math.floor(
        (1 + ((i * 13 + ago * 7) % 11)) *
          (1 + 0.36 * Math.sin(ago * 1.7) + 0.28 * Math.cos(ago * 0.75)) *
          (1 - i / 30),
      );
      const clics = Math.floor((vues + ((ago + i) % 8)) / 9);
      for (const s of [row, articles[i], boutiques[item.shop]]) {
        s.vues += vues;
        s.clics += clics;
      }
    });
    return row;
  });
  const rank = (rows: Score[]) =>
    rows.sort((a, b) => b.vues - a.vues || b.clics - a.clics).slice(0, 5);
  const count = (status: string) =>
    items.filter((i) => i.status === status).length;
  return {
    actives: 2,
    attente: 5,
    disponibles: count("Disponible"),
    reserves: count("Réservé"),
    vendus: count("Vendu"),
    serie,
    articles: rank(articles),
    boutiques: rank(boutiques),
  };
}
