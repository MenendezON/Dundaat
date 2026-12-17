"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  MessageCircle,
  Sofa,
  Truck,
  Tag,
  Store,
  MessagesSquare,
  X,
  ArrowUpRight,
} from "lucide-react";
import "./chat.css";

const phone = (process.env.NEXT_PUBLIC_WHATSAPP || "")
  .replace(/[\s().-]/g, "")
  .replace(/^(?:\+221|00221|221)/, "");
const recipient = /^7\d{8}$/.test(phone) ? "https://wa.me/221" + phone : "";
const topics = [
  [
    Sofa,
    "Trouver un article",
    "Je recherche un meuble ou un objet de décoration. Pouvez-vous m’aider ?",
  ],
  [
    Truck,
    "Livraison",
    "Pouvez-vous me préciser les frais et les délais de livraison dans mon quartier ?",
  ],
  [Tag, "Prix", "Pouvez-vous me confirmer le prix de cet article ?"],
  [
    Store,
    "Devenir partenaire",
    "Je souhaite proposer les articles de ma boutique sur Dundaat. Comment faire ?",
  ],
  [MessagesSquare, "Autre question", "J’ai une question concernant Dundaat."],
] as const;
type Product = { title: string; price: string; photo: string; link: string };
export default function Chat({ product }: { product?: Product }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [ready, mount] = useState(false);
  const [visible, toggle] = useState(false);
  const [topic, choose] = useState(-1);
  const [draft, write] = useState("");
  useEffect(() => mount(true), []);
  useEffect(() => {
    if (ready && new URLSearchParams(location.search).get("chat") === "1")
      toggle(true);
  }, [ready]);
  useEffect(() => {
    if (visible && ready && !dialog.current?.open) dialog.current?.showModal();
  }, [visible, ready]);
  const question = topics[topic]?.[2];
  const message = [
    "Bonjour Dundaat,",
    product && [product.title, product.price, product.link].join(" · "),
    question,
    draft.trim(),
  ]
    .filter(Boolean)
    .join("\n");
  const canSend = !!recipient && !!(draft.trim() || question);
  return (
    <>
      <button
        className="wa"
        aria-label="WhatsApp"
        aria-haspopup="dialog"
        aria-expanded={visible}
        onClick={() => toggle(true)}
      >
        <MessageCircle size={29} />
      </button>
      {ready &&
        createPortal(
          <dialog
            className="du-chat"
            ref={dialog}
            aria-label="Service client Dundaat"
            onClose={() => toggle(false)}
            onClick={(e) => {
              if (e.target === dialog.current) dialog.current.close();
            }}
          >
            <div className="dc-box">
              <div className="dc-top">
                <img src="/icone.svg" width="46" height="46" alt="" />
                <div>
                  <b>Dundaat</b>
                  <span>Service client</span>
                </div>
                <button
                  aria-label="Fermer la discussion"
                  onClick={() => dialog.current?.close()}
                >
                  <X size={21} />
                </button>
              </div>
              <div className="dc-scroll">
                <div className="dc-bubble">
                  <b>Bonjour et bienvenue 👋</b>Comment pouvons-nous vous aider
                  ?
                </div>
                {product && (
                  <div className="dc-item">
                    <img src={product.photo} alt="" />
                    <div>
                      {product.title}
                      <b>{product.price}</b>
                    </div>
                  </div>
                )}
                <div
                  className="dc-topics"
                  role="group"
                  aria-label="Questions rapides"
                >
                  {topics.map(([Icon, label], index) => (
                    <button
                      key={label}
                      aria-pressed={topic === index}
                      onClick={() => choose(topic === index ? -1 : index)}
                    >
                      <Icon size={16} />
                      {label}
                    </button>
                  ))}
                </div>
                {question && (
                  <div className="dc-choice" aria-live="polite">
                    {question}
                  </div>
                )}
              </div>
              <div className="dc-bottom">
                <textarea
                  value={draft}
                  onChange={(e) => write(e.target.value)}
                  maxLength={800}
                  rows={2}
                  placeholder={
                    question
                      ? "Ajoutez une précision…"
                      : "Écrivez votre message…"
                  }
                  aria-label="Votre message"
                />
                <a
                  aria-disabled={!canSend}
                  href={
                    canSend
                      ? recipient + "?text=" + encodeURIComponent(message)
                      : undefined
                  }
                  rel="noreferrer"
                >
                  <MessageCircle size={19} />
                  Continuer sur WhatsApp
                  <ArrowUpRight size={17} />
                </a>
                <p>
                  {recipient
                    ? "Vous pourrez modifier le message avant l’envoi."
                    : "WhatsApp est momentanément indisponible."}
                </p>
              </div>
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}
