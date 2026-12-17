"use client";
import { useEffect, useState } from "react";
import { get, update } from "idb-keyval";
import { Check, ChevronRight, Store, X } from "lucide-react";
import { shops, items, formatPrice } from "../demo";
import { initial, modes } from "../stock";
import type { Draft } from "../espace/nouveau/model";
import { decide } from "./action";
type Row = Omit<Draft, "photos" | "price" | "clean"> & {
  photos: string[];
  price: number;
  shop: string;
  key?: string;
  blocked?: boolean;
};
export default function Review({ demo, rows }: { demo: boolean; rows: Row[] }) {
  const [list, set] = useState(rows),
    [id, select] = useState(""),
    [filter, filterBy] = useState(""),
    [photo, show] = useState(0),
    [decision, ask] = useState<boolean | null>(null),
    [reason, write] = useState(""),
    [msg, say] = useState(""),
    [busy, lock] = useState(false),
    [ready, loaded] = useState(!demo);
  useEffect(() => {
    if (!demo) return;
    let active = true;
    const urls: string[] = [];
    async function read() {
      const result: Row[] = [];
      for (const s of shops) {
        const key = "pending:" + s.slug;
        for (const d of Object.values(
          (await get<Record<string, Draft>>(key)) || {},
        )) {
          if (d.reviewResult) continue;
          result.push({
            ...d,
            key,
            shop: s.name,
            price: Number(d.price),
            photos: d.photos.map((b) => {
              const u = URL.createObjectURL(b);
              urls.push(u);
              return u;
            }),
          });
        }
      }
      const done = await get<Record<string, string>>("admin:samples");
      for (const i of items.slice(0, 5)) {
        const id = "sample" + i.id;
        if (!done?.[id])
          result.push({
            id,
            title: i.title,
            shop: shops[i.shop].name,
            category: i.type,
            state: i.state,
            size: i.size,
            description: i.note,
            marks: "",
            sale: initial,
            price: i.price,
            photos: ["/demo/" + i.id + ".webp"],
          });
      }
      if (active) {
        set(result);
        loaded(true);
      }
    }
    read().catch(() => say("Lecture impossible. Rechargez la page."));
    return () => {
      active = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [demo]);
  const queue = list.filter((a) => !filter || a.shop === filter);
  const a = queue.find((r) => r.id === id) || queue[0];
  function reset(next = "") {
    select(next);
    show(0);
    ask(null);
    write("");
    say("");
  }
  async function confirm() {
    if (busy || decision === null) return;
    lock(true);
    try {
      if (!demo) {
        if (!(await decide(a.id, decision, reason))) throw Error();
        location.reload();
        return;
      }
      const result = decision ? "Validé" : "Refusé · " + reason.trim();
      if (a.key) {
        await update<Record<string, Draft>>(a.key, (current) => {
          const copy = { ...current };
          if (!copy[a.id] || copy[a.id].reviewResult) throw Error();
          copy[a.id] = { ...copy[a.id], reviewResult: result };
          return copy;
        });
      } else
        await update(
          "admin:samples",
          (old: Record<string, string> | undefined) => ({
            ...old,
            [a.id]: result,
          }),
        );
      set(list.filter((x) => x !== a));
      reset();
      filterBy("");
      say(a.title + (decision ? " · Fiche validée" : " · Fiche refusée"));
    } catch {
      say(
        "Décision non enregistrée. Vérifiez votre connexion et rechargez la file.",
      );
    } finally {
      lock(false);
    }
  }
  return (
    <section className="mwrap">
      <strong>ADMINISTRATION</strong>
      <div className="mheading">
        <h1>Validation des articles</h1>
        <select
          disabled={busy}
          aria-label="Filtrer par boutique"
          value={filter}
          onChange={(e) => {
            filterBy(e.target.value);
            reset();
          }}
        >
          <option value="">Toutes les boutiques</option>
          {Array.from(new Set(list.map((r) => r.shop))).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      {msg && <p role="status">{msg}</p>}
      {!ready ? (
        "Chargement…"
      ) : !a ? (
        <p>Aucun article en attente.</p>
      ) : (
        <div className="mgrid">
          <aside>
            <b>À vérifier · {queue.length}</b>
            {queue.map((r) => (
              <button
                disabled={busy}
                key={r.id}
                aria-pressed={a === r}
                onClick={() => {
                  reset(r.id);
                  document
                    .getElementById("detail")
                    ?.scrollIntoView({ block: "nearest" });
                }}
              >
                <img src={r.photos[0]} alt={r.title} />
                <span>
                  {r.title}
                  <small>{r.shop}</small>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </aside>
          <article id="detail">
            <div>
              <img className="mhero" src={a.photos[photo]} alt={a.title} />
              {a.photos.length > 1 &&
                a.photos.map((u, i) => (
                  <button className="mthumb" key={u} onClick={() => show(i)}>
                    <img src={u} alt={"Photo " + (i + 1)} />
                  </button>
                ))}
            </div>
            <div>
              <span className="mpill">En attente</span>
              <h2>{a.title}</h2>
              <b className="mprice">{formatPrice(a.price)}</b>
              <p>
                <Store size={16} /> {a.shop}
              </p>
              <p>
                {a.category} · {a.state}
                <br />
                {a.size} cm
              </p>
              <b>{modes[(a.sale || initial).mode]}</b>
              {a.sale && a.sale.mode !== "single" && (
                <div>
                  Stock {a.sale.count} · Minimum {a.sale.min}
                  {a.sale.pack > 0 && (
                    <p>
                      {a.sale.pack} pour {formatPrice(a.sale.packPrice)}
                    </p>
                  )}
                  {a.sale.parts.map((p) => (
                    <div key={p.name}>
                      {p.qty} × {p.name} · {formatPrice(p.price)}
                    </div>
                  ))}
                </div>
              )}
              <p>{a.description}</p>
              {a.marks && <p>Défauts signalés · {a.marks}</p>}
              {a.blocked && (
                <p>Vérifiez les photos et l’activation de la boutique.</p>
              )}
              {decision === null ? (
                <div className="mact">
                  <button onClick={() => ask(false)}>
                    <X size={17} /> Refuser
                  </button>
                  <button disabled={a.blocked} onClick={() => ask(true)}>
                    <Check size={18} /> Valider
                  </button>
                </div>
              ) : (
                <>
                  {decision ? (
                    <p>Confirmer la validation de cette fiche ?</p>
                  ) : (
                    <label>
                      Motif du refus pour la boutique
                      <textarea
                        maxLength={500}
                        value={reason}
                        onChange={(e) => write(e.target.value)}
                        placeholder="Précisez la correction attendue (5 caractères minimum)."
                      />
                    </label>
                  )}
                  <div className="mact">
                    <button disabled={busy} onClick={() => ask(null)}>
                      Annuler
                    </button>
                    <button
                      disabled={busy || (!decision && reason.trim().length < 5)}
                      onClick={confirm}
                    >
                      Confirmer
                    </button>
                  </div>
                </>
              )}
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
