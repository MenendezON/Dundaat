import { backend, production } from "../../public-data";
export async function GET() {
  if (!production) return new Response(null, { status: 404 });
  const { data } = await backend()
    .from("version_catalogue")
    .select("version")
    .single();
  return new Response(data?.version || "", {
    headers: { "Cache-Control": "no-store" },
  });
}
