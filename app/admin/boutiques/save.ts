"use server";
import { client } from "../../connexion/server";
import { backend } from "../../public-data";
import { limited } from "../../limit";
import { site } from "../../site";
import sharp from "sharp";

export async function save(
  cible: string | null,
  attendu: number,
  operation: string,
  fiche: Record<string, unknown>,
) {
  const db = await client(true);
  if (!db || !(await db.auth.getUser()).data.user)
    return { error: "Reconnectez-vous." };
  const run = () =>
    db.rpc("gerer_partenaire", { cible, attendu, operation, fiche });
  if (operation === "logo" || operation === "couverture") {
    const file = fiche.image;
    if (!(file instanceof File) || file.size > 2400000)
      return { error: "Choisissez une image de moins de 2,4 Mo." };
    try {
      const logo = operation === "logo";
      const img = sharp(Buffer.from(await file.arrayBuffer()), {
        limitInputPixels: 30000000,
      });
      if (!["jpeg", "webp", "png"].includes((await img.metadata()).format))
        throw Error();
      const bytes = await img
        .rotate()
        .resize(logo ? 360 : 1120, logo ? 360 : 420, { fit: "cover" })
        .webp({ quality: 76 })
        .toBuffer();
      if (bytes.length > 210000) throw Error();
      fiche = { image: bytes.toString("base64") };
    } catch {
      return { error: "Choisissez une photo JPEG, PNG ou WebP plus légère." };
    }
  }
  let invited = false;
  const pending = operation === "preparer";
  if (pending || operation === "inviter" || operation === "renvoyer") {
    const email = String(fiche.email || "")
      .trim()
      .toLowerCase();
    if (
      !cible ||
      !/^\S+@[^@\s]+\.\S+$/.test(email) ||
      email.length > 254 ||
      !["gerant", "editeur"].includes(String(fiche.role))
    )
      return { error: "Vérifiez le rôle et l’adresse e-mail." };
    const admin = (await db.rpc("est_admin")).data === true;
    if (pending && !admin) return { error: "Réservé à l’administration." };
    if (
      !admin &&
      (fiche.role !== "editeur" ||
        (await db.rpc("gere_boutique", { cible })).data !== true)
    )
      return { error: "Accès refusé." };
    const result = admin
      ? await db.rpc("partenaires")
      : await db.rpc("annuaire", { cible });
    const shop = result.data?.find((s: { id: string }) => s.id === cible);
    if (!shop || shop.version !== attendu)
      return { error: "Rechargez cette boutique avant de continuer." };
    const member = shop.equipe.find(
      (m: { email: string }) => m.email.toLowerCase() === email,
    );
    if (
      (await limited("invitations", 8, 600000)) ||
      (await limited("invitation", 2, 300000, email))
    )
      return { error: "Trop de demandes. Réessayez dans quelques minutes." };
    const redirectTo = new URL("/connexion/retour", site).href;
    const failure = {
      error:
        "Envoi impossible. Vérifiez l’adresse et les limites d’envoi SMTP de Supabase, puis réessayez.",
    };
    if (operation === "renvoyer") {
      if (!member?.actif || !member.attente || member.role !== fiche.role)
        return { error: "Cette invitation n’est plus en attente." };
      const { error } = await backend().auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false, emailRedirectTo: redirectTo },
      });
      return error
        ? failure
        : { info: "Un nouveau lien de connexion a été demandé." };
    }
    if (member) return { error: "Cette personne figure déjà dans l’équipe." };
    operation = "acces";
    fiche = { email, role: fiche.role, actif: true };
    const first = await run();
    if (!first.error)
      return {
        info: "Compte existant associé. Aucun e-mail envoyé. Vérifiez le statut dans Gérer les accès.",
      };
    if (first.error.code !== "P0002")
      return { error: "Accès refusé ou fiche modifiée. Rechargez la page." };
    if (pending) {
      const created = await backend().auth.admin.createUser({
        email,
        email_confirm: false,
      });
      if (created.error)
        return {
          error: "Adresse non enregistrée. Vérifiez le compte et réessayez.",
        };
      const saved = await run();
      return saved.error
        ? {
            error:
              "Compte créé sans envoi. Rechargez et associez cette adresse.",
          }
        : {
            info: "Adresse enregistrée sans envoi. Ouvrez Gérer les accès pour envoyer le lien lorsque la messagerie sera prête.",
          };
    }
    const sent = await backend().auth.admin.inviteUserByEmail(email, {
      redirectTo,
    });
    if (sent.error)
      return sent.error.status === 429
        ? { error: "Limite d’envoi atteinte. Réessayez dans quelques minutes." }
        : failure;
    invited = true;
  }
  const { data, error } = await run();
  if (error)
    return {
      error: invited
        ? "Invitation envoyée, mais accès non attribué. Rechargez puis ajoutez cette même adresse."
        : error.message === "Conflit"
          ? "Cette fiche a changé. Rechargez la page."
          : error.message === "Non vide"
            ? "Suspendez la boutique et vérifiez qu’elle ne contient aucun article."
            : "Enregistrement impossible. Vérifiez les informations et vos droits.",
    };
  if (invited)
    return {
      info: "Invitation envoyée. La personne pourra se connecter après activation de la boutique.",
    };
  return { id: String(data) };
}
