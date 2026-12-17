"use server";
import { client } from "../../connexion/server";
export async function save(
  cible: string | null,
  attendu: number,
  operation: string,
  fiche: object,
) {
  const db = await client(true);
  if (!db) return { error: "Reconnectez-vous." };
  const { data, error } = await db.rpc("gerer_partenaire", {
    cible,
    attendu,
    operation,
    fiche,
  });
  if (error)
    return {
      error:
        error.code === "P0002"
          ? "Aucun compte associé à cette adresse."
          : error.message === "Conflit"
            ? "Cette fiche a changé. Rechargez la page."
            : "Enregistrement impossible. Vérifiez vos informations.",
    };
  return { id: String(data) };
}
