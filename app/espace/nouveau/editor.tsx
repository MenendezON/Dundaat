"use client";
import dynamic from "next/dynamic";
const Paste = dynamic(() => import("../publication-rapide/paste"));
import { Sales } from "./sales";
import { initial, modes } from "../../stock";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { get, set, del, update } from "idb-keyval";
import { ArrowLeft, Camera, Images, X, CheckCircle, Eye } from "lucide-react";
import { categories, states, type Draft, validate } from "./model";
import { submit } from "./actions";
import "./editor.css";

function fresh(): Draft {
  return {
    id: crypto.randomUUID(),
    sale: initial,
    title: "",
    price: "",
    size: "",
    category: "",
    state: "",
    description: "",
    marks: "",
    clean: false,
    photos: [],
  };
}
import { compress } from "./compress";
function Photo({ file }: { file: Blob }) {
  const [src, show] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(file);
    show(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return src ? <img src={src} alt="Photo de l’article" /> : null;
}
export default function Editor({
  shop,
  name,
  user,
  demo = false,
  quick = false,
}: {
  shop: string;
  name: string;
  user: string;
  demo?: boolean;
  quick?: boolean;
}) {
  const [composing, compose] = useState(quick);
  const key = (quick ? "quick:" : "draft:") + user + ":" + shop;
  const home =
    (demo ? "/espace/demo" : "/espace") +
    "?boutique=" +
    encodeURIComponent(shop);
  const [d, edit] = useState<Draft>();
  const [busy, work] = useState("");
  const [error, warn] = useState("");
  const [saved, status] = useState("");
  const [done, finish] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  useEffect(() => {
    get<Draft>(key)
      .then((old) => {
        edit(old ? { ...old, sale: old.sale || initial } : fresh());
        if (old) compose(false);
        if (old) status("Brouillon repris sur cet appareil.");
      })
      .catch(() => {
        edit(fresh());
        status("Stockage local indisponible.");
      });
  }, [key]);
  function patch(change: Partial<Draft>) {
    if (!d) return;
    const next = { ...d, ...change };
    edit(next);
    warn("");
    status("Enregistrement…");
    set(key, next)
      .then(() => status("Brouillon enregistré sur cet appareil."))
      .catch(() =>
        status("Brouillon non enregistré. Vérifiez l’espace disponible."),
      );
  }
  async function add(files: File[]) {
    if (!d || !files.length) return;
    if (d.photos.length + files.length > 5) {
      warn("Choisissez au maximum cinq photos au total.");
      return;
    }
    work("Compression des photos…");
    warn("");
    try {
      const photos = [...d.photos];
      for (const file of files) {
        const blob = await compress(file);
        const a = new Uint8Array(await blob.arrayBuffer());
        for (const other of photos.filter((p) => p.size === blob.size)) {
          const b = new Uint8Array(await other.arrayBuffer());
          if (a.every((v, i) => v === b[i])) throw Error("double");
        }
        photos.push(blob);
      }
      patch({ photos });
    } catch (e) {
      warn(
        e instanceof Error && e.message === "double"
          ? "Cette photo est déjà présente."
          : "Choisissez des fichiers JPEG, PNG ou WebP de 12 Mo maximum chacun.",
      );
    } finally {
      work("");
    }
  }
  async function send() {
    if (!d || busy) return;
    const { photos, ...details } = d;
    work("Envoi en cours…");
    warn("");
    try {
      if (demo)
        await update<Record<string, Draft>>("pending:" + shop, (current) => ({
          ...current,
          [d.id]: d,
        }));
      else {
        const form = new FormData();
        for (const file of photos) form.append("photo", file, "photo.webp");
        const result = await submit(shop, details, form);
        if (result === "expired") {
          await set(key, d);
          modal.current?.close();
          warn(
            "Session expirée ou accès retiré. Brouillon enregistré ici. Reconnectez-vous avec le même compte puis reprenez l’envoi.",
          );
          return;
        }
        if (!result) throw Error();
      }
      modal.current?.close();
      finish(true);
      try {
        await del(key);
      } catch {
        status("La copie locale n’a pas pu être supprimée.");
      }
      window.scrollTo(0, 0);
    } catch {
      warn(
        "Envoi non confirmé. Vérifiez votre connexion et votre accès à la boutique, puis réessayez.",
      );
      modal.current?.close();
    } finally {
      work("");
    }
  }
  return (
    <div className="editor">
      {demo && (
        <div className="notice">Démonstration · Aucune publication réelle</div>
      )}
      <header>
        <Link href={home}>
          <ArrowLeft size={18} />
          Tableau de bord
        </Link>
        <strong>{name}</strong>
      </header>
      <main>
        {done ? (
          <div className="sheet">
            <CheckCircle size={36} />
            <h1 role="status">Merci ! Votre fiche attend sa validation.</h1>
            <p>
              {d?.title}{" "}
              {demo
                ? "a été enregistré dans la démonstration sur cet appareil."
                : "a été soumis pour vérification."}{" "}
              L’article n’est pas encore visible dans le catalogue.
            </p>
            <Link href={home}>Retour au tableau de bord</Link>
            <button
              className="cta"
              onClick={() => {
                edit(fresh());
                compose(quick);
                finish(false);
                status("");
                warn("");
              }}
            >
              Ajouter un autre article
            </button>
          </div>
        ) : !d ? (
          <p>Ouverture du brouillon…</p>
        ) : composing ? (
          <Paste
            apply={(fields) => {
              patch(fields);
              compose(false);
              window.scrollTo(0, 0);
            }}
          />
        ) : (
          <>
            <h1>{quick ? "Vérifier l’annonce" : "Ajouter un article"}</h1>
            {quick && (
              <>
                <p>
                  Vérifiez le prix, les quantités, les dimensions et les défauts
                  avant de soumettre.
                </p>
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={() => {
                    if (
                      confirm(
                        "Remplacer les informations par un autre texte ? Les photos seront conservées.",
                      )
                    )
                      compose(true);
                  }}
                >
                  Coller un autre texte
                </button>
              </>
            )}
            <p role="status">
              {busy ||
                saved ||
                "Votre brouillon sera enregistré sur cet appareil."}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const issue = validate(d, d.photos.length);
                warn(issue);
                if (!d.photos.length)
                  e.currentTarget
                    .querySelector<HTMLButtonElement>(".pick button")
                    ?.focus();
                if (!issue) modal.current?.showModal();
              }}
            >
              <fieldset disabled={!!busy}>
                <div className="sheet">
                  {error.startsWith("Ajoutez") && <p role="alert">{error}</p>}
                  <h2>Photos · {d.photos.length}/5</h2>
                  <p>
                    La première photo sert de couverture. Montrez aussi les
                    petits défauts.
                  </p>
                  <input
                    type="file"
                    hidden
                    accept="image/*"
                    capture="environment"
                    ref={camera}
                    onChange={(e) => {
                      add(Array.from(e.target.files || []));
                      e.target.value = "";
                    }}
                  />
                  <input
                    type="file"
                    hidden
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    ref={gallery}
                    onChange={(e) => {
                      add(Array.from(e.target.files || []));
                      e.target.value = "";
                    }}
                  />
                  <div className="snapshots">
                    {d.photos.map((file, i) => (
                      <div key={i}>
                        <button
                          type="button"
                          aria-label={"Choisir la couverture " + (i + 1)}
                          onClick={() =>
                            patch({
                              photos: [
                                file,
                                ...d.photos.filter((p) => p !== file),
                              ],
                            })
                          }
                        >
                          <Photo file={file} />
                        </button>
                        <button
                          type="button"
                          aria-label={"Retirer la photo " + (i + 1)}
                          onClick={() =>
                            patch({
                              photos: d.photos.filter((p) => p !== file),
                            })
                          }
                        >
                          <X size={17} />
                        </button>
                      </div>
                    ))}
                  </div>
                  {d.photos.length < 5 && (
                    <div className="pick">
                      <button
                        type="button"
                        onClick={() => camera.current?.click()}
                      >
                        <Camera size={19} />
                        Appareil photo
                      </button>
                      <button
                        type="button"
                        onClick={() => gallery.current?.click()}
                      >
                        <Images size={19} />
                        Galerie
                      </button>
                    </div>
                  )}
                  {d.photos.length > 1 && (
                    <p>Touchez une photo pour la mettre en premier.</p>
                  )}
                </div>
                <Sales s={d.sale} set={(sale) => patch({ sale })} />
                <div className="sheet inputgrid">
                  <label className="wide">
                    Titre
                    <input
                      required
                      maxLength={90}
                      placeholder="Ex. Buffet en teck"
                      pattern=".*\S.*\S.*"
                      title="Saisissez au moins deux caractères."
                      value={d.title}
                      onChange={(e) => patch({ title: e.target.value })}
                    />
                  </label>
                  <label>
                    Catégorie
                    <select
                      required
                      value={d.category}
                      onChange={(e) => patch({ category: e.target.value })}
                    >
                      <option value="">Choisir</option>
                      {Object.entries(categories).map(([group, sub]) => (
                        <optgroup key={group} label={group}>
                          {sub.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                  <label>
                    {
                      {
                        set: "Prix de l’ensemble",
                        multi: "Prix unitaire",
                        lot: "Prix du lot",
                        single: "Prix",
                      }[d.sale.mode]
                    }{" "}
                    (FCFA)
                    <input
                      required
                      inputMode="numeric"
                      placeholder="45 000"
                      pattern="[1-9][0-9]{0,8}"
                      title="Indiquez un prix positif en FCFA, sans virgule."
                      value={d.price}
                      onChange={(e) =>
                        patch({
                          price: e.target.value.replace(/\s/g, "").slice(0, 9),
                        })
                      }
                    />
                  </label>
                  <label>
                    État
                    <select
                      required
                      value={d.state}
                      onChange={(e) =>
                        patch({
                          state: e.target.value,
                          clean:
                            e.target.value === "À rénover" ? false : d.clean,
                        })
                      }
                    >
                      <option value="">Choisir</option>
                      {states.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Dimensions (cm)
                    <input
                      required
                      placeholder="80 × 45 × 90"
                      maxLength={60}
                      pattern=".*[1-9].*"
                      title="Indiquez les dimensions en centimètres."
                      value={d.size}
                      onChange={(e) => patch({ size: e.target.value })}
                    />
                  </label>
                  <label className="wide">
                    Description (facultatif)
                    <textarea
                      rows={2}
                      maxLength={800}
                      placeholder="Matière, couleur, rangements…"
                      value={d.description}
                      onChange={(e) => patch({ description: e.target.value })}
                    />
                  </label>
                  {!d.clean && (
                    <label className="wide">
                      Défauts constatés
                      <textarea
                        rows={2}
                        required
                        maxLength={500}
                        placeholder="Ex. Rayure sur le côté gauche"
                        onInput={(e) =>
                          e.currentTarget.setCustomValidity(
                            e.currentTarget.value.trim()
                              ? ""
                              : "Décrivez le défaut.",
                          )
                        }
                        value={d.marks}
                        onChange={(e) => patch({ marks: e.target.value })}
                      />
                    </label>
                  )}
                  {d.state !== "À rénover" && (
                    <label className="wide check">
                      <input
                        type="checkbox"
                        checked={d.clean}
                        disabled={!!d.marks.trim()}
                        onChange={(e) => patch({ clean: e.target.checked })}
                      />
                      Aucun défaut visible
                    </label>
                  )}
                </div>
                <p role="alert">{!error.startsWith("Ajoutez") && error}</p>
                {error.startsWith("Session") && (
                  <a href="/connexion" target="_blank" rel="noreferrer">
                    Se reconnecter dans un autre onglet
                  </a>
                )}
                <button className="cta" type="submit">
                  <Eye size={19} />
                  Vérifier la fiche
                </button>
                <button
                  type="button"
                  className="save"
                  onClick={() =>
                    set(key, d)
                      .then(() =>
                        status("Brouillon enregistré sur cet appareil."),
                      )
                      .catch(() => warn("Enregistrement impossible."))
                  }
                >
                  Enregistrer le brouillon
                </button>
              </fieldset>
            </form>
            <dialog ref={modal} aria-label="Aperçu de la fiche">
              <div className="row">
                <h2>Aperçu</h2>
                <button
                  disabled={!!busy}
                  aria-label="Fermer"
                  onClick={() => modal.current?.close()}
                >
                  <X />
                </button>
              </div>
              <div className="prephotos">
                {d.photos.map((file, i) => (
                  <Photo key={i} file={file} />
                ))}
              </div>
              <h2>{d.title}</h2>
              <p>
                {modes[d.sale.mode]} · Stock initial {d.sale.count}
              </p>
              {d.sale.parts.map((p) => (
                <p key={p.name}>
                  {p.qty} × {p.name} · {p.price.toLocaleString("fr-FR")} FCFA
                  l’unité
                </p>
              ))}
              {d.sale.pack > 0 && (
                <p>
                  {d.sale.pack} pour {d.sale.packPrice.toLocaleString("fr-FR")}{" "}
                  FCFA
                </p>
              )}
              <b>{Number(d.price).toLocaleString("fr-FR")} FCFA</b>
              <p>
                {name} · {d.category}
              </p>
              <p>
                {d.state} · {d.size} cm
              </p>
              <p>{d.description}</p>
              <p>{d.clean ? "Aucun défaut visible" : d.marks}</p>
              <button className="cta" disabled={!!busy} onClick={send}>
                {busy || "Soumettre pour validation"}
              </button>
              <button disabled={!!busy} onClick={() => modal.current?.close()}>
                Modifier
              </button>
            </dialog>
          </>
        )}
      </main>
    </div>
  );
}
