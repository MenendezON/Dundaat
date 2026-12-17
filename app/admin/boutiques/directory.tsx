"use client";
import { useEffect, useState } from "react";
import { shops } from "../../demo";
import {
  Store,
  MapPin,
  Users,
  Plus,
  Search,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";
import { save } from "./save";
type Member = { email: string; role: string; actif: boolean };
const labels = {
  nom: "Nom de la boutique",
  quartier: "Quartier",
  repere: "Point de repère",
  horaires: "Horaires",
  telephone: "Téléphone",
  whatsapp: "WhatsApp",
  latitude: "Latitude",
  longitude: "Longitude",
};
type Shop = Record<keyof typeof labels, string | number | null> & {
  id: string;
  version: number;
  active: boolean;
  equipe: Member[];
};
const samples: Shop[] = shops.map((s, i) => ({
  id: s.slug,
  version: 0,
  active: i !== 2,
  nom: s.name,
  quartier: s.area,
  repere: s.landmark,
  horaires: s.hours,
  telephone: null,
  whatsapp: null,
  latitude: s.pin[0],
  longitude: s.pin[1],
  equipe: [{ email: s.slug + "@example.org", role: "gerant", actif: true }],
}));
const key = "dundaat-partners-v1";
function phone(value: string) {
  const digits = value
    .replace(/[ .()-]/g, "")
    .replace(/^(?:\+221|00221|221)/, "");
  return digits.replace(/^(7\d)(\d{3})(\d{2})(\d{2})$/, "+221 $1 $2 $3 $4");
}
export default function Directory({
  initial,
  demo = false,
}: {
  initial: Shop[];
  demo?: boolean;
}) {
  const [list, set] = useState(initial),
    [query, search] = useState(""),
    [filter, choose] = useState(""),
    [selected, select] = useState(""),
    [tab, open] = useState(""),
    [message, say] = useState(""),
    [busy, lock] = useState(false);
  useEffect(() => {
    if (demo) set(JSON.parse(localStorage.getItem(key) || "null") || samples);
  }, [demo]);
  const current = list.find((s) => s.id === selected);
  function change(view: string, id = "") {
    open(view);
    select(id);
    say("");
    window.scrollTo(0, 0);
  }
  async function apply(op: string, fields: Record<string, unknown>) {
    if (busy) return;
    lock(true);
    say("");
    try {
      if (demo) {
        const base = current || {
          id: crypto.randomUUID(),
          active: false,
          version: 0,
          equipe: [],
        };
        const entry = {
          ...base,
          ...(op === "fiche" ? fields : {}),
          version: base.version + 1,
        } as Shop;
        if (op === "statut") entry.active = !entry.active;
        if (op === "acces")
          entry.equipe = [
            ...entry.equipe.filter((m) => m.email !== fields.email),
            fields as Member,
          ];
        const next = [entry, ...list.filter((s) => s.id !== entry.id)];
        localStorage.setItem(key, JSON.stringify(next));
        set(next);
      } else {
        const response = await save(
          current?.id || null,
          current?.version || 0,
          op,
          fields,
        );
        if (response.error) {
          say(response.error);
          return;
        }
        location.reload();
        return;
      }
      if (op !== "acces") {
        change("");
        search("");
        choose("");
      }
      say(
        op === "acces"
          ? "Accès mis à jour."
          : op === "statut"
            ? current?.active
              ? "Boutique suspendue."
              : "Boutique activée."
            : current
              ? "Modifications enregistrées."
              : "Boutique créée. Attribuez les accès avant de l’activer.",
      );
    } catch {
      say("Enregistrement impossible. Réessayez.");
    } finally {
      lock(false);
    }
  }
  const shown = list.filter(
    (s) =>
      (!filter || String(s.active) === filter) &&
      [s.nom, s.quartier]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <div className="moder partners">
      {demo && (
        <div className="notice">
          Démonstration · Modifications sur cet appareil uniquement
        </div>
      )}
      <div className="mbar">
        <img src="/Dundaat.svg" width="150" alt="Dundaat" />
        <a href={demo ? "/admin?demo=1" : "/admin"}>
          Validation des articles ↗
        </a>
      </div>
      <section className="mwrap">
        {tab ? (
          <button disabled={busy} onClick={() => change("")}>
            <ArrowLeft size={17} /> Toutes les boutiques
          </button>
        ) : (
          <strong>ADMINISTRATION</strong>
        )}
        <div className="mheading">
          <h1>
            {tab === "fiche"
              ? current
                ? "Modifier la boutique"
                : "Ajouter une boutique"
              : tab === "acces"
                ? "Gérer les accès"
                : tab
                  ? "Changer le statut"
                  : "Boutiques partenaires"}
          </h1>
          {!tab && (
            <button className="primary" onClick={() => change("fiche")}>
              <Plus size={18} /> Ajouter une boutique
            </button>
          )}
        </div>
        {message && <p role="status">{message}</p>}
        {!tab ? (
          <>
            <div className="toolbar">
              <label>
                <Search size={18} />
                <input
                  type="search"
                  aria-label="Recherche"
                  placeholder="Nom ou quartier"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <select
                aria-label="Statut"
                value={filter}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">Tous les statuts</option>
                <option value="true">Actives</option>
                <option value="false">Inactives</option>
              </select>
            </div>
            <div className="cards">
              {shown.map((s) => (
                <div className="partner" key={s.id}>
                  <div className="line">
                    <i>
                      <Store size={24} />
                    </i>
                    <span className={s.active ? "live" : ""}>
                      {s.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <h2>{s.nom}</h2>
                  <p>
                    <MapPin size={16} /> {s.quartier || "Quartier à préciser"} ·
                    Dakar
                  </p>
                  <small>{s.repere}</small>
                  <button
                    className="team"
                    onClick={() => change("acces", s.id)}
                  >
                    <Users size={17} /> Gérer les accès (
                    {s.equipe.filter((m) => m.actif).length}){" "}
                    <ChevronRight size={17} />
                  </button>
                  <div className="line">
                    <button onClick={() => change("fiche", s.id)}>
                      Modifier
                    </button>
                    <button
                      className="accent"
                      onClick={() => change("statut", s.id)}
                    >
                      {s.active ? "Suspendre" : "Activer"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {!shown.length && <p>Aucune boutique trouvée.</p>}
          </>
        ) : (
          <fieldset disabled={busy} className="partner sheet">
            {current && <h2>{current.nom}</h2>}
            {tab === "fiche" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const fields = Object.fromEntries(
                    new FormData(e.currentTarget),
                  );
                  for (const k of ["telephone", "whatsapp"]) {
                    fields[k] = phone(String(fields[k]));
                    if (!/^\+221 7\d \d{3} \d{2} \d{2}$/.test(fields[k])) {
                      say(
                        "Indiquez les deux numéros au format +221 7X XXX XX XX.",
                      );
                      return;
                    }
                  }
                  apply("fiche", fields);
                }}
              >
                <div className="fields">
                  {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => {
                    const coord = k === "latitude" || k === "longitude",
                      tel = k === "telephone" || k === "whatsapp",
                      limit = k === "latitude" ? 90 : 180;
                    return (
                      <label key={k}>
                        {labels[k]}
                        <input
                          required
                          name={k}
                          type={coord ? "number" : tel ? "tel" : "text"}
                          maxLength={150}
                          pattern={!coord ? ".*\\S.*" : undefined}
                          step="any"
                          min={-limit}
                          max={limit}
                          defaultValue={current?.[k] ?? ""}
                          placeholder={tel ? "+221 7X XXX XX XX" : ""}
                          onBlur={(e) => {
                            if (tel) e.target.value = phone(e.target.value);
                          }}
                        />
                      </label>
                    );
                  })}
                </div>
                <a
                  target="_blank"
                  rel="noreferrer"
                  href={
                    "https://www.openstreetmap.org/?mlat=" +
                    (current?.latitude ?? 14.71) +
                    "&mlon=" +
                    (current?.longitude ?? -17.46)
                  }
                >
                  Voir le repère sur OpenStreetMap ↗
                </a>
                <button className="primary">Enregistrer</button>
              </form>
            ) : (
              current &&
              (tab === "statut" ? (
                <>
                  <p>
                    {current.active
                      ? "Les membres perdront l’accès à cette boutique. Les articles et les rôles seront conservés."
                      : "Les membres autorisés pourront accéder à cette boutique."}
                  </p>
                  <button
                    className="primary"
                    onClick={() => apply("statut", {})}
                  >
                    Confirmer{" "}
                    {current.active ? "la suspension" : "l’activation"}
                  </button>
                </>
              ) : (
                <>
                  {!current.active && (
                    <p>
                      Les accès restent suspendus tant que la boutique est
                      inactive.
                    </p>
                  )}
                  {current.equipe.map((m) => (
                    <div className="line member" key={m.email}>
                      <b>{m.email}</b>
                      <select
                        aria-label={"Rôle " + m.email}
                        value={m.role}
                        onChange={(e) =>
                          apply("acces", { ...m, role: e.target.value })
                        }
                      >
                        <option value="gerant">Gérant</option>
                        <option value="editeur">Éditeur</option>
                      </select>
                      <button
                        className="accent"
                        onClick={() =>
                          apply("acces", { ...m, actif: !m.actif })
                        }
                      >
                        {m.actif ? "Retirer l’accès" : "Rétablir l’accès"}
                      </button>
                    </div>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      const email = String(f.get("email")).trim().toLowerCase();
                      if (
                        current.equipe.some(
                          (m) => m.email.toLowerCase() === email,
                        )
                      ) {
                        say("Ce compte figure déjà dans la liste.");
                        return;
                      }
                      apply("acces", {
                        email,
                        role: f.get("role"),
                        actif: true,
                      });
                    }}
                  >
                    <p>
                      Ajoutez un compte existant. Aucun e-mail ne sera envoyé.
                    </p>
                    <div className="fields">
                      <label>
                        Adresse e-mail
                        <input required type="email" name="email" />
                      </label>
                      <label>
                        Rôle
                        <select name="role">
                          <option value="editeur">Éditeur</option>
                          <option value="gerant">Gérant</option>
                        </select>
                      </label>
                    </div>
                    <button className="primary">Ajouter ce membre</button>
                  </form>
                </>
              ))
            )}
            <button onClick={() => change("")}>Retour à la liste</button>
          </fieldset>
        )}
      </section>
    </div>
  );
}
