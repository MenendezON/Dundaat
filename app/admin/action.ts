"use server";
import { client } from "../connexion/server";
export async function decide(id: string, ok: boolean, reason: string) {
  const db = await client(true);
  if (
    !db ||
    typeof ok !== "boolean" ||
    typeof reason !== "string" ||
    (!ok && reason.trim().length < 5)
  )
    return false;
  const result = await db.rpc("moderer", {
    cible: id,
    accepter: ok,
    raison: reason.trim(),
  });
  return result.data === true;
}
