"use client";
import { useActionState } from "react";
import { login } from "./actions";
import { ArrowRight, Mail } from "lucide-react";

export default function Login({ enabled }: { enabled: boolean }) {
  const [state, submit, pending] = useActionState(login, {
    email: "",
    error: "",
  });
  const verify = !!state.email;
  return (
    <form action={submit} aria-busy={pending}>
      <input
        type="text"
        hidden
        aria-hidden="true"
        tabIndex={-1}
        autoComplete="off"
        name="website"
      />
      <h1>{verify ? "Vérifiez vos e-mails" : "Espace boutique"}</h1>
      {verify ? (
        <>
          <p>
            Si votre compte est autorisé, ouvrez le lien envoyé à{" "}
            <strong>{state.email}</strong> dans ce même navigateur.
          </p>
          <input type="hidden" name="email" value={state.email} />
          <details>
            <summary>Vous avez reçu un code ?</summary>
            <label>
              Code de connexion
              <input
                required
                inputMode="numeric"
                name="code"
                pattern="([0-9]{6}|[0-9]{8})"
                maxLength={8}
                autoComplete="one-time-code"
                placeholder="00000000"
              />
            </label>
            <button name="step" value="verify" disabled={pending}>
              Se connecter
            </button>
          </details>
        </>
      ) : (
        <>
          <p>
            Utilisez l’adresse e-mail de votre compte boutique ou administrateur
            pour recevoir votre accès à usage unique.
          </p>
          <label>
            <Mail size={17} /> Adresse e-mail
            <input
              required
              disabled={!enabled}
              type="email"
              name="email"
              maxLength={254}
              autoComplete="email"
              placeholder="vous@exemple.sn"
            />
          </label>
        </>
      )}
      <p role="alert">{state.error}</p>
      {!verify && (
        <button name="step" value="request" disabled={pending || !enabled}>
          {pending ? "Un instant…" : "Recevoir mon accès"}
          <ArrowRight size={18} />
        </button>
      )}
      {verify && (
        <>
          <button disabled={pending} name="step" value="request" formNoValidate>
            Renvoyer l’e-mail
          </button>
          <a href="/connexion">Changer d’adresse</a>
        </>
      )}
      {!enabled && (
        <p className="demo">
          Démonstration · La connexion sera disponible après configuration de
          Supabase.
        </p>
      )}
    </form>
  );
}
