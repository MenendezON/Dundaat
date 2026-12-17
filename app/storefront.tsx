"use client";
import { useData } from "./use-inventory";
import { useState, useEffect, useRef } from "react";
import {
  Heart,
  Search,
  Store,
  House,
  Grid2X2,
  ArrowRight,
  MapPin,
  MessageCircle,
  X,
  Sofa,
  Lamp,
  Tag,
  Truck,
  ShieldCheck,
} from "lucide-react";
import ArticleLink from "./article-link";
import { useInventory } from "./use-inventory";

import { articlePath } from "./demo";

import { useRouter } from "next/navigation";
import Catalog from "./catalogue/catalog";
import { url, type Filters } from "./catalogue/search";
const price = (p: number) => p.toLocaleString("fr-FR") + " FCFA";
const deals = "Bons plans",
  all = "Tous les articles",
  favorites = "Favoris",
  recent = "Derniers arrivages";
const whatsapp = (process.env.NEXT_PUBLIC_WHATSAPP || "")
  .replace(/[\s().-]/g, "")
  .replace(/^(?:\+221|00221|221)/, "");
const whatsappHref = /^7\d{8}$/.test(whatsapp)
  ? "https://wa.me/221" + whatsapp
  : "";
export default function Storefront({ filters }: { filters?: Filters }) {
  const { shops, sales: demoSales, version } = useData();
  const router = useRouter();
  const [mode, setMode] = useState(recent);
  const [query, setQuery] = useState(filters?.q || "");
  const [saved, setSaved] = useState<number[]>([]);
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    function refresh() {
      try {
        const ids = JSON.parse(
          localStorage.getItem(version ? "dundaat-public" : "dundaat-demo") ||
            "[]",
        );
        if (Array.isArray(ids)) setSaved(ids);
      } catch {}
    }
    refresh();
    window.addEventListener("pageshow", refresh);
    return () => window.removeEventListener("pageshow", refresh);
  }, []);
  function favorite(id: number) {
    const ids = saved.includes(id)
      ? saved.filter((n) => n !== id)
      : [...saved, id];
    setSaved(ids);
    try {
      localStorage.setItem(
        version ? "dundaat-public" : "dundaat-demo",
        JSON.stringify(ids),
      );
    } catch {}
  }
  function show(section: string) {
    if (section !== recent && section !== favorites) {
      router.push(
        url(
          section === all
            ? {}
            : section === deals
              ? { max: "24999" }
              : shops.some((s) => s.name === section)
                ? { boutique: section }
                : { categorie: section },
        ),
      );
      return;
    }
    setMode(section);
    setQuery("");
    document.getElementById("selection")?.scrollIntoView();
  }
  const items = useInventory();
  const available = items.filter((i) => i.status === "Disponible");
  const bargains = available.filter((i) => i.price < 25000);
  const results =
    mode === recent
      ? available.slice(0, 4)
      : items.filter((i) => saved.includes(i.id));
  function cards(list: typeof items) {
    return (
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4 md:gap-6">
        {list.map((i) => (
          <article key={i.id}>
            <ArticleLink
              href={articlePath(i)}

              className="w-full text-left"
            >
              <img
                className="tile"
                width="305"
                height="305"
                src={i.photos?.[0] ?? "/demo/" + i.id + ".webp"}
                loading="lazy"
                alt=""
              />
              <b>
                {demoSales[i.id]?.mode === "set" ? "Dès " : ""}
                {price(i.price)}
              </b>
              <span className="block">{i.title}</span>
              {filters && (
                <span className="text-sm text-stone-600">{i.state}</span>
              )}
              <small>
                <MapPin size={14} />
                {shops[i.shop].area} · {i.status}
              </small>
            </ArticleLink>
            <button
              className="heart"
              aria-label={"Favori · " + i.title}
              aria-pressed={saved.includes(i.id)}
              onClick={() => favorite(i.id)}
            >
              <Heart
                size={19}
                fill={saved.includes(i.id) ? "currentColor" : "none"}
              />
            </button>
          </article>
        ))}
      </div>
    );
  }
  return (
    <>
      {!version && (
        <div className="notice">
          Démonstration · Articles, visuels et boutiques fictifs
        </div>
      )}
      <header>
        <a
          href={filters ? "/" : "#accueil"}
          onClick={() => {
            setMode(recent);
            setQuery("");
          }}
        >
          <img
            src="/Dundaat.svg"
            width="216"
            height="52"
            alt="Dundaat · Meubles et déco de seconde main à Dakar"
          />
        </a>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setMode(recent);
            router.push(url({ ...filters, q: query.trim() }));
          }}
        >
          <input
            type="search"
            maxLength={100}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Que cherchez-vous ?"
            aria-label="Rechercher un article"
          />
          <button aria-label="Rechercher">
            <Search size={21} />
          </button>
        </form>
        <nav>
          {(
            [
              [House, "Accueil"],
              [Grid2X2, "Catalogue"],
              [Heart, favorites],
              [Store, "Boutiques"],
            ] as const
          ).map(([Icon, name]) => {
            const label = String(name);
            return (
              <button
                key={label}
                onClick={() => {
                  if (filters) {
                    if (label === "Catalogue") setMode(recent);
                    if (label === favorites) {
                      setMode(mode === favorites ? recent : favorites);
                      window.scrollTo(0, 0);
                    } else
                      router.push(
                        label === "Accueil"
                          ? "/"
                          : label === "Boutiques"
                            ? "/boutiques"
                            : "/catalogue",
                      );
                    return;
                  }
                  if (label === "Accueil") {
                    setMode(recent);
                    setQuery("");
                    window.scrollTo(0, 0);
                  } else if (label === "Boutiques") router.push("/boutiques");
                  else show(label === favorites ? favorites : all);
                }}
              >
                <Icon size={21} />
                {label}
                {label === favorites && saved.length > 0
                  ? " (" + saved.length + ")"
                  : ""}
              </button>
            );
          })}
        </nav>
      </header>
      <main id="accueil">
        {filters ? (
          mode === favorites ? (
            <>
              <div className="row">
                <h2>Favoris</h2>
                <button onClick={() => setMode(recent)}>Retour</button>
              </div>
              {!results.length && (
                <p>Touchez le cœur d’un article pour le retrouver ici.</p>
              )}
              {cards(results)}
            </>
          ) : (
            <Catalog items={items} filters={filters} cards={cards} />
          )
        ) : (
          <>
            <section className="hero">
              <img src="/demo/0.webp" alt="" fetchPriority="high" />
              <div>
                <h1>
                  Rien n'est fini,
                  <br />
                  <em>tout recommence ici.</em>
                </h1>
                <p>Bien meubler sa maison, sans se ruiner.</p>
                <button className="cta" onClick={() => show(all)}>
                  Explorer les articles <ArrowRight size={19} />
                </button>
              </div>
            </section>
            <div className="filters">
              {(
                [
                  [Grid2X2, all],
                  [Sofa, "Meubles"],
                  [Lamp, "Décoration"],
                  [Tag, deals],
                ] as const
              ).map(([Icon, name]) => (
                <button
                  key={name}
                  aria-pressed={mode === name}
                  onClick={() => show(name)}
                >
                  <Icon size={19} />
                  {name}
                </button>
              ))}
            </div>
            <section id="selection">
              <div className="row">
                <h2>
                  {mode}
                  {mode !== recent && " (" + results.length + ")"}
                </h2>
                <button onClick={() => show(mode === recent ? all : recent)}>
                  {mode === recent ? "Voir tout" : "Retour"}{" "}
                  <ArrowRight size={17} />
                </button>
              </div>
              {!results.length && (
                <p role="status">
                  {mode === favorites
                    ? "Touchez le cœur d’un article pour le retrouver ici."
                    : "Aucun résultat. Essayez un autre mot ou un quartier."}
                </p>
              )}
              {cards(results)}
            </section>
            {mode === recent && (
              <section>
                <div className="row">
                  <h2>Bons plans</h2>
                  <button onClick={() => show(deals)}>
                    Voir tout <ArrowRight size={17} />
                  </button>
                </div>
                <p className="mb-4">Moins de 25 000 FCFA</p>
                {cards(bargains.slice(version ? 0 : 2, version ? 4 : 6))}
              </section>
            )}
            <section id="boutiques">
              <h2>Boutiques partenaires</h2>
              <div className="grid gap-3 md:grid-cols-3 mt-5">
                {shops.map((s) => (
                  <button
                    key={s.slug}
                    onClick={() => router.push("/boutiques/" + s.slug)}
                  >
                    <Store />
                    <span>
                      <strong>{s.name}</strong>
                      <br />
                      {s.area} · {s.landmark}
                      <br />
                      {s.hours}
                    </span>
                    <ArrowRight className="ml-auto" />
                  </button>
                ))}
              </div>
            </section>
          </>
        )}
        <aside>
          <span>
            <ShieldCheck />
            État décrit
          </span>
          <span>
            <Store />
            Retrait en boutique
          </span>
          <span>
            <Truck />
            Paiement à la livraison
          </span>
        </aside>
        {!filters && (
          <footer>
            <h2>Suivez Déco Addict</h2>
            <p>
              {process.env.NEXT_PUBLIC_FACEBOOK_PAGE ? (
                <a href={process.env.NEXT_PUBLIC_FACEBOOK_PAGE}>
                  Voir la page Facebook ↗
                </a>
              ) : (
                "Lien Facebook à confirmer avant la mise en ligne."
              )}
            </p>
          </footer>
        )}
      </main>
      {whatsappHref ? (
        <a
          className="wa"
          aria-label="WhatsApp"
          href={whatsappHref}
          rel="noreferrer"
        >
          <MessageCircle size={29} />
        </a>
      ) : (
        <button
          className="wa"
          aria-label="WhatsApp"
          onClick={() => modal.current?.showModal()}
        >
          <MessageCircle size={29} />
        </button>
      )}
      <dialog ref={modal} aria-label="Aperçu">
        <button
          className="heart"
          aria-label="Fermer"
          onClick={() => modal.current?.close()}
        >
          <X />
        </button>
        <h2>WhatsApp</h2>
        <p className="mt-4">
          {version
            ? "Le numéro de contact est indisponible."
            : "Démonstration · Aucun message ne sera envoyé."}
        </p>
      </dialog>
    </>
  );
}
