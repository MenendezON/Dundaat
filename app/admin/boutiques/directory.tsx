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
import { Location, Hours } from "./details";
import { save } from "./save";
type Member = {
  email: string;
  role: string;
  actif: boolean;
  attente?: boolean;
};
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
  slug?: string;
  demande?: string;
  historique?: {
    date_action: string;
    courriel: string;
    action: string;
    detail: string;
  }[];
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
  manager = false,
}: {
  initial: Shop[];
  demo?: boolean;
  manager?: boolean;
}) {
  const [list, set] = useState(initial),
    [query, search] = useState(""),
    [filter, choose] = useState(""),
    [selected, select] = useState(""),
    [tab, open] = useState(""),
    [message, say] = useState(""),
    [busy, lock] = useState(false);
  useEffect(() => {
    const msg = sessionStorage.getItem("partner-msg");
    if (msg) {
      say(msg);
      sessionStorage.removeItem("partner-msg");
    }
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
        if (op === "inviter") {
          fields.attente = true;
          op = "acces";
        }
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
        sessionStorage.setItem(
          "partner-msg",
          response.info ||
            (manager && fields.nom && fields.nom !== current?.nom
              ? "Fiche enregistrée. Nouveau nom en attente de validation."
              : "Modification enregistrée."),
        );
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
        {manager ? (
          <a href={"/espace?boutique=" + initial[0].id}>Tableau de bord</a>
        ) : (
          <a href={demo ? "/admin?demo=1" : "/admin"}>
            Validation des articles ↗
          </a>
        )}
      </div>
      <section className="mwrap">
        {tab ? (
          <button disabled={busy} onClick={() => change("")}>
            <ArrowLeft size={17} />{" "}
            {manager ? "Ma boutique" : "Toutes les boutiques"}
          </button>
        ) : (
          <strong>{manager ? "ESPACE GÉRANT" : "ADMINISTRATION"}</strong>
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
                  : manager
                    ? "Ma boutique"
                    : "Boutiques partenaires"}
          </h1>
          {!tab && !manager && (
            <button className="primary" onClick={() => change("fiche")}>
              <Plus size={18} /> Ajouter une boutique
            </button>
          )}
        </div>
        {message && <p role="status">{message}</p>}
        {!tab ? (
          <>
            {!manager && (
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
            )}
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
                  {s.active && (
                    <a href={"/boutiques/" + (s.slug || s.id)}>
                      Voir la boutique publique ↗
                    </a>
                  )}
                  {s.demande && (
                    <p>
                      Nom proposé · {s.demande}{" "}
                      {!manager && (
                        <button onClick={() => change("fiche", s.id)}>
                          Examiner
                        </button>
                      )}
                    </p>
                  )}
                  {!demo && (
                    <details>
                      <summary>Historique des modifications</summary>
                      {s.historique?.length ? (
                        s.historique.map((h, i) => (
                          <p key={i}>
                            {new Date(h.date_action).toLocaleString("fr-FR", {
                              timeZone: "Africa/Dakar",
                            })}{" "}
                            · {h.courriel} · {h.action} · {h.detail}
                          </p>
                        ))
                      ) : (
                        <p>Aucune modification enregistrée.</p>
                      )}
                    </details>
                  )}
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
                    {!manager && (
                      <button
                        className="accent admin"
                        onClick={() => change("statut", s.id)}
                      >
                        {s.active ? "Suspendre" : "Activer"}
                      </button>
                    )}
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
              <>
                {manager && (
                  <p>
                    Les modifications sont publiées dès l’enregistrement. Un
                    changement de nom nécessite la validation de Dundaat.
                  </p>
                )}
                {!manager && current?.demande && (
                  <p>
                    Nom proposé · {current.demande}{" "}
                    <button onClick={() => apply("approuver", {})}>
                      Approuver
                    </button>{" "}
                    <button onClick={() => apply("refuser", {})}>
                      Refuser
                    </button>
                  </p>
                )}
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
                    {(
                      ["nom", "quartier", "telephone", "whatsapp"] as const
                    ).map((k) => {
                      const tel = k === "telephone" || k === "whatsapp";
                      return (
                        <label key={k}>
                          {labels[k]}
                          <input
                            required
                            name={k}
                            type={tel ? "tel" : "text"}
                            maxLength={150}
                            pattern=".*\S.*"
                            defaultValue={current?.[k] ?? ""}
                            placeholder={
                              tel
                                ? "+221 7X XXX XX XX"
                                : k === "quartier"
                                  ? "Ex. Ouakam"
                                  : ""
                            }
                            onBlur={(e) => {
                              if (tel) e.target.value = phone(e.target.value);
                            }}
                          />
                        </label>
                      );
                    })}
                  </div>
                  <Location
                    lat={current?.latitude}
                    lon={current?.longitude}
                    landmark={String(current?.repere ?? "")}
                  />
                  <Hours initial={String(current?.horaires ?? "")} />
                  <button className="primary">Enregistrer</button>
                </form>
                {current && !demo && (
                  <>
                    <hr />
                    <h3>Logo et couverture</h3>
                    <p>
                      Enregistrez vos coordonnées avant de publier une image.
                      Chaque publication recharge la fiche.
                    </p>
                    {["logo", "couverture"].map((k) => (
                      <form
                        key={k}
                        onSubmit={(e) => {
                          e.preventDefault();
                          apply(k, {
                            image: new FormData(e.currentTarget).get("image"),
                          });
                        }}
                      >
                        <label>
                          {k === "logo"
                            ? "Logo carré"
                            : "Photo de couverture horizontale"}
                          <input
                            required
                            name="image"
                            type="file"
                            accept="image/jpeg,image/webp,image/png"
                          />
                        </label>
                        <button>
                          Publier {k === "logo" ? "le logo" : "la couverture"}
                        </button>
                      </form>
                    ))}
                    {!manager && !current.active && (
                      <details>
                        <summary>Supprimer cette boutique inactive</summary>
                        <p>
                          Suppression définitive des accès et de la fiche,
                          uniquement si elle ne contient aucun article. Recopiez
                          le nom pour confirmer.
                        </p>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const confirmation = new FormData(
                              e.currentTarget,
                            ).get("confirmation");
                            if (
                              confirmation === current.nom &&
                              confirm(
                                "Supprimer définitivement cette boutique ?",
                              )
                            )
                              apply("supprimer", { confirmation });
                            else say("Suppression annulée. Vérifiez le nom.");
                          }}
                        >
                          <input
                            required
                            name="confirmation"
                            aria-label="Nom à confirmer"
                          />
                          <button>Supprimer définitivement</button>
                        </form>
                      </details>
                    )}
                  </>
                )}
              </>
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
                      <span>
                        {!m.actif
                          ? "Suspendu"
                          : m.attente
                            ? "Première connexion en attente"
                            : "Actif"}
                      </span>
                      {m.attente &&
                        m.actif &&
                        !demo &&
                        (!manager || m.role === "editeur") && (
                          <button onClick={() => apply("renvoyer", { ...m })}>
                            Envoyer ou renvoyer le lien
                          </button>
                        )}
                      <select
                        disabled={manager}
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
                        disabled={manager && m.role === "gerant"}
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
                      apply(
                        (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                          "value",
                        ) === "preparer"
                          ? "preparer"
                          : "inviter",
                        {
                          email,
                          role: f.get("role"),
                          actif: true,
                        },
                      );
                    }}
                  >
                    <p>
                      {demo
                        ? "Simulation uniquement, aucun e-mail envoyé."
                        : "Un nouveau membre recevra une invitation par e-mail. Si son compte existe déjà, il sera associé directement sans envoi."}
                    </p>
                    <div className="fields">
                      <label>
                        Adresse e-mail
                        <input required type="email" name="email" />
                      </label>
                      <label>
                        Rôle
                        <select
                          name="role"
                          defaultValue={manager ? "editeur" : "gerant"}
                        >
                          <option value="editeur">Éditeur</option>
                          {!manager && <option value="gerant">Gérant</option>}
                        </select>
                      </label>
                    </div>
                    <button className="primary">
                      {busy ? "En cours…" : "Inviter ou associer ce membre"}
                    </button>
                    {!demo && !manager && (
                      <details>
                        <summary>En cas de problème d’envoi</summary>
                        <p>
                          Enregistrez le membre sans envoyer de lien. Un nouveau
                          compte devra confirmer son adresse avant de pouvoir se
                          connecter. Un compte existant est associé
                          immédiatement.
                        </p>
                        <button type="submit" value="preparer">
                          Enregistrer sans envoyer d’e-mail
                        </button>
                      </details>
                    )}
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
