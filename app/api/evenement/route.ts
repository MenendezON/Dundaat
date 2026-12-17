import { backend, production } from "../../public-data";
export async function POST(req: Request) {
  const site =
    process.env.NEXT_PUBLIC_SITE_URL ||
    new URL(req.url).protocol + "//" + req.headers.get("host");
  if (
    !production ||
    req.headers.get("origin") !== new URL(site).origin ||
    req.headers.get("content-type") !== "application/json" ||
    Number(req.headers.get("content-length") || Infinity) > 120
  )
    return new Response(null, { status: 403 });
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
