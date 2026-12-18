"use server";
import { client, access } from "../server";
import { redirect } from "next/navigation";
export async function accept(form: FormData) {
  const db = await client(true);
  if (!db) redirect("/connexion");
  const { error } = await db.auth.setSession({
    access_token: String(form.get("access_token")),
    refresh_token: String(form.get("refresh_token")),
  });
  if (error) redirect("/connexion?erreur=lien");
  if ((await db.rpc("est_admin")).data === true) redirect("/admin");
  if ((await access(db)).length) redirect("/espace");
  await db.auth.signOut({ scope: "local" });
  redirect("/connexion?erreur=acces");
}
