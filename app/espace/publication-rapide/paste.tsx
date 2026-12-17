"use client";
import { useState } from "react";
import { ArrowRight, ClipboardList, Zap } from "lucide-react";
import { extract } from "./extract";
import { modes } from "../../stock";
import { formatPrice } from "../../demo";
import "./paste.css";

const sample = `🪑 Tabouret de bar en bois
Prix unitaire : 14 000 FCFA
Stock : 12 exemplaires
Dimensions : 35 × 35 × 74 cm
Bon état
Description : Pieds stables et assise en bois.
Défaut : Légère usure sur le bord.`;
export default function Paste({
  apply,
}: {
  apply: (d: ReturnType<typeof extract>["fields"]) => void;
}) {
  const [text, set] = useState("");
  const [result, review] = useState<ReturnType<typeof extract>>();
  const d = result?.fields;
  const [error, warn] = useState("");
  function change(s: string) {
    set(s);
    review(undefined);
    warn("");
  }
  function analyze() {
    const next = extract(text);
    if (
      !next.fields.title &&
      !next.fields.size &&
      !next.fields.price &&
      !next.fields.state
    ) {
      warn(
        "Aucun article reconnu. Ajoutez un titre, un prix ou des dimensions.",
      );
      return;
    }
    review(next);
    requestAnimationFrame(() =>
      document.getElementById("extrait")?.scrollIntoView({ block: "start" }),
    );
  }
  return (
    <div className="paste">
      <h1>Publication rapide</h1>
      <p>
        Collez le texte d’une annonce que vous avez le droit de réutiliser.
        Préparez une fiche par article.
      </p>
      <div className="sheet">
        <div className="row">
          <label htmlFor="source">
            <ClipboardList size={18} />
            Texte de l’annonce
          </label>
          <button onClick={() => change(text ? "" : sample)}>
            {text ? "Effacer" : "Voir un exemple"}
          </button>
        </div>
        <textarea
          id="source"
          rows={8}
          value={text}
          maxLength={5000}
          placeholder={
            "Collez votre publication Facebook ici…\n\nEx. Buffet en teck\n45 000 FCFA\n120 × 40 × 80 cm"
          }
          onChange={(e) => change(e.target.value)}
        />
        <p>
          Retirez les coordonnées personnelles. L’analyse se fait sur cet
          appareil, sans connexion à Facebook.
        </p>
        <button className="cta" disabled={!text.trim()} onClick={analyze}>
          <Zap size={19} />
          Analyser le texte
        </button>
        {error && <p role="alert">{error}</p>}
      </div>
      {d && (
        <div id="extrait" className="sheet" aria-live="polite">
          <h2>Informations repérées</h2>
          <dl>
            {[
              ["Titre", d.title],
              ["Catégorie", d.category],
              ["Prix", d.price ? formatPrice(+d.price) : ""],
              ["Dimensions", d.size ? d.size + " cm" : ""],
              ["État", d.state],
              ["Mode proposé", modes[d.sale.mode]],
              ["Stock proposé", String(d.sale.count)],
              ["Défauts", d.marks],
              ["Description", d.description],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v || "À compléter"}</dd>
              </div>
            ))}
          </dl>
          {result.notes.map((note) => (
            <p className="caution" key={note}>
              {note}
            </p>
          ))}
          <p>
            Vous pourrez corriger ces informations et ajouter vos photos à
            l’étape suivante.
          </p>
          <button className="cta" onClick={() => apply(d)}>
            Préremplir la fiche <ArrowRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
