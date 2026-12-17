import { useState, useRef } from "react";
import { X } from "lucide-react";
import { actions, inventory, type Move, type Sale, total } from "../stock";
import { recordMove } from "./actions";
import type { Row } from "./board";
import { formatPrice } from "../demo";
export function Manage({
  row,
  shop,
  demo,
  apply,
}: {
  row: Row;
  shop: string;
  demo: boolean;
  apply: (r: Row) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [part, choose] = useState(0),
    [action, select] = useState(0),
    [qty, count] = useState(row.offre?.min || 1),
    [error, warn] = useState(""),
    [busy, lock] = useState(false);
  const offer = row.offre as Sale,
    log = row.journal || [];
  const { options } = inventory(offer, row.prix_fcfa, log);
  const current = options[part];
  const max =
    action < 2 ? current.free : action === 4 ? current.sold : current.reserved;
  const min = action < 2 ? offer.min : 1;
  async function save() {
    if (!Number.isInteger(qty) || qty < min || qty > max || busy) return;
    const move: Move = { part, action, qty, at: new Date().toISOString() };
    lock(true);
    warn("");
    try {
      let next;
      if (demo) {
        const key = "moves:" + shop + ":" + row.id;
        if (JSON.parse(localStorage.getItem(key) || "[]").length !== log.length)
          throw Error();
        const journal = [...log, move];
        next = {
          journal,
          disponibilite: inventory(offer, row.prix_fcfa, journal).status,
        };
        localStorage.setItem(key, JSON.stringify(journal));
      } else next = await recordMove(shop, row.id, row.revision || 0, move);
      if (!next) throw Error();
      dialog.current?.close();
      apply({ ...row, ...next });
    } catch {
      warn(
        "Stock modifié ou connexion indisponible. Rechargez avant de réessayer.",
      );
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <button
        className="manage"
        onClick={() => {
          warn("");
          dialog.current?.showModal();
        }}
      >
        Gérer le stock
      </button>
      <dialog ref={dialog} className="manager" aria-label="Gestion du stock">
        <div className="row">
          <h2>{row.titre}</h2>
          <button aria-label="Fermer" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        {options.map((o, i) => (
          <div className="counts" key={i}>
            <strong>
              {o.name} · {o.free} disponible{o.free > 1 ? "s" : ""}
            </strong>
            <p>
              {o.reserved} réservé{o.reserved > 1 ? "s" : ""} · {o.sold} vendu
              {o.sold > 1 ? "s" : ""}
              {i > 0 ? " à part" : ""}
            </p>
          </div>
        ))}
        {options.length > 1 && (
          <p>
            Les ensembles utilisent les mêmes pièces. Les quantités ne
            s’additionnent pas.
          </p>
        )}
        <label>
          Article à gérer
          <select value={part} onChange={(e) => choose(+e.target.value)}>
            {options.map((o, i) => (
              <option key={i} value={i}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Mouvement
          <select
            value={action}
            onChange={(e) => {
              select(+e.target.value);
              count(+e.target.value < 2 ? offer.min : 1);
            }}
          >
            {actions.map((a, i) => (
              <option key={a} value={i}>
                {a}
              </option>
            ))}
          </select>
        </label>
        <label>
          Quantité
          <input
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            value={qty || ""}
            onChange={(e) => count(+e.target.value)}
          />
        </label>
        {qty >= min && qty <= max && Number.isInteger(qty) ? (
          <p>
            Tarif pour cette quantité ·{" "}
            {formatPrice(total(offer, current.price, qty))}
          </p>
        ) : (
          <p>
            Quantité impossible · maximum {max}, minimum {min}
          </p>
        )}
        <button
          className="cta"
          disabled={busy || qty < min || qty > max || !Number.isInteger(qty)}
          onClick={save}
        >
          Enregistrer
        </button>
        <p role="alert">{error}</p>
        <details>
          <summary>Historique ({log.length})</summary>
          {[...log].reverse().map((m, i) => (
            <p key={i}>
              {new Date(m.at).toLocaleString("fr-FR", {
                timeZone: "Africa/Dakar",
              })}{" "}
              · {actions[m.action]} · {m.qty} × {options[m.part].name}
            </p>
          ))}
        </details>
      </dialog>
    </>
  );
}
