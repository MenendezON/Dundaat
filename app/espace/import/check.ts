"use server";
import { access, client } from "../../connexion/server";
export async function existing(shop: string, refs: string[]) {
  const db = await client(true);
  if (
    !db ||
    !(await access(db)).some((s) => s.id === shop) ||
    refs.length > 200 ||
    refs.some((r) => !/^[A-Z0-9][A-Z0-9-]{0,39}$/.test(r))
  )
    throw Error();
  const found: string[] = [];
  for (let i = 0; i < refs.length; i += 40) {
    const { data, error } = await db
      .from("articles")
      .select("reference")
      .eq("boutique_id", shop)
      .in("reference", refs.slice(i, i + 40));
    if (error) throw Error();
    found.push(...data.map((d) => d.reference));
  }
  return found;
}
