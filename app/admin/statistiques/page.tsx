import { client } from "../../connexion/server";
import { notFound, redirect } from "next/navigation";
import {
  Store,
  Clock,
  Package,
  Bookmark,
  CheckCircle,
  Eye,
  MessageCircle,
} from "lucide-react";
import { sample, type Stats, type Score } from "./sample";
import "../review.css";
import "./stats.css";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Statistiques | Dundaat",
  robots: { index: false, follow: false },
};
const num = (n: number) => n.toLocaleString("fr-FR");
const day = (s: string) =>
  new Date(s).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    timeZone: "Africa/Dakar",
  });
function Ranking({ title, rows }: { title: string; rows: Score[] }) {
  return (
    <section>
      <h2>{title}</h2>
      {rows.length ? (
        <table>
          <thead>
            <tr>
              <th>Classement</th>
              <th>Vues</th>
              <th>Clics WA</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <th>
                  <span>{i + 1}</span>
                  {r.label}
                  {r.boutique && <small>{r.boutique}</small>}
                </th>
                <td>{num(r.vues)}</td>
                <td>{num(r.clics)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>Aucune vue sur cette période.</p>
      )}
    </section>
  );
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string; jours?: string }>;
}) {
  const params = await searchParams;
  const demo = params.demo === "1",
    suffix = demo ? "?demo=1" : "",
    days = [7, 30, 90].includes(Number(params.jours))
      ? Number(params.jours)
      : 7;
  let s: Stats;
  if (demo) s = sample(days);
  else {
    const db = await client();
    if (!db || !(await db.auth.getUser()).data.user) redirect("/connexion");
    const { data, error } = await db.rpc("statistiques", { jours: days });
    if (error?.message === "Accès refusé") redirect("/connexion?erreur=admin");
    if (error) throw Error("Statistiques indisponibles");
    s = data;
  }
  const kpis = [
    ["Boutiques actives", s.actives, Store],
    ["En attente", s.attente, Clock],
    ["Disponibles", s.disponibles, Package],
    ["Réservés", s.reserves, Bookmark],
    ["Vendus", s.vendus, CheckCircle],
  ] as const;
  const sum = (field: "vues" | "clics") =>
    s.serie.reduce((a, d) => a + d[field], 0);
  const max = Math.max(1, ...s.serie.flatMap((d) => [d.vues, d.clics]));
  return (
    <div className="moder stats">
      {demo && <div className="notice">Démonstration · Chiffres fictifs</div>}
      <div className="mbar">
        <img src="/Dundaat.svg" alt="Dundaat" width="148" />
        <a href={"/admin" + suffix}>← Administration</a>
      </div>
      <div className="mwrap">
        <strong>ADMINISTRATION</strong>
        <div className="mheading">
          <h1>Statistiques</h1>
          <a href={"/admin/boutiques" + suffix}>Boutiques partenaires ↗</a>
        </div>
        <div className="metrics">
          {kpis.map(([label, value, Icon]) => (
            <div key={label}>
              <Icon size={19} />
              <b>{num(value)}</b>
              {label}
            </div>
          ))}
        </div>
        <small>
          Situation actuelle · Les statuts comptent les fiches, quelle que soit
          la quantité.
        </small>
        <section>
          <div className="mheading">
            <h2>Activité du catalogue</h2>
            <nav aria-label="Période">
              {[7, 30, 90].map((n) => (
                <a
                  key={n}
                  aria-current={days === n ? "page" : undefined}
                  href={"?" + (demo ? "demo=1&" : "") + "jours=" + n}
                >
                  {n} jours
                </a>
              ))}
            </nav>
          </div>
          <small>
            Du {day(s.serie[0].jour)} au {day(s.serie[days - 1].jour)} inclus ·
            Heure de Dakar
          </small>
          <div className="totals">
            <div>
              <Eye size={17} /> Vues des fiches<b>{num(sum("vues"))}</b>
            </div>
            <div>
              <MessageCircle size={17} /> Clics WhatsApp
              <b>{num(sum("clics"))}</b>
            </div>
          </div>
          {max === 1 && !sum("vues") && !sum("clics") ? (
            <p>Aucune activité enregistrée sur cette période.</p>
          ) : (
            <>
              <div className="bars" aria-hidden="true">
                {s.serie.map((d) => (
                  <div
                    key={d.jour}
                    title={
                      day(d.jour) +
                      " · " +
                      d.vues +
                      " vues · " +
                      d.clics +
                      " clics"
                    }
                  >
                    <i style={{ height: (100 * d.vues) / max + "%" }} />
                    <i style={{ height: (100 * d.clics) / max + "%" }} />
                  </div>
                ))}
              </div>
              <div className="dates">
                {s.serie
                  .filter(
                    (_, i) =>
                      days === 7 ||
                      i === days - 1 ||
                      i % Math.ceil(days / 4) === 0,
                  )
                  .map((d) => (
                    <small key={d.jour}>{day(d.jour)}</small>
                  ))}
              </div>
              <details>
                <summary>Détail par jour</summary>
                <table>
                  <thead>
                    <tr>
                      <th>Jour</th>
                      <th>Vues</th>
                      <th>Clics WhatsApp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.serie
                      .slice()
                      .reverse()
                      .map((d) => (
                        <tr key={d.jour}>
                          <th>{day(d.jour)}</th>
                          <td>{num(d.vues)}</td>
                          <td>{num(d.clics)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </details>
            </>
          )}
          <small>
            Un clic WhatsApp (WA) indique une intention de contact. Il ne
            confirme ni message envoyé ni vente.
          </small>
        </section>
        <div className="ranks">
          <Ranking title="Articles les plus consultés" rows={s.articles} />
          <Ranking title="Boutiques les plus consultées" rows={s.boutiques} />
        </div>
      </div>
    </div>
  );
}
