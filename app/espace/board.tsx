"use client";
import { useState, useEffect } from "react";
import { get, del } from "idb-keyval";
import type { Draft } from "./nouveau/model";
import { Manage } from "./manage";
import { inventory, type Sale, type Move } from "../stock";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Plus,
  FileSpreadsheet,
  Zap,
  Eye,
  MessageCircle,
  Search,
  LogOut,
  Package,
  RotateCcw,
} from "lucide-react";
import { updateStock } from "./actions";
import { logout } from "../connexion/actions";
import "./board.css";

export type Row = {
  id: string;
  titre: string;
  prix_fcfa: number;
  disponibilite: string;
  vues: number;
  clics: number;
  image?: string;
  offre?: Sale;
  journal?: Move[];
  revision?: number;
};
type Shop = { id: string; name: string; role: string };
const status = ["Disponible", "Réservé", "Vendu"];
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
export default function Board({
  shop,
  shops,
  rows,
  pending = [],
  demo = false,
}: {
  shop: Shop;
  shops: Shop[];
  rows: Row[];
  pending?: string[];
  demo?: boolean;
}) {
  const router = useRouter();
  const [waiting, setWaiting] = useState(pending);
  const [reviews, review] = useState<Draft[]>([]);
  useEffect(() => {
    if (demo)
      get<Record<string, Draft>>("pending:" + shop.id)
        .then((all) => {
          const drafts = Object.values(all || {});
          review(drafts.filter((d) => d.reviewResult));
          setWaiting(drafts.filter((d) => !d.reviewResult).map((d) => d.title));
        })
        .catch(() => {});
  }, [demo, shop.id]);
  const storage = "dundaat-stock-" + shop.id;
  const [stock, set] = useState(rows);
  const [filter, choose] = useState("");
  const [query, search] = useState("");
  const [busy, lock] = useState(false);
  const [undo, remember] = useState<{ row: Row; to: string } | null>(null);
  const [notice, say] = useState("");
  useEffect(() => {
    if (!demo) {
      set(rows);
      return;
    }
    try {
      function withLog(i: Row) {
        const journal = JSON.parse(
          localStorage.getItem("moves:" + shop.id + ":" + i.id) || "[]",
        );
        return {
          ...i,
          journal,
          disponibilite: inventory(i.offre!, i.prix_fcfa, journal).status,
        };
      }
      const saved = JSON.parse(localStorage.getItem(storage) || "{}");
      set(
        rows.map((i) =>
          i.offre
            ? withLog(i)
            : status.includes(saved[i.id])
              ? { ...i, disponibilite: saved[i.id] }
              : i,
        ),
      );
    } catch {}
  }, [rows, demo, storage]);
  async function change(row: Row, to: string, revert = false) {
    if (busy) return;
    lock(true);
    say("");
    remember(null);
    try {
      if (
        !demo &&
        !(await updateStock(shop.id, row.id, row.disponibilite, to))
      ) {
        router.refresh();
        say(
          "Modification refusée ou stock déjà modifié. Vérifiez le statut actuel.",
        );
        return;
      }
      const next = stock.map((i) =>
        i.id === row.id ? { ...i, disponibilite: to } : i,
      );
      set(next);
      let message = row.titre + " · " + to;
      if (demo)
        try {
          localStorage.setItem(
            storage,
            JSON.stringify(
              Object.fromEntries(next.map((r) => [r.id, r.disponibilite])),
            ),
          );
        } catch {
          message += " · Enregistrement local indisponible";
        }
      say(message);
      if (!revert) remember({ row, to });
    } catch {
      say("Connexion interrompue. Actualisez la page pour vérifier le statut.");
    } finally {
      lock(false);
    }
  }
  const visible = stock.filter(
    (i) =>
      (!filter || filter === i.disponibilite) &&
      normalize(i.titre).includes(normalize(query.trim())),
  );
  return (
    <div className="board">
      {demo && (
        <div className="notice">
          Démo · Statistiques fictives · Stock modifié sur cet appareil
          uniquement
        </div>
      )}
      <header>
        <Link href="/">
          <img src="/Dundaat.svg" width="190" alt="Dundaat" />
        </Link>
        {demo ? (
          <Link href="/connexion">
            <LogOut size={17} />
            Quitter la démo
          </Link>
        ) : (
          <form action={logout}>
            <button>
              <LogOut size={18} />
              Se déconnecter
            </button>
          </form>
        )}
      </header>
      <main>
        <div className="overview">
          <div className="shopline">
            <div>
              <p>
                Tableau de bord ·{" "}
                {shop.role === "gerant" ? "Gérant" : "Éditeur"}
              </p>
              <h1>{shop.name}</h1>
            </div>
            {shops.length > 1 && (
              <select
                aria-label="Changer de boutique"
                disabled={busy}
                value=""
                onChange={(e) =>
                  router.push(
                    (demo ? "/espace/demo" : "/espace") +
                      "?boutique=" +
                      encodeURIComponent(e.target.value),
                  )
                }
              >
                <option value="" disabled>
                  Changer de boutique
                </option>
                {shops
                  .filter((s) => s.id !== shop.id)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </select>
            )}
          </div>
          {shop.role === "gerant" && (
            <>
              <div className="numbers">
                <div>
                  <Eye />
                  {stock.reduce((a, r) => a + r.vues, 0)} <span>Vues</span>
                </div>
                <div>
                  <MessageCircle />
                  {stock.reduce((a, r) => a + r.clics, 0)}{" "}
                  <span>Clics WhatsApp</span>
                </div>
              </div>
              <p>
                7 derniers jours · Un clic ne confirme pas l’envoi d’un message.
              </p>
            </>
          )}
        </div>
        <div className="shortcuts">
          {!demo && shop.role === "gerant" && (
            <a href={"/espace/boutique?id=" + shop.id}>Ma boutique</a>
          )}
          <button
            onClick={() =>
              router.push(
                "/espace/nouveau?boutique=" +
                  encodeURIComponent(shop.id) +
                  (demo ? "&demo=1" : ""),
              )
            }
          >
            <Plus />
            Ajouter un article
          </button>
          <button
            onClick={() =>
              router.push(
                "/espace/import?boutique=" +
                  encodeURIComponent(shop.id) +
                  (demo ? "&demo=1" : ""),
              )
            }
          >
            <FileSpreadsheet />
            Importer
          </button>
          <button
            onClick={() =>
              router.push(
                "/espace/publication-rapide?boutique=" +
                  encodeURIComponent(shop.id) +
                  (demo ? "&demo=1" : ""),
              )
            }
          >
            <Zap />
            Publication rapide
          </button>
        </div>
        {demo && (
          <Link href="/admin?demo=1">Tester la validation des articles →</Link>
        )}{" "}
        {reviews.map((d) => (
          <p key={d.id}>
            {d.title} · {d.reviewResult}
          </p>
        ))}
        {waiting.length > 0 && (
          <details className="p-4 rounded-xl bg-amber-50">
            <summary className="cursor-pointer font-semibold">
              En attente de validation ({waiting.length})
            </summary>
            {waiting.map((title, index) => (
              <p key={index} className="py-2 wrap-anywhere">
                {title}
              </p>
            ))}
          </details>
        )}
        <div className="listhead">
          <h2>Mes articles</h2>
          <label>
            <Search size={18} />
            <input
              type="search"
              placeholder="Rechercher un article"
              aria-label="Rechercher un article"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
        </div>
        <div className="stockfilters">
          {["", ...status].map((s, n) => (
            <button
              key={s}
              aria-pressed={filter === s}
              onClick={() => choose(s)}
            >
              <strong>
                {stock.filter((i) => !s || i.disponibilite === s).length}
              </strong>
              {["Tous", "Disponibles", "Réservés", "Vendus"][n]}
            </button>
          ))}
        </div>
        <div role="status" className="feedback">
          {busy ? "Enregistrement…" : notice}
          {undo && (
            <button
              onClick={() =>
                change(
                  { ...undo.row, disponibilite: undo.to },
                  undo.row.disponibilite,
                  true,
                )
              }
            >
              Annuler
            </button>
          )}
        </div>
        {!visible.length && (
          <p className="py-6">
            {stock.length
              ? "Aucun article pour cette sélection."
              : "Aucun article publié dans cette boutique."}
          </p>
        )}
        <ul>
          {visible.map((i) => (
            <li key={i.id}>
              {i.image ? (
                <img alt={i.titre} loading="lazy" src={i.image} />
              ) : (
                <Package />
              )}
              <div className="identifier">
                <strong>{i.titre}</strong>
                {i.offre && i.offre.mode !== "single" && (
                  <p>
                    {i.disponibilite} ·{" "}
                    {inventory(i.offre, i.prix_fcfa, i.journal).options[0].free}{" "}
                    {i.offre.mode === "set"
                      ? "ensemble(s)"
                      : i.offre.mode === "lot"
                        ? "lot(s)"
                        : "unité(s)"}
                  </p>
                )}
                <p>{i.prix_fcfa.toLocaleString("fr-FR")} FCFA</p>
              </div>
              {shop.role === "gerant" && (
                <div className="metrics">
                  <Eye aria-label="Vues" />
                  {i.vues}
                  <MessageCircle aria-label="Clics WhatsApp" />
                  {i.clics}
                </div>
              )}
              {i.offre && i.offre.mode !== "single" ? (
                <Manage
                  row={i}
                  shop={shop.id}
                  demo={demo}
                  apply={(updated) => {
                    set((old) =>
                      old.map((r) => (r.id === updated.id ? updated : r)),
                    );
                    remember(null);
                    say(i.titre + " · Stock mis à jour");
                  }}
                />
              ) : (
                <select
                  aria-label={"Disponibilité de " + i.titre}
                  disabled={busy}
                  className={"state" + status.indexOf(i.disponibilite)}
                  value={i.disponibilite}
                  onChange={(e) => change(i, e.target.value)}
                >
                  {status.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              )}
            </li>
          ))}
        </ul>
        {demo && (
          <button
            className="resetDemo"
            onClick={() => {
              try {
                localStorage.removeItem(storage);
                for (const row of rows)
                  localStorage.removeItem("moves:" + shop.id + ":" + row.id);
                del("pending:" + shop.id)
                  .then(() => setWaiting([]))
                  .catch(() => {});
              } catch {}
              set(rows);
              remember(null);
              say("Stock de démonstration réinitialisé.");
              choose("");
              search("");
            }}
          >
            <RotateCcw size={16} />
            Réinitialiser cette boutique
          </button>
        )}
      </main>
    </div>
  );
}
