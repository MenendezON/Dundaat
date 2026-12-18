"use client";
import Image from "next/image";
import NewBadge from "./new-badge";
import Chat from "./chat";
import { useData } from "./use-inventory";
import { useState, useEffect } from "react";
import {
  CircleUserRound,
  Heart,
  Search,
  Store,
  House,
  Grid2X2,
  ArrowRight,
  MapPin,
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
export default function Storefront({ filters }: { filters?: Filters }) {
  const { shops, sales: demoSales, version } = useData();
  const router = useRouter();
  const [mode, setMode] = useState(recent);
  const [query, setQuery] = useState(filters?.q || "");
  const [saved, setSaved] = useState<number[]>([]);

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
  const featured = available.filter((i) => i.promo);
  const samples = available.filter(i=>i.example && [1,2,3,8].includes(i.id));
  const bargains = available.filter((i) => !i.example && !i.promo && i.price < 25000);
  const results =
    mode === recent
      ? available.filter((i) => !i.example && !i.promo).slice(0, 4)
      : items.filter((i) => saved.includes(i.id));
  function cards(list: typeof items, layout = "") {
    return (
      <div className={"grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4 md:gap-6 "+layout} tabIndex={layout==="feature-strip"?0:undefined}>
        {list.map((i) => (
          <article key={i.id}>
            <ArticleLink
              href={articlePath(i)}

              className="w-full text-left"
            >
              {i.example ? <time className="fresh overlay">Exemple</time> : <NewBadge date={i.publishedAt} sponsor={i.promo?.sponsor} overlay />}
              <img
                className="tile"
                width="305"
                height="305"
                src={i.photos?.[0] ?? "/demo/" + i.id + ".webp"}
                loading="lazy"
                alt={i.title}
              />
              <b>
                {demoSales[i.id]?.mode === "set" ? "Dès " : ""}
                {price(i.price)}
              </b>
              <span className="block">{i.title}</span>
              {samples.some(s=>s.id===i.id) && <em className="spotlabel">{[1,3].includes(i.id)?"Exemple sponsorisé":"Exemple en vedette"}</em>}
              {i.promo && !i.promo.sponsor && (
                <em className="spotlabel">
                  ★ En vedette
                </em>
              )}
              {filters && (
                <span className="text-sm text-stone-600">{i.state}</span>
              )}
              <small>
                <MapPin size={14} />
                {shops[i.shop].area} · {i.example ? "Hors vente" : i.status}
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
              [CircleUserRound, "Profil"],
            ] as const
          ).map(([Icon, name]) => {
            const label = String(name);
            return (
              <button
                key={label}
                onClick={() => {
                  if (label === "Profil") return router.push("/profil");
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
              <Image
                width={1254}
                height={625}
                sizes="(max-width: 900px) 92vw, 850px"
                loading="eager"
                src="/demo/0.webp"
                alt="Salon ensoleillé avec canapé en bois et table basse ronde"
                fetchPriority="high"
              />
              <div>
                <h1>
                  Rien n'est fini,
                  <br />
                  <em>tout recommence ici.</em>
                </h1>
                <p>Bien meubler sa maison, sans se ruiner.</p>
                <button
                  className="cta"
                  onClick={() =>
                    items.length ? show(all) : router.push("/contact")
                  }
                >
                  {items.length ? "Explorer les articles" : "Nous contacter"}{" "}
                  <ArrowRight size={19} />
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
            {mode === recent && featured.length + samples.length > 0 && (
              <section>
                <div className="row">
                  <h2>Articles en vedette</h2>
                  <div className="strip-actions">
                    {[-1,1].map(step=><button key={step} aria-label={step<0?"Vedettes précédentes":"Vedettes suivantes"} onClick={e=>{
                      const row=e.currentTarget.closest("section")?.querySelector(".feature-strip");
                      if(row)row.scrollBy({left:step*row.clientWidth,behavior:"smooth"});
                    }}>{step<0?"←":"→"}</button>)}
                  </div>
                </div>
                {cards([...featured,...samples],"feature-strip")}
              </section>
            )}
            <section
              id="selection"
              hidden={mode === recent && !!(featured.length || samples.length) && !results.length}
            >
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
                    : !items.length
                      ? "Les premiers arrivages sont en préparation. Revenez bientôt pour découvrir les nouveautés."
                      : "Aucun résultat. Essayez un autre mot ou un quartier."}
                </p>
              )}
              {cards(results)}
            </section>
            {mode === recent && bargains.length > 0 && (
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
            {mode === recent && items.length > 0 && (
              <section>
                <div className="row">
                  <h2>Tous les articles</h2>
                  <button onClick={()=>router.push(url({statut:"Tous"}))}>Voir tout <ArrowRight size={17}/></button>
                </div>
                {cards(items.slice(0,12),"all-preview")}
                {samples.length>0 && <p className="mt-4 text-sm">Les articles marqués « Exemple » sont fictifs et hors vente. <a className="underline" href="/catalogue?q=exemple&statut=Tous">Voir les exemples</a></p>}
              </section>
            )}
            <section id="boutiques">
              {!shops.length && (
                <p>Les adresses des boutiques seront bientôt disponibles.</p>
              )}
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
      <Chat />
    </>
  );
}
