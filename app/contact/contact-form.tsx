"use client";
import { useRef, useState } from "react";
import { MessageCircle, Copy, X, ArrowRight } from "lucide-react";

const topics = [
  ["Demander de l’aide", "Comment pouvons-nous vous aider ?"],
  [
    "Signaler un problème",
    "Que s’est-il passé ? Précisez le nom de l’article ou de la boutique si nécessaire.",
  ],
  ["Devenir partenaire", "Quels meubles ou objets proposez-vous ?"],
  ["Autre question", "Que souhaitez-vous nous dire ?"],
];
export default function ContactForm({ number }: { number: string }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [topic, setTopic] = useState(0);
  const [text, setText] = useState("");
  const [shop, setShop] = useState("");
  const [area, setArea] = useState("");
  const [feedback, setFeedback] = useState("");
  const partner = topic === 2;
  const message = [
    "Bonjour Dundaat,",
    topics[topic][0],
    partner ? shop.trim() + " · " + area.trim() : "",
    text.trim(),
  ]
    .filter(Boolean)
    .join("\n");
  return (
    <>
      <form
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim() || (partner && (!shop.trim() || !area.trim()))) {
            setFeedback(
              "Merci de compléter les champs sans laisser uniquement des espaces.",
            );
            return;
          }
          setFeedback("");
          modal.current?.showModal();
        }}
      >
        <h2>Votre message</h2>
        <label>
          Motif de votre demande
          <select
            value={topic}
            onChange={(e) => {
              setTopic(Number(e.target.value));
              setFeedback("");
            }}
          >
            {topics.map(([label], index) => (
              <option key={label} value={index}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {partner && (
          <>
            <label>
              Nom de la boutique
              <input
                required
                maxLength={80}
                value={shop}
                onChange={(e) => setShop(e.target.value)}
              />
            </label>
            <label>
              Quartier
              <input
                required
                maxLength={60}
                value={area}
                onChange={(e) => setArea(e.target.value)}
              />
            </label>
          </>
        )}
        <label>
          Message
          <textarea
            required
            rows={4}
            maxLength={800}
            value={text}
            placeholder={topics[topic][1]}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <small>{text.length} / 800</small>
        <p>
          Gardez vos codes de paiement et vos coordonnées bancaires
          confidentiels.
        </p>
        <p role="alert">{feedback.startsWith("Merci") ? feedback : ""}</p>
        <button className="cta" type="submit">
          Relire mon message <ArrowRight size={18} />
        </button>
      </form>
      <dialog ref={modal} aria-label="Aperçu du message">
        <div className="row">
          <h2>Avant l’envoi</h2>
          <button aria-label="Fermer" onClick={() => modal.current?.close()}>
            <X />
          </button>
        </div>
        <div className="draft">{message}</div>
        {number ? (
          <>
            <p>
              Vous allez ouvrir WhatsApp. Vous pourrez modifier le texte avant
              de l’envoyer à Dundaat.
            </p>
            <a
              className="send"
              href={
                "https://wa.me/" +
                number +
                "?text=" +
                encodeURIComponent(message)
              }
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={19} /> Ouvrir WhatsApp
            </a>
          </>
        ) : (
          <p>
            Démonstration · Le numéro de Dundaat reste à confirmer. Ce message
            n’a pas été envoyé.
          </p>
        )}
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(message);
              setFeedback("Message copié.");
            } catch {
              setFeedback("Sélectionnez le texte ci-dessus pour le copier.");
            }
          }}
        >
          <Copy size={17} /> Copier le message
        </button>
        <p role="status">{feedback}</p>
        <button onClick={() => modal.current?.close()}>
          Modifier le message
        </button>
      </dialog>
    </>
  );
}
