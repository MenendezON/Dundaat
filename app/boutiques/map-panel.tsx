"use client";
import { useData } from "../use-inventory";
import { useEffect, useRef, useState } from "react";
import { Map as MapIcon, Phone, MessageCircle, Navigation } from "lucide-react";

import "leaflet/dist/leaflet.css";

export function Contact({ id }: { id: number }) {
  const { shops, version } = useData();
  const s = shops[id];
  const [notice, show] = useState("");
  function contact(raw: string | null, chat: boolean) {
    const phone = raw?.replace(/\s/g, "") || "";
    if (!/^\+2217\d{8}$/.test(phone)) {
      show(
        version
          ? "Numéro indisponible."
          : "Boutique fictive. Aucun appel ni message ne sera envoyé.",
      );
      return;
    }
    location.assign(chat ? "https://wa.me/" + phone.slice(1) : "tel:" + phone);
  }
  return (
    <div>
      <div className="direct">
        <button onClick={() => contact(s.whatsapp, true)}>
          <MessageCircle size={18} />
          WhatsApp
        </button>
        <button onClick={() => contact(s.phone, false)}>
          <Phone size={18} />
          {s.phone || "Appeler"}
        </button>
      </div>
      {s.pin.length === 2 && (
        <details>
          <summary>
            <Navigation size={17} />
            Itinéraire
          </summary>
          {!version && (
            <p>Ce point est fictif. Ne vous déplacez pas à cette adresse.</p>
          )}
          <a
            target="_blank"
            rel="noreferrer"
            href={
              "https://www.google.com/maps/dir/?api=1&destination=" +
              encodeURIComponent(s.pin.join(","))
            }
          >
            {version ? "Ouvrir dans" : "Simuler dans"} Google Maps ↗
          </a>
        </details>
      )}
      <div role="status">{notice}</div>
    </div>
  );
}
export default function MapPanel({ id }: { id?: number }) {
  const { shops, version } = useData();
  const [visible, set] = useState(false);
  const [failed, fail] = useState(false);
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!visible) return;
    let canceled = false;
    let map: import("leaflet").Map | undefined;
    import("leaflet")
      .then((L) => {
        if (canceled || !el.current) return;
        const m = L.map(el.current, { scrollWheelZoom: false });
        map = m;
        const points = shops.filter(
          (s, n) => s.pin.length === 2 && (id === undefined || n === id),
        );
        const coords = points.map(
          (s) => [s.pin[0], s.pin[1]] as [number, number],
        );
        m.fitBounds(coords, {
          padding: [38, 40],
          maxZoom: id === undefined ? 13 : 15,
        });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution:
            '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        })
          .on("tileerror", () => {
            if (!canceled) fail(true);
          })
          .addTo(m);
        points.forEach((s, n) => {
          const a = document.createElement("a");
          a.href = "/boutiques/" + s.slug;
          a.textContent = s.name + " · " + s.area + " →";
          const icon = L.divIcon({
            className: "shop-pin",
            html: String(shops.indexOf(s) + 1),
            iconSize: [36, 36],
          });
          L.marker(coords[n], { icon, title: s.name }).addTo(m).bindPopup(a);
        });
      })
      .catch(() => {
        if (!canceled) fail(true);
      });
    return () => {
      canceled = true;
      map?.remove();
    };
  }, [visible, id, shops]);
  if (
    !shops.some((s, n) => s.pin.length === 2 && (id === undefined || id === n))
  )
    return null;
  return (
    <div className="mapbox">
      <button
        aria-expanded={visible}
        onClick={() => {
          fail(false);
          set(!visible);
        }}
      >
        <MapIcon size={19} />
        {visible ? "Masquer la carte" : "Voir sur la carte"}
      </button>
      {visible && (
        <>
          <p>
            {!version ? "Positions de démonstration · " : ""}Touchez un repère
            pour voir la boutique.
          </p>
          <div
            ref={el}
            className="mapview"
            aria-label="Carte des boutiques à Dakar"
          />
          {failed && (
            <p role="status">
              Chargement de la carte incomplet. Les adresses restent
              disponibles.
            </p>
          )}
          <div className="legend">
            {shops.map((s, n) =>
              s.pin.length === 2 && (id === undefined || n === id) ? (
                <a key={s.slug} href={"/boutiques/" + s.slug}>
                  {n + 1} · {s.name}
                </a>
              ) : null,
            )}
          </div>
        </>
      )}
    </div>
  );
}
