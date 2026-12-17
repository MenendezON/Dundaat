"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export function accepted() {
  return document.cookie.split("; ").includes("dundaat_audience=oui");
}
type EventData = { url: string };
type AnalyticsWindow = Window & {
  va?: (name: string, value: unknown) => void;
  vaq?: unknown[][];
};
function analytics() {
  if (document.getElementById("du-insights") || !accepted()) return;
  const w = window as AnalyticsWindow;
  w.va ??= (...args) => {
    (w.vaq ??= []).push(args);
  };
  w.va("beforeSend", (event: EventData) => {
    if (!accepted()) return null;
    const u = new URL(event.url, location.origin);
    if (/^\/(admin|espace|connexion|api)(\/|$)/.test(u.pathname)) return null;
    return { ...event, url: u.origin + u.pathname };
  });
  const script = document.createElement("script");
  script.id = "du-insights";
  script.src = "/_vercel/insights/script.js";
  script.defer = true;
  script.referrerPolicy = "no-referrer";
  document.head.append(script);
}
export default function Preferences() {
  const path = usePathname();
  const [open, set] = useState(false);
  const [offline, disconnect] = useState(false);
  const [notice, say] = useState("");
  useEffect(() => {
    const sync = () => disconnect(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      void navigator.serviceWorker.register("/offline.js").catch(() => {});
    set(
      !document.cookie
        .split("; ")
        .some((v) => /^dundaat_audience=(oui|non)$/.test(v)),
    );
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  const privatePage = /^\/(admin|espace|connexion)(\/|$)/.test(path);
  useEffect(() => {
    if (!privatePage) analytics();
  }, [privatePage]);
  function choose(value: string) {
    document.cookie =
      "dundaat_audience=" +
      value +
      "; Path=/; Max-Age=15552000; SameSite=Lax" +
      (location.protocol === "https:" ? "; Secure" : "");
    set(false);
    if (value === "oui" && !privatePage) {
      analytics();
      window.dispatchEvent(new Event("du-consent"));
    }
    say(
      accepted()
        ? "Mesure d’audience activée."
        : "Mesure d’audience désactivée.",
    );
  }
  return (
    <>
      <button onClick={() => set(true)}>Gérer les cookies</button>
      <span role="status" className="sr-only">
        {notice}
      </span>
      {offline && (
        <div className="du-off" role="status">
          Hors connexion · Vous pouvez rester sur cette page. Reconnectez-vous
          pour envoyer.
        </div>
      )}
      {open && (
        <div className="du-cookie" role="region" aria-label="Choix des cookies">
          <strong>Vos préférences</strong>
          <p>
            Les cookies nécessaires servent à la connexion et mémorisent votre
            choix pendant 6 mois. Avec votre accord, Dundaat et Vercel Analytics
            mesurent les pages vues et les clics WhatsApp. Vous pouvez changer
            d’avis en bas de page.
          </p>
          <div>
            <button onClick={() => choose("non")}>Refuser</button>
            <button onClick={() => choose("oui")}>Accepter</button>
          </div>
        </div>
      )}
    </>
  );
}
