"use client";
import { useEffect, useState, useRef } from "react";
import { accept } from "./action";
import "../login.css";
export default function Page() {
  const tokens = useRef<URLSearchParams | null>(null);
  const [ready, set] = useState<boolean | null>(null);
  useEffect(() => {
    tokens.current ??= new URLSearchParams(location.hash.slice(1));
    history.replaceState(null, "", location.pathname);
    set(
      !!tokens.current.get("access_token") &&
        !!tokens.current.get("refresh_token"),
    );
  }, []);
  return (
    <div className="auth">
      <main>
        <div>
          <h1>Bienvenue sur Dundaat</h1>
          {ready === null ? (
            "Vérification du lien…"
          ) : ready ? (
            <form
              action={(form) => {
                for (const k of ["access_token", "refresh_token"])
                  form.set(k, tokens.current!.get(k)!);
                return accept(form);
              }}
            >
              <p>
                Si vous avez reçu cette invitation pour votre boutique,
                confirmez pour ouvrir votre espace.
              </p>
              <button>Accepter et se connecter</button>
            </form>
          ) : (
            <p>
              Lien incomplet ou expiré. Demandez un nouveau lien de connexion.
            </p>
          )}
          <a href="/connexion">Retour à la connexion</a>
        </div>
      </main>
    </div>
  );
}
