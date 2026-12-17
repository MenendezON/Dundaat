"use server";
import { client, access } from "../connexion/server";
import { revalidatePath } from "next/cache";
export async function updateStock(
  shop: string,
  id: string,
  from: string,
  to: string,
) {
  const statuses = ["Disponible", "Réservé", "Vendu"];
  if (!statuses.includes(from) || !statuses.includes(to) || from === to)
    return false;
  const db = await client(true);
  if (!db || !(await access(db)).some((m) => m.id === shop)) return false;
  const { data, error } = await db
    .from("articles")
    .update({ disponibilite: to })
    .eq("boutique_id", shop)
    .eq("id", id)
    .eq("moderation", "publie")
    .eq("disponibilite", from)
    .select("id")
    .maybeSingle();
  if (error || !data) return false;
  revalidatePath("/espace");
  return true;
}

export async function recordMove(
  shop: string,
  id: string,
  revision: number,
  move: import("../stock").Move,
) {
  const db = await client(true);
  if (!db || !(await access(db)).some((m) => m.id === shop)) return null;
  const query = () =>
    db
      .from("articles")
      .select("journal")
      .eq("id", id)
      .eq("boutique_id", shop)
      .eq("revision", revision)
      .eq("moderation", "publie")
      .maybeSingle();
  const { data } = await query();
  if (!data) return null;
  const result = await db
    .from("articles")
    .update({
      journal: [
        ...data.journal,
        { part: move.part, action: move.action, qty: move.qty },
      ],
    })
    .eq("id", id)
    .eq("boutique_id", shop)
    .eq("revision", revision)
    .eq("moderation", "publie")
    .select("journal,revision,disponibilite")
    .maybeSingle();
  if (!result.data) return null;
  revalidatePath("/espace");
  return result.data;
}
