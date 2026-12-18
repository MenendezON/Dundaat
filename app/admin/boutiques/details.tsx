"use client";
import { useState, useEffect, useRef } from "react";
import { MapPin, LocateFixed, Clock } from "lucide-react";
import type { Map as CityMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "leaflet/dist/leaflet.css";

const days = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const slots = Array.from(
  { length: 96 },
  (_, i) =>
    String(Math.floor(i / 4)).padStart(2, "0") +
    ":" +
    String((i % 4) * 15).padStart(2, "0"),
);
type Period = { days: number[]; start: string; end: string };
const standard = { days: [0, 1, 2, 3, 4, 5], start: "09:00", end: "18:00" };
function parseHours(value: string): Period[] | null {
  if (!value) return [standard];
  const legacy = value.match(
    /^([A-Za-z]{3})[–-]([A-Za-z]{3}) · (\d{1,2}) h [–-] (\d{1,2}) h$/,
  );
  if (legacy) {
    const start = legacy[3].padStart(2, "0") + ":00",
      end = legacy[4].padStart(2, "0") + ":00";
    const index = (s: string) =>
      days.findIndex((d) => d.toLowerCase() === s.toLowerCase());
    const a = index(legacy[1]),
      b = index(legacy[2]);
    if (
      a >= 0 &&
      b >= a &&
      slots.includes(start) &&
      slots.includes(end) &&
      start < end
    )
      return [{ days: days.map((_, i) => i).slice(a, b + 1), start, end }];
  }
  const periods: Period[] = [];
  for (const part of value.split(" / ")) {
    const m = part.match(/^(.+) · (\d\d:\d\d)–(\d\d:\d\d)$/);
    if (!m || !slots.includes(m[2]) || !slots.includes(m[3])) return null;
    const ids = m[1].split(", ").map((day) => days.indexOf(day));
    if (ids.includes(-1)) return null;
    periods.push({ days: ids, start: m[2], end: m[3] });
  }
  return periods;
}
export function Hours({ initial }: { initial: string }) {
  const parsed = parseHours(initial);
  const [custom, toggle] = useState(!parsed);
  const [free, write] = useState(parsed ? "" : initial);
  const [rows, set] = useState<Period[]>(parsed || [standard]);
  const value = rows
    .map(
      (p) =>
        p.days.map((d) => days[d]).join(", ") + " · " + p.start + "–" + p.end,
    )
    .join(" / ");
  const error = rows.some((r) => !r.days.length)
    ? "Sélectionnez au moins un jour pour chaque plage."
    : rows.some((r) => r.start >= r.end)
      ? "La fermeture doit suivre l’ouverture. Pour un horaire de nuit, utilisez le texte libre."
      : value.length > 150
        ? "Horaires trop longs. Utilisez le texte libre (150 caractères maximum)."
        : "";
  const anchor = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    anchor.current?.setCustomValidity(custom ? "" : error);
  }, [custom, error]);
  function edit(i: number, change: Partial<Period>) {
    set(rows.map((r, j) => (i === j ? { ...r, ...change } : r)));
  }
  return (
    <div className="du-part">
      <h3>
        <Clock size={19} /> Horaires d’ouverture
      </h3>
      <div className="du-tabs">
        <button
          type="button"
          aria-pressed={!custom}
          onClick={() => toggle(false)}
        >
          Choisir les horaires
        </button>
        <button
          type="button"
          aria-pressed={custom}
          onClick={() => {
            if (!custom && !free) write(value);
            toggle(true);
          }}
        >
          Texte libre
        </button>
      </div>
      {custom ? (
        <label>
          Horaires personnalisés
          <input
            name="horaires"
            required
            pattern=".*\S.*"
            maxLength={150}
            value={free}
            onChange={(e) => write(e.target.value)}
          />
        </label>
      ) : (
        <>
          <p>Touchez les jours d’ouverture. Les autres jours sont fermés.</p>
          {rows.map((row, i) => (
            <div className="du-period" key={i}>
              <div className="du-days">
                {days.map((day, d) => (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={row.days.includes(d)}
                    disabled={rows.some(
                      (other, j) => i !== j && other.days.includes(d),
                    )}
                    onClick={() =>
                      edit(i, {
                        days: row.days.includes(d)
                          ? row.days.filter((n) => n !== d)
                          : [...row.days, d].sort(),
                      })
                    }
                  >
                    {day}
                  </button>
                ))}
              </div>
              <div className="du-times">
                {(["start", "end"] as const).map((k) => (
                  <label key={k}>
                    {k === "start" ? "Ouverture" : "Fermeture"}
                    <select
                      ref={i === 0 && k === "start" ? anchor : undefined}
                      value={row[k]}
                      onChange={(e) => edit(i, { [k]: e.target.value })}
                    >
                      {slots.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              {rows.length > 1 && (
                <button
                  type="button"
                  onClick={() => set(rows.filter((_, j) => i !== j))}
                >
                  Supprimer cette plage
                </button>
              )}
            </div>
          ))}
          {rows.some((r) => !r.days.length) ||
          rows.reduce((a, r) => a + r.days.length, 0) >= 7 ? null : (
            <button
              type="button"
              onClick={() => set([...rows, { ...standard, days: [] }])}
            >
              + Autres jours et horaires
            </button>
          )}
          <input type="hidden" name="horaires" value={value} />
          {error ? (
            <p role="alert">{error}</p>
          ) : (
            <p className="du-summary">{value}</p>
          )}
        </>
      )}
    </div>
  );
}

type Coords = [string, string];
function valid([a, b]: Coords) {
  return (
    a.trim() !== "" &&
    b.trim() !== "" &&
    Math.abs(Number(a)) <= 90 &&
    Math.abs(Number(b)) <= 180
  );
}
export function Location({
  lat,
  lon,
  landmark,
}: {
  lat?: number | string | null;
  lon?: number | string | null;
  landmark: string;
}) {
  const [coords, set] = useState<Coords>([
    String(lat ?? ""),
    String(lon ?? ""),
  ]);
  const [name, write] = useState(landmark);
  const [mode, choose] = useState(false);
  const [shown, show] = useState(false);
  const [status, report] = useState("");
  const [hint, tell] = useState("");
  const [locating, wait] = useState(false);
  const div = useRef<HTMLDivElement>(null);
  const [flat, light] = useState(false);
  const simple = useRef<import("leaflet").Map | null>(null);
  const dot = useRef<import("leaflet").CircleMarker | null>(null);
  const [near, mark] = useState<[number, number] | null>(null);
  const map = useRef<CityMap | null>(null);
  const pin = useRef<Marker | null>(null);
  const target = useRef(false);
  const current = useRef(coords);
  const locateId = useRef(0);
  const first = useRef<HTMLInputElement>(null);
  function select(next: Coords) {
    locateId.current++;
    wait(false);
    current.current = next;
    set(next);
    if (simple.current && dot.current) {
      if (valid(next))
        dot.current.setLatLng([+next[0], +next[1]]).addTo(simple.current);
      else dot.current.remove();
    }
    if (valid(next)) {
      pin.current?.setLngLat([+next[1], +next[0]]);
      if (map.current) pin.current?.addTo(map.current);
    } else pin.current?.remove();
  }
  function place(a: number, b: number) {
    select([a.toFixed(6), b.toFixed(6)]);
    tell("Position sélectionnée. Vérifiez la pastille verte.");
  }
  function switchMode(next: boolean) {
    target.current = next;
    pin.current?.setDraggable(!next);
    choose(next);
    tell("");
    locateId.current++;
    wait(false);
  }
  function gps() {
    switchMode(false);
    if (!navigator.geolocation) {
      tell(
        "Localisation indisponible. Touchez la carte ou indiquez les coordonnées.",
      );
      return;
    }
    wait(true);
    const id = ++locateId.current;
    navigator.geolocation.getCurrentPosition(
      ({ coords: p }) => {
        if (id !== locateId.current) return;
        place(p.latitude, p.longitude);
        simple.current?.setView([p.latitude, p.longitude], 17);
        map.current?.jumpTo({ center: [p.longitude, p.latitude], zoom: 17 });
        tell(
          "Précision estimée à " +
            Math.round(p.accuracy) +
            " m. Ajustez le point si besoin.",
        );
      },
      () => {
        if (id === locateId.current) {
          wait(false);
          tell(
            "Position non obtenue. Autorisez la localisation ou choisissez le point sur la carte.",
          );
        }
      },
      { timeout: 12000, enableHighAccuracy: true },
    );
  }
  useEffect(() => {
    first.current?.setCustomValidity(
      valid(coords)
        ? ""
        : "Placez la boutique sur la carte, utilisez votre position ou saisissez les deux coordonnées.",
    );
  }, [coords]);
  useEffect(() => {
    if (!shown) return;
    let closed = false;
    const unavailable = () => {
      if (!closed)
        report(
          "Carte indisponible ou incomplète. Vous pouvez utiliser votre position ou saisir les coordonnées ci-dessous.",
        );
    };
    report("Chargement de la carte…");
    if (flat) {
      let failed = false;
      const timer = setTimeout(unavailable, 15000);
      import("leaflet")
        .then((L) => {
          if (closed || !div.current) return;
          const p = current.current;
          const m = L.map(div.current, { scrollWheelZoom: false }).setView(
            valid(p) ? [+p[0], +p[1]] : [14.71, -17.46],
            valid(p) ? 16 : 12,
          );
          simple.current = m;
          L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution:
              '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          })
            .on("tileerror", () => {
              failed = true;
              unavailable();
            })
            .on("load", () => {
              clearTimeout(timer);
              if (!closed && !failed) report("");
            })
            .addTo(m);
          const shop = L.circleMarker([0, 0], {
            radius: 10,
            color: "white",
            weight: 3,
            fillColor: "#1f4d3a",
            fillOpacity: 1,
            interactive: false,
          });
          dot.current = shop;
          if (valid(p)) shop.setLatLng([+p[0], +p[1]]).addTo(m);
          const ref = L.circleMarker([0, 0], {
            radius: 8,
            color: "white",
            weight: 3,
            fillColor: "#ad4e1f",
            fillOpacity: 1,
            interactive: false,
          });
          if (near) ref.setLatLng(near).addTo(m);
          m.on("click", (e) => {
            if (!target.current) {
              place(e.latlng.lat, e.latlng.lng);
              return;
            }
            ref.setLatLng(e.latlng).addTo(m);
            mark([e.latlng.lat, e.latlng.lng]);
            tell(
              "Repère orange sélectionné. Indiquez son nom ci-dessous pour les clients.",
            );
          });
        })
        .catch(unavailable);
      return () => {
        closed = true;
        clearTimeout(timer);
        simple.current?.remove();
        simple.current = null;
        dot.current = null;
      };
    }
    const fallback = () => {
      if (!closed) light(true);
    };
    const timer = setTimeout(fallback, 15000);
    import("maplibre-gl")
      .then((L) => {
        if (closed || !div.current) return;
        const p = current.current;
        const m = new L.Map({
          container: div.current,
          style: "https://tiles.openfreemap.org/styles/liberty",
          center: valid(p) ? [+p[1], +p[0]] : [-17.46, 14.71],
          zoom: valid(p) ? 16 : 12,
          maxZoom: 19,
          renderWorldCopies: false,
        });
        map.current = m;
        m.addControl(new L.NavigationControl({ showCompass: false }));
        m.scrollZoom.disable();
        const marker = new L.Marker({
          color: "#1f4d3a",
          draggable: !target.current,
        });
        pin.current = marker;
        if (valid(p)) marker.setLngLat([+p[1], +p[0]]).addTo(m);
        marker.on("dragend", () => {
          const point = marker.getLngLat();
          place(point.lat, point.lng);
        });
        m.on("load", () => {
          clearTimeout(timer);
          if (!closed) report("");
        });
        m.on("error", (e) => {
          if (!m.getStyle()?.layers?.length) fallback();
          else unavailable();
        });
        m.on("click", (e) => {
          if (!target.current) {
            place(e.lngLat.lat, e.lngLat.lng);
            return;
          }
          if (!m.getStyle()?.layers?.length) {
            tell("Attendez le chargement des noms ou saisissez le repère.");
            return;
          }
          const { x, y } = e.point;
          const features = m.queryRenderedFeatures([
            [x - 10, y - 10],
            [x + 10, y + 10],
          ]);
          const f = features.find(
            (f) =>
              f.layer.type === "symbol" &&
              (f.properties["name:fr"] || f.properties.name),
          );
          if (!f) {
            tell(
              "Aucun nom ici. Zoomez et touchez le nom d’un lieu ou écrivez votre repère.",
            );
            return;
          }
          write(
            String(f.properties["name:fr"] || f.properties.name).slice(0, 150),
          );
          tell(
            "Repère ajouté. Précisez par exemple « en face de » dans le champ ci-dessous.",
          );
        });
      })
      .catch(fallback);
    return () => {
      closed = true;
      clearTimeout(timer);
      pin.current?.remove();
      pin.current = null;
      map.current?.remove();
      map.current = null;
    };
  }, [shown, flat]);
  const distance =
    near && valid(coords)
      ? Math.round(
          Math.hypot(
            (near[0] - Number(coords[0])) * 111320,
            (near[1] - Number(coords[1])) *
              111320 *
              Math.cos((near[0] * Math.PI) / 180),
          ) / 5,
        ) * 5
      : null;
  return (
    <div className="du-part">
      <h3>
        <MapPin size={20} /> Localiser la boutique
      </h3>
      <p>
        Sur place, utilisez le GPS de votre téléphone. Sinon, ouvrez la carte et
        zoomez sur le quartier.
      </p>
      <div className="du-tabs">
        <button
          type="button"
          aria-expanded={shown}
          onClick={() => {
            show(!shown);
            switchMode(false);
          }}
        >
          {shown ? "Masquer la carte" : "Ouvrir la carte"}
        </button>
        <button type="button" disabled={locating} onClick={gps}>
          <LocateFixed size={17} />
          {locating ? "Localisation…" : "Ma position"}
        </button>
      </div>
      {shown && (
        <>
          <div className="du-tabs">
            <button
              type="button"
              aria-pressed={!mode}
              onClick={() => switchMode(false)}
            >
              1. Boutique
            </button>
            <button
              type="button"
              aria-pressed={mode}
              onClick={() => switchMode(true)}
            >
              2. Repère
            </button>
          </div>
          <p>
            {mode
              ? flat
                ? "Touchez le repère sur la carte puis indiquez son nom. Le point vert reste la boutique."
                : "Touchez le nom d’un lieu proche, par exemple une école. La position de la boutique reste inchangée."
              : flat
                ? "Carte 2D · Touchez l’entrée de la boutique pour placer le point vert."
                : "Touchez l’entrée de la boutique sur la carte. Déplacez la pastille pour ajuster."}
          </p>
          <div
            key={flat ? "simple" : "vector"}
            className="du-map"
            ref={div}
            aria-label="Carte de Dakar"
          />
          <div role="status">{status}</div>
          {!flat && (
            <button type="button" onClick={() => light(true)}>
              Utiliser la carte 2D
            </button>
          )}
        </>
      )}
      <div role="status">{hint}</div>
      {flat && distance !== null && (
        <div className="du-summary">
          À vol d’oiseau, le repère est à{" "}
          {distance < 10 ? "moins de 10" : "environ " + distance} m de la
          boutique.
          <button
            type="button"
            onClick={() => {
              const prefix =
                distance < 10 ? "Près de " : "À environ " + distance + " m de ";
              write(
                prefix +
                  name
                    .replace(/^(Près de |À environ [0-9]+ m de )/, "")
                    .slice(0, 150 - prefix.length),
              );
              div.current
                ?.closest("form")
                ?.querySelector<HTMLInputElement>('[name="repere"]')
                ?.focus();
            }}
          >
            Ajouter la distance au texte
          </button>
        </div>
      )}
      <label>
        Point de repère
        <input
          name="repere"
          value={name}
          required
          pattern=".*\S.*"
          maxLength={150}
          placeholder="Ex. En face du marché"
          onChange={(e) => write(e.target.value)}
        />
      </label>
      <p>
        {valid(coords) ? "Position renseignée" : "Position à sélectionner"} ·
        Coordonnées modifiables
      </p>
      <div className="du-times">
        {(["latitude", "longitude"] as const).map((key, i) => (
          <label key={key}>
            {i ? "Longitude" : "Latitude"}
            <input
              ref={i ? undefined : first}
              name={key}
              required
              type="number"
              min={i ? -180 : -90}
              max={i ? 180 : 90}
              step="any"
              value={coords[i]}
              onChange={(e) =>
                select(
                  i ? [coords[0], e.target.value] : [e.target.value, coords[1]],
                )
              }
              onBlur={() => {
                if (valid(coords))
                  simple.current?.panTo([+coords[0], +coords[1]]);
                if (valid(coords)) map.current?.panTo([+coords[1], +coords[0]]);
              }}
            />
          </label>
        ))}
      </div>
      {valid(coords) && (
        <a
          target="_blank"
          rel="noreferrer"
          href={
            "https://www.google.com/maps/search/?api=1&query=" +
            encodeURIComponent(coords.join(","))
          }
        >
          Vérifier la position sur Google Maps ↗
        </a>
      )}
    </div>
  );
}
