"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { get, set, update, del } from "idb-keyval";
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  Images,
  ChevronDown,
  X,
} from "lucide-react";
import { formatPrice } from "../../demo";
import { modes } from "../../stock";
import { type Draft } from "../nouveau/model";
import { compress } from "../nouveau/compress";
import { submit } from "../nouveau/actions";
import { existing } from "./check";
import { parse, type Entry } from "./parse";
import "./import.css";

function Picture({ blob }: { blob: Blob }) {
  const [src, change] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    change(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return src ? <img alt="Photo associée" src={src} /> : null;
}
const ready = (r: Entry) => !r.issue && !r.sent && r.draft.photos.length > 0;
export default function Importer({
  shop,
  name,
  user,
  demo = false,
}: {
  shop: string;
  name: string;
  user: string;
  demo?: boolean;
}) {
  const home =
    (demo ? "/espace/demo" : "/espace") +
    "?boutique=" +
    encodeURIComponent(shop);
  const key = "import:" + user + ":" + shop;
  const [lines, show] = useState<Entry[]>([]);
  const [progress, work] = useState("Ouverture…");
  const [error, warn] = useState("");
  const [hint, tell] = useState("");
  const [filter, select] = useState("Toutes");
  const sheet = useRef<HTMLInputElement>(null),
    pictures = useRef<HTMLInputElement>(null),
    modal = useRef<HTMLDialogElement>(null);
  const [replace, reset] = useState(false);
  const [filename, title] = useState("");
  useEffect(() => {
    get<{ lines: Entry[]; filename: string }>(key)
      .then(async (old) => {
        if (old) {
          const ids = (await get<string[]>(key + ":sent")) || [];
          show(
            old.lines.map((r) =>
              ids.includes(r.draft.id) ? { ...r, sent: true } : r,
            ),
          );
          title(old.filename);
          tell("Arrivage repris sur cet appareil.");
        }
      })
      .catch(() => warn("Stockage local indisponible."))
      .finally(() => work(""));
  }, [key]);
  async function save(data: Entry[], file = filename) {
    show(data);
    try {
      await set(key, { lines: data, filename: file });
    } catch {
      warn(
        "Espace insuffisant pour sauvegarder cet arrivage. Gardez cette page ouverte.",
      );
    }
  }
  async function read(file: File) {
    work("Vérification des références…");
    warn("");
    tell("");
    try {
      const entries = await parse(file);
      const refs = entries.filter((e) => !e.issue).map((e) => e.ref);
      const known = demo
        ? Object.values(
            (await get<Record<string, Draft>>("pending:" + shop)) || {},
          ).map((d) => d.reference)
        : await existing(shop, refs).catch(() => {
            throw Error(
              "Vérification impossible. Réessayez une fois connecté.",
            );
          });
      for (const e of entries)
        if (!e.issue && known.includes(e.ref))
          e.issue = "Référence déjà utilisée dans cette boutique.";
      if (lines.length)
        for (const e of entries) {
          const old = lines.find((l) => l.ref === e.ref && !l.issue && !l.sent);
          if (old && !e.issue) e.draft.photos = old.draft.photos;
        }
      title(file.name);
      select("Toutes");
      await save(entries, file.name);
    } catch (e) {
      warn(e instanceof Error ? e.message : "Fichier illisible.");
    } finally {
      work("");
    }
  }
  async function photos(files: File[]) {
    if (!files.length) return;
    warn("");
    tell("");
    const issues: string[] = [];
    const groups = new Map<string, Map<number, File>>();
    const blocked = new Set<string>();
    for (const file of files) {
      const match = /^([A-Z0-9-]+)(?:_([1-5]))?\.(jpe?g|png|webp)$/i.exec(
        file.name,
      );
      const ref = match?.[1].toUpperCase();
      if (!ref || !lines.some((l) => l.ref === ref && !l.issue && !l.sent)) {
        issues.push(file.name + " sans fiche correspondante");
        continue;
      }
      const group = groups.get(ref) || new Map<number, File>();
      const index = Number(match?.[2] || 1);
      if (group.has(index)) {
        blocked.add(ref);
        issues.push(ref + " · numéro de photo répété");
      }
      group.set(index, file);
      groups.set(ref, group);
    }
    const next = [...lines];
    for (const [ref, group] of groups) {
      if (blocked.has(ref)) continue;
      const index = lines.findIndex((l) => l.ref === ref);
      const row = lines[index];
      const list = [...row.draft.photos];
      try {
        for (const [pos, file] of [...group.entries()].sort(
          (a, b) => a[0] - b[0],
        )) {
          work("Compression · " + file.name);
          if (pos > list.length + 1)
            throw Error("numérotez les photos à partir de 1 sans interruption");
          list[pos - 1] = await compress(file);
        }
        const hashes = await Promise.all(
          list.map(async (blob) =>
            new Uint8Array(
              await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()),
            ).join("-"),
          ),
        );
        if (new Set(hashes).size !== list.length)
          throw Error("deux photos identiques");
        next[index] = {
          ...row,
          failed: "",
          draft: { ...row.draft, photos: list },
        };
      } catch (e) {
        issues.push(
          ref +
            " · " +
            ((e as Error).message || "photo illisible ou trop lourde"),
        );
      }
    }
    await save(next);
    work("");
    select("Toutes");
    if (issues.length)
      warn(issues.slice(0, 5).join(" · ") + (issues.length > 5 ? " …" : ""));
    else
      tell("Photos vérifiées. Ouvrez les fiches pour contrôler la couverture.");
  }
  async function send() {
    modal.current?.close();
    warn("");
    tell("");
    select("Toutes");
    const next = [...lines];
    const count = next.filter(ready).length;
    let sent = 0;
    for (const [i, r] of next.entries()) {
      if (!ready(r)) continue;
      work("Soumission " + (sent + 1) + " sur " + count + " · " + r.ref);
      try {
        const { photos, ...d } = r.draft;
        if (demo) {
          await update<Record<string, Draft>>("pending:" + shop, (current) => {
            if (
              Object.values(current || {}).some(
                (a) => a.reference === r.ref && a.id !== d.id,
              )
            )
              throw Error();
            return { ...current, [d.id]: r.draft };
          });
        } else {
          const form = new FormData();
          photos.forEach((b) => form.append("photo", b, "photo.webp"));
          const result = await submit(shop, d, form);
          if (result === "expired") {
            warn(
              "Session expirée ou accès retiré. Reconnectez-vous avec le même compte pour reprendre cet import.",
            );
            break;
          }
          if (!result) throw Error();
        }
        next[i] = { ...r, sent: true, failed: "" };
        sent++;
        await update<string[]>(key + ":sent", (ids) => [...(ids || []), d.id]);
      } catch {
        if (!next[i].sent) next[i] = { ...r, failed: "Envoi non confirmé" };
        warn(
          "Arrêt à la référence " +
            r.ref +
            ". Vérifiez le réseau, le stockage et les références avant de reprendre.",
        );
        break;
      }
    }
    await save(next);
    tell(
      sent +
        " fiche(s) soumise(s) pour validation. Les autres restent sur cet appareil.",
    );
    work("");
  }
  const valid = lines.filter(ready).length,
    submitted = lines.filter((r) => r.sent).length,
    missing = lines.length - valid - submitted;
  const displayed = lines.filter(
    (r) =>
      filter === "Toutes" ||
      (filter === "À corriger"
        ? !r.sent && !ready(r)
        : filter === "Prêtes"
          ? ready(r)
          : r.sent),
  );
  return (
    <div className="bulk">
      {demo && (
        <div className="notice">
          Démonstration · Les fiches restent sur cet appareil
        </div>
      )}
      <header>
        <Link href={home}>
          <ArrowLeft size={18} />
          Tableau de bord
        </Link>
        <strong>{name}</strong>
      </header>
      <main>
        <h1>Importer un arrivage</h1>
        <p>
          Jusqu’à 200 articles par fichier. Chaque fiche sera vérifiée avant
          publication.
        </p>
        <fieldset disabled={!!progress}>
          <div className="guide">
            <h2>1. Préparez le fichier</h2>
            <p>
              Remplacez les quatre exemples en gardant les en-têtes. Le guide
              Excel explique les modes de vente.
            </p>
            <div className="downloads">
              {["xlsx", "csv"].map((ext) => (
                <a key={ext} download href={"/modeles/Dundaat-arrivage." + ext}>
                  <Download size={17} />
                  {ext === "xlsx" ? "Modèle Excel" : "Modèle CSV"}
                </a>
              ))}
            </div>
            <input
              hidden
              type="file"
              ref={sheet}
              accept=".xlsx,.csv"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) read(f);
                e.target.value = "";
              }}
            />
            <button
              onClick={() => {
                if (lines.length) {
                  reset(true);
                  modal.current?.showModal();
                } else sheet.current?.click();
              }}
            >
              <FileSpreadsheet size={19} />
              {lines.length
                ? "Remplacer le fichier"
                : "Choisir un fichier Excel ou CSV"}
            </button>
            {filename && <p>{filename}</p>}
          </div>
          <div className="guide">
            <h2>2. Associez les photos</h2>
            <p>
              Pour TAB01, nommez la couverture TAB01_1.jpg puis TAB01_2.jpg pour
              la deuxième vue. De 1 à 5 photos par article, 12 Mo maximum
              chacune.
            </p>
            <input
              ref={pictures}
              hidden
              type="file"
              multiple
              accept="image/webp,image/jpeg,image/png"
              onChange={(e) => {
                photos(Array.from(e.target.files || []));
                e.target.value = "";
              }}
            />
            <button
              disabled={!lines.some((r) => !r.issue && !r.sent)}
              onClick={() => pictures.current?.click()}
            >
              <Images size={19} />
              Ajouter des photos
            </button>
          </div>
        </fieldset>
        <p role="status">{progress || hint}</p>
        <p role="alert">{error}</p>
        {error.startsWith("Session") && (
          <a href="/connexion" target="_blank" rel="noreferrer">
            Se reconnecter dans un autre onglet
          </a>
        )}
        {!!lines.length && (
          <>
            <h2>3. Vérifiez les fiches</h2>
            <div className="chipsbulk">
              {["Toutes", "Prêtes", "À corriger", "Soumises"].map((s, i) => (
                <button
                  aria-pressed={filter === s}
                  key={s}
                  onClick={() => select(s)}
                >
                  {s} · {[lines.length, valid, missing, submitted][i]}
                </button>
              ))}
            </div>
            {displayed.map(({ draft: d, line, ref, issue, sent, failed }) => (
              <details key={d.id}>
                <summary>
                  <div>
                    <small>
                      Ligne {line} · {ref}
                    </small>
                    <strong>{d.title || "Titre manquant"}</strong>
                    <p
                      className={
                        issue || !d.photos.length || failed ? "bad" : "ok"
                      }
                    >
                      {sent
                        ? "En attente de validation"
                        : issue ||
                          failed ||
                          (d.photos.length
                            ? formatPrice(+d.price) +
                              " · " +
                              d.photos.length +
                              " photo(s)"
                            : "Photo manquante")}
                    </p>
                  </div>
                  <ChevronDown size={18} />
                </summary>
                <div className="thumbs">
                  {d.photos.map((b, i) => (
                    <Picture key={i} blob={b} />
                  ))}
                </div>
                <p>
                  {modes[d.sale.mode]} · Stock {d.sale.count} ·{" "}
                  {formatPrice(+d.price || 0)}
                </p>
                {d.sale.mode === "multi" && (
                  <p>
                    Minimum {d.sale.min}
                    {d.sale.pack
                      ? " · " +
                        d.sale.pack +
                        " pour " +
                        formatPrice(d.sale.packPrice)
                      : ""}
                  </p>
                )}
                {d.sale.parts.map((p, i) => (
                  <p key={i}>
                    {p.qty} × {p.name} · {formatPrice(p.price)} l’unité
                  </p>
                ))}
                <p>
                  {d.category} · {d.state} · {d.size} cm
                </p>
                <p>{d.description}</p>
                <p>{d.clean ? "Aucun défaut visible" : d.marks}</p>
                {issue && (
                  <p>Corrigez la ligne dans votre fichier puis remplacez-le.</p>
                )}
              </details>
            ))}
            <div className="batch">
              <button
                disabled={!valid || !!progress}
                onClick={() => {
                  reset(false);
                  modal.current?.showModal();
                }}
              >
                {progress || "Soumettre les fiches prêtes (" + valid + ")"}
              </button>
            </div>
            {submitted === lines.length && (
              <Link href={home}>Retour au tableau de bord</Link>
            )}
            <button
              className="clear"
              disabled={!!progress}
              onClick={async () => {
                if (
                  confirm(
                    "Retirer ce brouillon de l’appareil ? Les fiches déjà soumises seront conservées.",
                  )
                ) {
                  await del(key);
                  await del(key + ":sent");
                  show([]);
                  title("");
                  warn("");
                  tell("");
                }
              }}
            >
              Effacer le brouillon d’import
            </button>
          </>
        )}
        <dialog ref={modal}>
          <div className="row">
            <h2>{replace ? "Remplacer le fichier ?" : "Confirmer l’envoi"}</h2>
            <button aria-label="Fermer" onClick={() => modal.current?.close()}>
              <X />
            </button>
          </div>
          <p>
            {replace
              ? "Les lignes absentes du nouveau fichier seront retirées du brouillon. Les photos des références valides conservées seront reprises."
              : valid +
                " fiche(s) seront soumises à la validation de Dundaat. Les lignes incomplètes resteront en brouillon."}
          </p>
          <button
            className="cta"
            onClick={() => {
              if (replace) {
                modal.current?.close();
                sheet.current?.click();
              } else send();
            }}
          >
            {replace ? "Choisir le nouveau fichier" : "Confirmer la soumission"}
          </button>
        </dialog>
      </main>
    </div>
  );
}
