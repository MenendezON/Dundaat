import { site } from "./app/site";
import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

// Le rendu serveur ne peut pas enregistrer les cookies renouvelés.
export async function proxy(request: NextRequest) {
  if (
    process.env.NODE_ENV === "production" &&
    request.headers.get("x-forwarded-proto") === "http"
  )
    return NextResponse.redirect(
      new URL(request.nextUrl.pathname + request.nextUrl.search, site),
      308,
    );
  if (!/^\/(admin|espace|connexion|profil)(\/|$)/.test(request.nextUrl.pathname))
    return NextResponse.next();
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (
    !url ||
    !key?.startsWith("sb_publishable_") ||
    !request.cookies.getAll().some((c) => c.name.startsWith("sb-"))
  )
    return NextResponse.next();
  let response = NextResponse.next({ request });
  const db = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(entries) {
        for (const { name, value } of entries) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of entries)
          response.cookies.set(name, value, {
            ...options,
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
          });
      },
    },
  });
  await db.auth.getUser();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = {
  matcher: ["/:path*"],
};
