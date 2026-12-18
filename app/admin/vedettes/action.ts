"use server";
import { client } from "../../connexion/server";
export async function promote(cible: number, jours: number, payant: boolean) {
  const db = await client(true);
  if (
    !db ||
    !Number.isSafeInteger(cible) ||
    !Number.isInteger(jours) ||
    jours < 0 ||
    jours > 30 ||
    typeof payant !== "boolean" ||
    (await db.rpc("est_admin")).data !== true
  )
    return false;
  const { error } = await db.rpc("vedette", { cible, jours, payant });
  return !error;
}
