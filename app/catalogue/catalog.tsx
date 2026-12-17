import { useData } from "../use-inventory";
import { useState, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, X, Sofa, Lamp, Grid2X2 } from "lucide-react";
import { type Item } from "../demo";
import { url, search, type Filters } from "./search";

const count = (n: number) => n + " article" + (n === 1 ? "" : "s");
const labels = {
  categorie: "Catégorie",
  type: "Sous-catégorie",
  etat: "État",
  boutique: "Boutique",
  quartier: "Quartier",
  statut: "Disponibilité",
};
const budgets = [25000, 50000];
const money = (n: number) => n.toLocaleString("fr-FR") + " FCFA";
export default function Catalog({
  filters: f,
  items,
  cards,
}: {
  filters: Filters;
  items: Item[];
  cards: (list: Item[]) => ReactNode;
}) {
  const { shops } = useData();
  const router = useRouter();
  const [draft, set] = useState(f);
  const dialog = useRef<HTMLDialogElement>(null);
  const go = (changes: Partial<Filters>) =>
    router.push(url({ ...f, ...changes }));
  const results = search(f, items, shops);
  const invalid = !!draft.max && Number(draft.min) > Number(draft.max);
  function field(k: keyof typeof labels, values: string[]) {
    return (
      <label>
        {labels[k]}
        <select
          value={draft[k]}
          onChange={(e) =>
            set({
              ...draft,
              [k]: e.target.value,
              ...(k === "categorie" ? { type: "" } : {}),
            })
          }
        >
          {k !== "statut" && <option value="">Indifférent</option>}
          {[...new Set(values)].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <div className="catalog">
      <div className="row">
        <h1>Catalogue</h1>
        <span role="status">{count(results.length)}</span>
      </div>
      <div className="filters">
        {(
          [
            [Grid2X2, ""],
            [Sofa, "Meubles"],
            [Lamp, "Décoration"],
          ] as const
        ).map(([Icon, name]) => (
          <button
            key={name}
            aria-pressed={f.categorie === name}
            onClick={() => go({ categorie: name, type: "" })}
          >
            <Icon size={18} />
            {name || "Tout"}
          </button>
        ))}
      </div>
      <div className="budgets">
        {budgets.map((n) => (
          <button
            key={n}
            aria-pressed={f.max === String(n - 1)}
            onClick={() =>
              go({ min: "", max: f.max === String(n - 1) ? "" : String(n - 1) })
            }
          >
            Moins de {money(n)}
          </button>
        ))}
      </div>
      <div className="tools">
        <button
          className="cta"
          onClick={() => {
            set(f);
            dialog.current?.showModal();
          }}
        >
          <SlidersHorizontal size={18} />
          Filtres
        </button>
        <select
          aria-label="Trier par"
          value={f.tri}
          onChange={(e) => go({ tri: e.target.value })}
        >
          <option value="">Plus récents</option>
          <option value="asc">Prix croissant</option>
          <option value="desc">Prix décroissant</option>
        </select>
        <button className="reset" onClick={() => router.push("/catalogue")}>
          Réinitialiser
        </button>
      </div>
      <div className="chips">
        {(Object.keys(f) as (keyof Filters)[]).map((k) => {
          if (
            !f[k] ||
            k === "tri" ||
            k === "categorie" ||
            (k === "max" && budgets.includes(+f[k] + 1))
          )
            return null;
          const value =
            k === "q"
              ? "« " + f.q + " »"
              : k === "min"
                ? "Dès " + money(+f.min)
                : k === "max"
                  ? "Jusqu’à " + money(+f.max)
                  : k === "statut" && f.statut === "Tous"
                    ? "Tous les statuts"
                    : f[k];
          return (
            <button
              key={k}
              onClick={() =>
                go({
                  [k]:
                    k === "statut"
                      ? f.statut === "Disponible"
                        ? "Tous"
                        : "Disponible"
                      : "",
                })
              }
            >
              {value}
              <X size={15} />
            </button>
          );
        })}
      </div>
      {results.length ? (
        cards(results)
      ) : (
        <div className="empty">
          {!items.length ? (
            <>
              <h2>Les arrivages se préparent</h2>
              <p>Vous cherchez un article précis ?</p>
              <button onClick={() => router.push("/contact")}>
                Contacter Dundaat
              </button>
            </>
          ) : (
            <>
              <h2>Aucun article trouvé</h2>
              <p>Essayez « fauteuil » ou « miroir », ou retirez un filtre.</p>
              <button onClick={() => router.push("/catalogue?statut=Tous")}>
                Voir tous les articles
              </button>
            </>
          )}
        </div>
      )}
      <dialog className="panel" ref={dialog} aria-label="Filtres">
        <div className="row">
          <h2>Filtres</h2>
          <button
            aria-label="Fermer les filtres"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <div className="fields">
          {field("categorie", ["Meubles", "Décoration"])}
          {field(
            "type",
            items
              .filter((i) => !draft.categorie || draft.categorie === i.category)
              .map((i) => i.type),
          )}
          {(["min", "max"] as const).map((k) => (
            <label key={k}>
              Prix {k === "min" ? "mini" : "maxi"} (FCFA)
              <input
                inputMode="numeric"
                placeholder={k === "min" ? "0" : "Sans limite"}
                value={draft[k]}
                onChange={(e) =>
                  set({
                    ...draft,
                    [k]: e.target.value.replace(/\D/g, "").slice(0, 9),
                  })
                }
              />
            </label>
          ))}
          {invalid && (
            <p role="alert" className="col-span-2 text-red-800">
              Le prix minimum dépasse le maximum.
            </p>
          )}
          {field("etat", ["Comme neuf", "Très bon", "Bon", "À rénover"])}
          {field("statut", [
            "Disponible",
            "Réservé",
            "Vendu",
            "Sous le minimum",
            "Tous",
          ])}
          {field(
            "boutique",
            shops.map((s) => s.name),
          )}
          {field(
            "quartier",
            shops.map((s) => s.area),
          )}
        </div>
        <div className="actions">
          <button
            className="reset"
            onClick={() =>
              set({
                ...f,
                categorie: "",
                type: "",
                min: "",
                max: "",
                etat: "",
                boutique: "",
                quartier: "",
                statut: "Disponible",
              })
            }
          >
            Réinitialiser
          </button>
          <button
            disabled={invalid}
            className="cta"
            onClick={() => {
              dialog.current?.close();
              go(draft);
            }}
          >
            Voir {count(search(draft, items, shops).length)}
          </button>
        </div>
      </dialog>
    </div>
  );
}
