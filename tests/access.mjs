import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
const db = new PGlite();
await db.exec(
  `create role anon;create role authenticated;create schema auth; create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$ select current_setting('test.uid')::uuid $$;grant usage on schema auth to authenticated;`,
);
await db.exec(
  fs.readFileSync(
    "supabase/migrations/202612170001_partner_access.sql",
    "utf8",
  ),
);
await db.exec(`insert into auth.users select ('00000000-0000-0000-0000-00000000000'||n)::uuid from generate_series(1,2)n;
insert into boutiques(nom,slug,active) values ('A','a',true),('B','b',false),('C','c',true);
insert into membres select u.id,b.id,'editeur',b.slug!='c' from auth.users u cross join boutiques b;
set role authenticated;set test.uid='00000000-0000-0000-0000-000000000001';`);
await db.exec("reset role");
await db.exec(
  fs.readFileSync("supabase/migrations/202612170002_inventory.sql", "utf8"),
);
await db.exec(
  `insert into articles (boutique_id,titre,prix_fcfa,moderation) select id,nom,10000,'publie' from boutiques; insert into evenements(article_id,type) select id,'vue' from articles; set role authenticated;`,
);
await db.exec(`reset role;
create schema storage;
create table storage.buckets(id text,name text,public boolean,file_size_limit integer,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;
grant select,insert on storage.objects to authenticated;`);
await db.exec(
  fs.readFileSync("supabase/migrations/202612170003_submission.sql", "utf8"),
);
await db.exec("set role authenticated");
const {
  rows: [shop],
} = await db.query("select boutique_id as id from membres");
const id = "00000000-1111-4222-8333-111111111111";
const path =
  shop.id + "/00000000-0000-0000-0000-000000000001/" + id + "/photo.webp";
await db.query("insert into storage.objects values ('arrivages',$1)", [path]);
const insert = `insert into articles(id,boutique_id,titre,prix_fcfa,moderation,categorie,etat,dimensions_cm,description,defauts,photos) values ($1,$2,'Bureau',30000,$3,'Bureau','Bon','100 x 50','Chêne','Rayure',array[$4])`;
for (const [stage, file] of [
  ["publie", path],
  ["en_attente", path + "absent"],
]) {
  try {
    await db.query(insert, [id, shop.id, stage, file]);
    throw Error("unauthorized submission");
  } catch (e) {
    if (e.code !== "42501") throw e;
  }
}
await db.query(insert, [id, shop.id, "en_attente", path]);
const inventory = await db.query("select * from inventaire");
if (
  inventory.rows.length !== 1 ||
  inventory.rows[0].titre !== "A" ||
  Number(inventory.rows[0].vues) !== 1
)
  throw Error("stock");
const updated = await db.query(
  "update articles set disponibilite='Vendu' returning titre",
);
if (updated.rows.length !== 1 || updated.rows[0].titre !== "A")
  throw Error("update");
const { rows } = await db.query("select * from membres");
if (rows.length !== 1 || !rows[0].user_id.endsWith("1"))
  throw Error("isolation");
for (const statement of [
  "update articles set prix_fcfa=1",
  "update membres set actif=true",
  "set role anon; select * from membres",
]) {
  try {
    await db.exec(statement);
    throw Error("forbidden");
  } catch (e) {
    if (e.code !== "42501") throw e;
  }
}
await db.exec("reset role");
await db.exec(
  fs.readFileSync("supabase/migrations/202612170004_shared_stock.sql", "utf8"),
);
const setOffer = {
  mode: "set",
  count: 1,
  min: 1,
  pack: 0,
  packPrice: 0,
  parts: [
    { name: "Canapé", qty: 1, price: 150000 },
    { name: "Fauteuil", qty: 2, price: 60000 },
  ],
};
await db.query(
  "insert into articles(boutique_id,titre,prix_fcfa,moderation,offre) values($1,'Salon',250000,'publie',$2)",
  [shop.id, setOffer],
);
await db.exec("set role authenticated");
async function move(part, action, qty, revision) {
  const q = await db.query(
    "update articles set journal=journal || $1::jsonb where titre='Salon' and revision=$2 returning disponibilite",
    [JSON.stringify([{ part, action, qty }]), revision],
  );
  return q.rows[0]?.disponibilite;
}
if ((await move(2, 0, 1, 0)) !== "Disponible") throw Error("partial");
if ((await move(0, 1, 1, 0)) !== undefined) throw Error("revision");
async function deny(part, action, qty, revision) {
  try {
    await move(part, action, qty, revision);
  } catch (e) {
    if (e.code === "P0001") return;
    throw e;
  }
  throw Error("oversell");
}
await deny(0, 1, 1, 1);
await move(2, 2, 1, 1);
if ((await move(0, 0, 1, 2)) !== "Réservé") throw Error("reservation");
await deny(1, 1, 1, 3);
if ((await move(0, 3, 1, 3)) !== "Vendu") throw Error("sold");
await deny(2, 1, 1, 4);
console.log("Shared inventory OK");

console.log("RLS OK");
await db.exec("reset role");
await db.exec(
  fs.readFileSync("supabase/migrations/202612170005_import.sql", "utf8"),
);
await db.exec("update articles set reference='TAB01' where titre in ('A','B')");
try {
  await db.exec("update articles set reference='TAB01' where titre='Salon'");
  throw Error("duplicate accepted");
} catch (e) {
  if (e.code !== "23505") throw e;
}
console.log("References OK");
await db.close();
