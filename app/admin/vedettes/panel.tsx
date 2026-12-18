"use client";
import { useState, useEffect } from "react";
import { promote } from "./action";
import { type Item, formatPrice } from "../../demo";
type Row = Pick<Item, "id" | "title" | "price" | "status" | "promo"> & {
  shop: string;
};
export default function Panel({ rows, demo }: { rows: Row[]; demo: boolean }) {
  const [list, set] = useState(rows),
    [q, search] = useState(""),
    [message, say] = useState(""),
    [busy, lock] = useState(false),
    [now, tick] = useState(0);
  useEffect(() => {
    const start = Date.now();
    if (demo) {
      const durations: Record<number, number> = { 1: 7, 2: 3, 3: 14, 8: 1, 9: 5, 16: 2 };
      set(rows.map(row => durations[row.id] ? {
        ...row,
        promo: {
          sponsor: [1, 3, 9].includes(row.id),
          fin: new Date(start + durations[row.id] * 86400000).toISOString()
        }
      } : row));
    }
    tick(start);
    const id = setInterval(() => tick(Date.now()), 10000);
    return () => clearInterval(id);
  }, [demo, rows]);
  const active = (r: Row) => !!now && Date.parse(r.promo?.fin || "") > now;
  const visible = list.filter(r=>active(r)&&r.status==="Disponible");
  const filtered = list
    .filter((r) =>
      [r.title, r.shop, r.id]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
    )
    .sort((a, b) => Number(active(b)) - Number(active(a)));
  async function update(r: Row, days: number, sponsor: boolean) {
    if (busy) return;
    lock(true);
    say("");
    try {
      if (!demo && !(await promote(r.id, days, sponsor))) {
        say(
          "Modification refusée. Vérifiez votre accès et la disponibilité de l’article, puis rechargez la page.",
        );
        return;
      }
      const time = Date.now();
      tick(time);
      set(
        list.map((i) =>
          i.id !== r.id
            ? i
            : {
                ...i,
                promo: days
                  ? {
                      fin: new Date(time + days * 86400000).toISOString(),
                      sponsor,
                    }
                  : undefined,
              },
        ),
      );
      say(
        r.title +
          (days
            ? " · Mise en vedette activée pour " + days + " jour(s)."
            : " · Mise en vedette retirée."),
      );
    } catch {
      say("Connexion interrompue. Rechargez pour vérifier la modification.");
    } finally {
      lock(false);
    }
  }
  return (
    <main className="moder spot">
      <a href={demo ? "/admin?demo=1" : "/admin"}>← Administration</a>
      <h1>Articles en vedette</h1>
      {demo && (
        <p className="notice">
          Démonstration · Aucun effet public. Rechargez pour réinitialiser.
        </p>
      )}
      <p>
        Les articles disponibles apparaissent avant les arrivages. La durée
        commence dès la validation. Un article réservé ou vendu est masqué. Le
        délai continue de courir.
      </p>
      <p>
        Pour une prestation payante, sélectionnez « Sponsorisé » après accord
        avec la boutique. Aucun paiement automatique.
      </p>
      {demo && now > 0 && (
        <section aria-label="Aperçu des vedettes">
          <h2>Aperçu côté acheteur</h2>
          <p>{list.length} articles fictifs · {new Set(list.map(r=>r.shop)).size} boutiques · {visible.length} en vedette</p>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {visible.map(r=>(
              <div key={r.id}>
                <img src={"/demo/"+r.id+".webp"} alt={r.title} className="tile"/>
                <em className="spotlabel">★ {r.promo?.sponsor?"Sponsorisé":"En vedette"}</em>
                <p>{r.title}</p>
                <b>{formatPrice(r.price)}</b>
                <small>{r.shop}</small>
              </div>
            ))}
          </div>
          {!visible.length&&<p>Aucune vedette disponible. Sélectionnez un article ci-dessous.</p>}
        </section>
      )}
      <input
        type="search"
        aria-label="Rechercher"
        placeholder="Article, numéro ou boutique"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      <div role="status">{message}</div>
      {!filtered.length && (
        <p>
          {list.length
            ? "Aucun résultat. Essayez le nom de la boutique."
            : "Aucun article publié à afficher."}
        </p>
      )}
      {filtered.map((r) => (
        <section key={r.id}>
          <div className="flex gap-4 items-center">
            <img
              width="74"
              height="74"
              className="rounded-xl object-cover h-[74px]"
              loading="lazy"
              alt=""
              src={demo ? "/demo/" + r.id + ".webp" : "/media/" + r.id + "/0"}
            />
            <div>
              <b>{r.title}</b>
              <p>
                {r.shop} · Nº {r.id}
              </p>
              {formatPrice(r.price)} · {r.status}
            </div>
          </div>
          {active(r) ? (
            <>
              <p>
                ★ {r.promo?.sponsor ? "Sponsorisé" : "En vedette"} ·{" "}
                {r.status !== "Disponible" && "Masqué · "}Fin le{" "}
                {new Date(r.promo!.fin).toLocaleString("fr-FR", {
                  timeZone: "Africa/Dakar",
                })}{" "}
                à Dakar
              </p>
              <button disabled={busy} onClick={() => update(r, 0, false)}>
                Retirer de la sélection
              </button>
            </>
          ) : (
            r.status === "Disponible" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  update(r, Number(f.get("days")), f.get("kind") === "paid");
                }}
              >
                <label>
                  Durée
                  <select name="days" defaultValue="7">
                    {[1, 3, 7, 14, 30].map((n) => (
                      <option key={n} value={n}>
                        {n} jour{n > 1 ? "s" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Placement
                  <select name="kind">
                    <option value="free">Sélection gratuite</option>
                    <option value="paid">Sponsorisé</option>
                  </select>
                </label>
                <button disabled={busy}>Mettre en vedette</button>
              </form>
            )
          )}
        </section>
      ))}
    </main>
  );
}
