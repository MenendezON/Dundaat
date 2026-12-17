import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function client(writable = false) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !key.startsWith("sb_publishable_")) return null;
  const store = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (entries) => {
        if (writable)
          for (const { name, value, options } of entries)
            store.set(name, value, {
              ...options,
              httpOnly: true,
              sameSite: "lax",
              secure: process.env.NODE_ENV === "production",
            });
      },
    },
  });
}

export async function access(
  db: NonNullable<Awaited<ReturnType<typeof client>>>,
) {
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error || !user) return [];
  const { data, error: dbError } = await db
    .from("membres")
    .select("boutique_id,role,boutiques!inner(nom,active)")
    .eq("user_id", user.id)
    .eq("actif", true)
    .eq("boutiques.active", true);
  if (dbError) throw new Error("Accès indisponible");
  return data.flatMap((row) => {
    const shop = Array.isArray(row.boutiques)
      ? row.boutiques[0]
      : row.boutiques;
    return shop?.active
      ? [{ id: row.boutique_id, name: shop.nom as string, role: row.role }]
      : [];
  });
}
