"use server";
import { client, access } from "../../connexion/server";
import { type Details, validate } from "./model";
import sharp from "sharp";
import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
export async function submit(shop: string, d: Details, form: FormData) {
  const db = await client(true);
  if (!db || !(await access(db)).some((m) => m.id === shop))
    return "expired" as const;
  const {
    data: { user },
  } = await db.auth.getUser();
  const files = form.getAll("photo");
  if (!user) return "expired" as const;
  if (validate(d, files.length)) return false;
  if (d.reference !== undefined) {
    if (!/^[A-Z0-9][A-Z0-9-]{0,39}$/.test(d.reference)) return false;
    const { data, error } = await db
      .from("articles")
      .select("id")
      .eq("boutique_id", shop)
      .eq("reference", d.reference)
      .maybeSingle();
    if (error || data) return !error && data?.id === d.id;
  }
  const paths: string[] = [];
  for (const file of files) {
    if (
      !(file instanceof File) ||
      file.type !== "image/webp" ||
      file.size > 450000
    )
      return false;
    const input = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 1600000,
    });
    if ((await input.metadata()).format !== "webp") return false;
    const output = await input.webp({ quality: 76, effort: 4 }).toBuffer();
    const hash = createHash("sha256").update(output).digest("hex");
    const path = [shop, user.id, d.id, hash + ".webp"].join("/");
    if (paths.includes(path)) return false;
    const { error } = await db.storage
      .from("arrivages")
      .upload(path, output, { contentType: "image/webp", upsert: false });
    if (error && String(error.statusCode) !== "409") return false;
    paths.push(path);
  }
  const { error } = await db.from("articles").insert({
    id: d.id,
    boutique_id: shop,
    titre: d.title.trim(),
    reference: d.reference ?? null,
    prix_fcfa: Number(d.price),
    categorie: d.category,
    etat: d.state,
    dimensions_cm: d.size.trim(),
    description: d.description.trim(),
    defauts: d.clean ? "Aucun défaut visible" : d.marks.trim(),
    photos: paths,
    moderation: "en_attente",
    offre: d.sale,
  });
  if (error) {
    if (error.code !== "23505") return false;
    const { data } = await db
      .from("articles")
      .select("id")
      .eq("boutique_id", shop)
      .eq("id", d.id)
      .maybeSingle();
    if (!data) return false;
  }
  revalidatePath("/espace");
  return true;
}
