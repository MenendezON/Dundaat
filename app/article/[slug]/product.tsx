"use client";
import { accepted } from "../../preferences";
import NewBadge from "../../new-badge";
import Chat from "../../chat";
import { useData } from "../../use-inventory";
import { useState, useRef, useEffect } from "react";
import { useInventory } from "../../use-inventory";
import { modes, total } from "../../stock";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Heart,
  Share2,
  Maximize2,
  X,
  MapPin,
  Store,
  Phone,
  MessageCircle,
  Truck,
  ChevronLeft,
  ChevronRight,
  Copy,
} from "lucide-react";
import { type Item, shops, formatPrice, articlePath } from "../../demo";
import { url } from "../../catalogue/search";
import "./product.css";

type Props = {
  item: Item;
  shop: (typeof shops)[number];
  photos: string[];
  phone: string | null;
  whatsapp: string | null;
};
function number(raw: string | null) {
  const value = raw?.replace(/\s/g, "") || "";
  return /^\+2217\d{8}$/.test(value) ? value : "";
}
export default function Product({
  item: original,
  shop,
  photos,
  phone,
  whatsapp,
}: Props) {
  const { sales: demoSales, version } = useData();
  const router = useRouter();
  const live = useInventory();
  const i = live.find((it) => it.id === original.id)!;
  const sale = demoSales[i.id];
  function track(action: string) {
    if (!i.example && version && accepted())
      void fetch("/api/evenement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: i.id, action }),
        keepalive: true,
      }).catch(() => {});
  }
  useEffect(() => {
    let counted = false;
    const view = () => {
      if (!counted && accepted()) {
        track("vue");
        counted = true;
      }
    };
    view();
    window.addEventListener("du-consent", view);
    return () => window.removeEventListener("du-consent", view);
  }, [i.id]);
  const [choice, pick] = useState(-1),
    [quantity, count] = useState(sale?.min || 1);
  const option =
    choice >= 0
      ? i.options[choice]
      : i.options.find((o) => o.free > 0) || i.options[0];
  const amount = option ? Math.max(1, Math.min(option.free, quantity)) : 1;
  const unit = option?.price ?? i.price;
  const cost = sale ? total(sale, unit, amount) : unit;
  const detail = option ? " · " + amount + " × " + option.name : "";

  const [index, change] = useState(0);
  const [liked, like] = useState(false);
  const [zone, setZone] = useState("");
  const [landmark, setLandmark] = useState("");
  const [link, setLink] = useState("");
  const [copied, copy] = useState("");
  const [view, setView] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  function saved(): number[] {
    try {
      const arr = JSON.parse(
        localStorage.getItem(version ? "dundaat-public" : "dundaat-demo") ||
          "[]",
      );
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }
  useEffect(() => {
    like(saved().includes(i.id));
    setLink(new URL(articlePath(i), location.origin).href);
  }, [i]);
  function toggle() {
    const ids = saved().filter((id) => id !== i.id);
    if (!liked) ids.push(i.id);
    try {
      localStorage.setItem(
        version ? "dundaat-public" : "dundaat-demo",
        JSON.stringify(ids),
      );
    } catch {}
    like(!liked);
  }
  function open(title: string) {
    setView(title);
    copy("");
    dialog.current?.showModal();
  }
  const sold = i.status === "Vendu",
    available = i.status === "Disponible" && (!sale || option.free >= sale.min);
  const info = i.title + detail + " · " + formatPrice(cost) + " · Dundaat";
  const message =
    "Bonjour, " +
    (available
      ? "est-il possible de commander cet article"
      : "pouvez-vous me prévenir si cet article redevient disponible") +
    " ?\n" +
    i.title +
    detail +
    " – " +
    formatPrice(cost) +
    "\n" +
    link;
  const text =
    view === "Livraison" || view === "Demande de livraison"
      ? message +
        "\nLivraison à " +
        zone.trim() +
        "\nPoint de repère : " +
        landmark.trim() +
        ". Pouvez-vous me confirmer le tarif ?"
      : message;
  const wa = number(whatsapp);
  function order() {
    if (wa) {
      track("clic_whatsapp");
      window.open(
        "https://wa.me/" + wa.slice(1) + "?text=" + encodeURIComponent(text),
        "_blank",
        "noopener,noreferrer",
      );
    } else open("Message WhatsApp");
  }
  function gallery() {
    return (
      <>
        {photos.length > 1 && (
          <div className="pager">
            <button
              aria-label="Photo précédente"
              onClick={() =>
                change((index + photos.length - 1) % photos.length)
              }
            >
              <ChevronLeft />
            </button>
            {index + 1} / {photos.length}
            <button
              aria-label="Photo suivante"
              onClick={() => change((index + 1) % photos.length)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
      </>
    );
  }
  return (
    <div className="product">
      {!version && (
        <div className="notice">
          Démonstration · Articles, visuels et boutiques fictifs
        </div>
      )}
      <header>
        <button
          aria-label="Retour"
          onClick={() => {
            if (
              sessionStorage.getItem("dundaat-origin") === location.pathname &&
              history.length > 1
            ) {
              sessionStorage.removeItem("dundaat-origin");
              router.back();
            } else router.push("/catalogue");
          }}
        >
          <ArrowLeft />
        </button>
        <Link href="/">
          <img
            src="/Dundaat.svg"
            width="190"
            alt="Dundaat · Meubles et déco de seconde main à Dakar"
          />
        </Link>
        <button
          aria-label={liked ? "Retirer des favoris" : "Ajouter aux favoris"}
          aria-pressed={liked}
          onClick={toggle}
        >
          <Heart fill={liked ? "currentColor" : "none"} />
        </button>
        <button aria-label="Partager" onClick={() => open("Partager")}>
          <Share2 />
        </button>
      </header>
      <main>
        <div className="crumb">
          <Link href="/catalogue">Catalogue</Link> /{" "}
          <Link href={url({ categorie: i.category })}>{i.category}</Link> /{" "}
          {i.type}
        </div>
        <div className="piece">
          <div>
            <button
              className="photo"
              aria-label="Agrandir la photo"
              onClick={() => open("Photo")}
            >
              <img src={photos[index]} alt={i.title} fetchPriority="high" />
              <Maximize2 />
            </button>
            {gallery()}
          </div>
          <div className="details">
            <div className="flex flex-wrap gap-3 items-center text-sm">
              {i.promo && !i.promo.sponsor && (
                <em className="spotlabel">
                  ★ En vedette
                </em>
              )}
              <NewBadge sponsor={i.promo?.sponsor} date={i.publishedAt} />
              <span className={available ? "stock" : "stock unavailable"}>
                {i.example ? "Exemple · Hors vente" : i.status}
              </span>
              {sale ? modes[sale.mode] : "Pièce unique"}
            </div>
            <h1>{i.title}</h1>
            {i.example && <p className="notice">Article fictif. Prix indicatif, aucune commande ni livraison possible.</p>}
            {sale && option && (
              <div className="options">
                {i.options.map((o, j) => (
                  <button
                    key={j}
                    disabled={o.free < sale.min}
                    aria-pressed={option === o}
                    onClick={() => {
                      pick(j);
                      count(sale.min);
                    }}
                  >
                    <span>
                      {o.name}
                      <small>
                        {o.free
                          ? o.free +
                            (o.free > 1 ? " disponibles" : " disponible")
                          : "Indisponible"}
                      </small>
                    </span>
                    {formatPrice(o.price)}
                  </button>
                ))}
                {sale.parts.length > 0 && (
                  <p>
                    Ensemble ·{" "}
                    {sale.parts.map((p) => p.qty + " × " + p.name).join(" + ")}
                  </p>
                )}
                {sale.pack > 0 && (
                  <p>
                    {sale.pack} pour {formatPrice(sale.packPrice)} · tarif
                    automatique
                  </p>
                )}
                {sale.min > 1 && <p>Minimum de commande · {sale.min}</p>}
                {option.free > 1 && (
                  <div className="quantity">
                    Quantité
                    <button
                      aria-label="Diminuer"
                      disabled={amount <= sale.min}
                      onClick={() => count(amount - 1)}
                    >
                      −
                    </button>
                    {amount}
                    <button
                      aria-label="Augmenter"
                      disabled={amount >= option.free}
                      onClick={() => count(amount + 1)}
                    >
                      +
                    </button>
                  </div>
                )}
              </div>
            )}
            <div className="amount">
              {sale && available ? "Total · " : ""}
              {formatPrice(cost)}
            </div>
            <div className="specs">
              <div>
                État<strong>{i.state}</strong>
              </div>
              <div>
                Dimensions<strong>{i.size} cm</strong>
              </div>
            </div>
            <p>{i.note}</p>
            <Link className="seller" href={"/boutiques/" + shop.slug}>
              <Store />
              <div>
                <strong>{shop.name}</strong>
                <span>
                  <MapPin size={15} />
                  {shop.area} · {shop.landmark}
                </span>
                {shop.hours}
              </div>
              <ChevronRight />
            </Link>
            {!i.example && !sold && (available || i.status === "Réservé") && (
              <div className="buy">
                <button onClick={order}>
                  <MessageCircle size={21} />
                  {available
                    ? "Commander sur WhatsApp"
                    : "Vérifier la disponibilité"}
                </button>
              </div>
            )}
            {!i.example && available && (
              <>
                <div className="contact">
                  <button
                    onClick={() =>
                      number(phone)
                        ? location.assign("tel:" + number(phone))
                        : open("Appeler la boutique")
                    }
                  >
                    <Phone size={17} />
                    Appeler la boutique
                  </button>
                  <button onClick={() => open("Livraison")}>
                    <Truck size={18} />
                    Demander la livraison
                  </button>
                </div>
                <p className="text-sm">
                  Paiement à la livraison ou au retrait en boutique. La boutique
                  confirme les frais de livraison avant votre accord.{" "}
                  <Link className="underline" href="/conditions-de-vente">
                    Conditions de vente
                  </Link>
                </p>
              </>
            )}
            {sold && (
              <>
                <h2>Autres pièces disponibles</h2>
                {live
                  .filter(
                    (a) =>
                      a.category === i.category && a.status === "Disponible",
                  )
                  .slice(0, 3)
                  .map((a) => (
                    <Link
                      className="alternative"
                      key={a.id}
                      href={articlePath(a)}
                    >
                      <NewBadge sponsor={a.promo?.sponsor} date={a.publishedAt} /> {a.title} ·{" "}
                      {formatPrice(a.price)} →
                    </Link>
                  ))}
              </>
            )}
          </div>
        </div>
      </main>
      {!i.example && <Chat
        product={{
          title: i.title + detail,
          price: formatPrice(cost),
          photo: photos[0],
          link,
        }}
      />}
      <dialog
        ref={dialog}
        aria-label={view}
        className={view === "Photo" ? "zoom" : ""}
      >
        <div className="row">
          <h2>{view === "Photo" ? i.title : view}</h2>
          <button aria-label="Fermer" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        {view === "Photo" && (
          <>
            <img src={photos[index]} alt={i.title} />
            {gallery()}
          </>
        )}
        {view === "Partager" && (
          <>
            <p>{info}</p>
            <a
              target="_blank"
              rel="noreferrer"
              href={
                "https://wa.me/?text=" + encodeURIComponent(info + " " + link)
              }
            >
              Partager sur WhatsApp
            </a>
            <a
              target="_blank"
              rel="noreferrer"
              href={
                "https://www.facebook.com/sharer/sharer.php?u=" +
                encodeURIComponent(link)
              }
            >
              Partager sur Facebook
            </a>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  copy("Lien copié");
                } catch {
                  copy(link);
                }
              }}
            >
              <Copy size={17} />
              Copier le lien
            </button>
            <p role="status">{copied}</p>
          </>
        )}
        {view === "Livraison" && (
          <>
            <p>La boutique vous confirmera le tarif sur WhatsApp.</p>
            <label>
              Zone ou quartier
              <input
                maxLength={80}
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                placeholder="Ex. Mermoz"
              />
            </label>
            <label>
              Point de repère
              <input
                maxLength={120}
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="Ex. devant le lycée"
              />
            </label>
            {zone.trim() && landmark.trim() && (
              <p className="preview">{text}</p>
            )}
            <button
              className="cta"
              disabled={!zone.trim() || !landmark.trim()}
              onClick={() => (wa ? order() : open("Demande de livraison"))}
            >
              {wa ? "Ouvrir WhatsApp" : "Simuler la demande"}
            </button>
          </>
        )}
        {[
          "Message WhatsApp",
          "Demande de livraison",
          "Appeler la boutique",
        ].includes(view) && (
          <>
            <p>
              {version
                ? "Numéro indisponible."
                : "Cette boutique est fictive. Aucun appel ni message ne sera envoyé."}
            </p>
            {view !== "Appeler la boutique" && (
              <p className="preview">{text}</p>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
