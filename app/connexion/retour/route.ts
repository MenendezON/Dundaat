import { client, access } from "../server";
import { redirect } from "next/navigation";

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code");
  const db = await client(true);
  if (!code) redirect("/connexion/invitation");
  if (!db) redirect("/connexion?erreur=lien");
  const { error } = await db.auth.exchangeCodeForSession(code);
  if (error) redirect("/connexion?erreur=lien");
  if ((await db.rpc("est_admin")).data === true) redirect("/admin");
  if ((await access(db)).length) redirect("/espace");
  await db.auth.signOut({ scope: "local" });
  redirect("/connexion?erreur=acces");
}
