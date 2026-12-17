"use server";
import { client, access } from "./server";
import { redirect } from "next/navigation";

export async function login(
  previous: { email: string; error: string },
  fields: FormData,
) {
  let admin = false;
  const email = String(fields.get("email") || "")
    .trim()
    .toLowerCase();
  const verify = fields.get("step") === "verify";
  const retry = {
    email: verify ? email : "",
    error: "Connexion indisponible. Vérifiez votre réseau et réessayez.",
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254)
    return { email: "", error: "Vérifiez votre adresse e-mail." };
  try {
    const db = await client(true);
    if (!db) return retry;
    if (!verify) {
      const { error } = await db.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: new URL(
            "/connexion/retour",
            process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
          ).href,
        },
      });
      if (
        error &&
        (error.status === 429 || !error.status || error.status >= 500)
      )
        return {
          ...retry,
          error: "Envoi indisponible. Attendez un instant avant de réessayer.",
        };
      return { email, error: "" };
    }
    const token = String(fields.get("code") || "").trim();
    const invalid = {
      email,
      error: "Code incorrect ou expiré. Vérifiez le dernier code reçu.",
    };
    if (!/^(?:\d{6}|\d{8})$/.test(token) || previous.email !== email)
      return invalid;
    const { error } = await db.auth.verifyOtp({ email, token, type: "email" });
    if (error)
      return error.status === 429
        ? { email, error: "Trop de tentatives. Réessayez plus tard." }
        : invalid;
    try {
      admin = (await db.rpc("est_admin")).data === true;
      if (!admin && !(await access(db)).length) {
        await db.auth.signOut({ scope: "local" });
        return {
          email: "",
          error: "Aucune boutique active pour ce compte. Contactez Dundaat.",
        };
      }
    } catch {
      await db.auth.signOut({ scope: "local" });
      return { ...retry, email: "" };
    }
  } catch {
    return retry;
  }
  redirect(admin ? "/admin" : "/espace");
}

export async function logout() {
  const db = await client(true);
  if (db) await db.auth.signOut({ scope: "local" });
  redirect("/connexion");
}
