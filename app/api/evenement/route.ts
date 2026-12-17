import { site } from "../../site";
import { limited } from "../../limit";
import { cookies } from "next/headers";
import { backend, production } from "../../public-data";
export async function POST(req: Request) {
  if (
    !production ||
    (await cookies()).get("dundaat_audience")?.value !== "oui" ||
    req.headers.get("origin") !== new URL(site).origin ||
    req.headers.get("content-type") !== "application/json" ||
    Number(req.headers.get("content-length") || Infinity) > 120
  )
    return new Response(null, { status: 403 });
  if (await limited("events", 60, 60000))
    return new Response(null, { status: 429 });
  const event = await req.json().catch(() => null);
  if (
    !Number.isSafeInteger(event?.id) ||
    event.id < 10001 ||
    !["vue", "clic_whatsapp"].includes(event.action)
  )
    return new Response(null, { status: 400 });
  const { error } = await backend().rpc("compter", {
    cible: event.id,
    action: event.action,
  });
  return new Response(null, { status: error ? 503 : 204 });
}
