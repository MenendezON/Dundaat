import { backend, production } from "../../../public-data";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string; index: string }> },
) {
  const { id, index } = await params;
  const missing = () => new Response(null, { status: 404 });
  if (!production || !/^\d{1,15}$/.test(id) || !/^\d$/.test(index))
    return missing();
  const db = backend();
  const { data: path } = await db.rpc("photo_catalogue", {
    cible: Number(id),
    position_photo: Number(index),
  });
  if (
    !path ||
    !/^[-a-f0-9]{36}\/[-a-f0-9]{36}\/[-a-f0-9]{36}\/[a-f0-9]{64}\.webp$/.test(
      path,
    )
  )
    return missing();
  const { data } = await db.storage.from("arrivages").download(path);
  if (!data) return missing();
  return new Response(data, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
