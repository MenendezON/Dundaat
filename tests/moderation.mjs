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
await db.exec(
  "reset role;alter table auth.users add column raw_app_meta_data jsonb default '{}'",
);
await db.exec(
  fs.readFileSync("supabase/migrations/202612170006_moderation.sql", "utf8"),
);
await db.exec("set role authenticated");
async function moderate(ok, reason) {
  return (
    await db.query("select public.moderer($1,$2,$3) as ok", [id, ok, reason])
  ).rows[0].ok;
}
async function blocked(ok, reason) {
  try {
    await moderate(ok, reason);
  } catch (e) {
    if (e.code === "P0001") return;
    throw e;
  }
  throw Error("unexpected success");
}
await blocked(true, "");
await db.exec(
  `reset role;update auth.users set raw_app_meta_data='{"dundaat_role":"admin"}' where id=auth.uid();set role authenticated`,
);
await blocked(false, " ");
await db.exec("begin");
if (!(await moderate(false, "Photo floue"))) throw Error("reject");
if (await moderate(true, "")) throw Error("duplicate");
await db.exec("rollback");
if (!(await moderate(true, ""))) throw Error("approve");
console.log("Moderation OK");
await db.exec(
  "reset role;alter table auth.users add column email text;update auth.users set email='test@example.org' where id<>auth.uid()",
);
await db.exec(
  fs.readFileSync("supabase/migrations/202612170007_boutiques.sql", "utf8"),
);
await db.exec("set role authenticated");
const details = {
  nom: "Test",
  quartier: "Dakar",
  repere: "Marché",
  horaires: "9h",
  telephone: "+221 77 000 00 00",
  whatsapp: "+221 77 000 00 00",
  latitude: 14.7,
  longitude: -17.5,
};
async function edit(target, v, op, fields = {}) {
  return (
    await db.query("select public.gerer_partenaire($1,$2,$3,$4) id", [
      target,
      v,
      op,
      fields,
    ])
  ).rows[0].id;
}
const partner = await edit(null, 0, "fiche", details);
await edit(partner, 0, "acces", {
  email: "test@example.org",
  role: "gerant",
  actif: true,
});
await edit(partner, 1, "statut");
const directory = (await db.query("select public.partenaires() as d")).rows[0]
  .d;
if (
  !directory.find((s) => s.id === partner && s.active && s.equipe.length === 1)
)
  throw Error("directory");
const switchUser = (n) =>
  db.exec("set test.uid='00000000-0000-0000-0000-00000000000" + n + "'");
await switchUser(2);
const visible = async () =>
  (await db.query("select * from membres where boutique_id=$1", [partner])).rows
    .length;
if (!(await visible())) throw Error("grant");
for (const action of [
  () => edit(partner, 2, "statut"),
  () => db.query("select public.partenaires()"),
]) {
  try {
    await action();
    throw Error("not protected");
  } catch (e) {
    if (e.code !== "P0001") throw e;
  }
}
await switchUser(1);
await edit(partner, 2, "statut");
await switchUser(2);
if (await visible()) throw Error("suspension");
console.log("Partners OK");
await db.exec("reset role");
await db.exec(
  fs.readFileSync("supabase/migrations/202612170008_statistiques.sql", "utf8"),
);
await db.query(
  "insert into evenements(article_id,type,created_at) values ($1,'clic_whatsapp',now()),($1,'vue',now()-interval '8 days')",
  [id],
);
await db.exec("set role authenticated");
async function stats(n) {
  return (await db.query("select public.statistiques($1) s", [n])).rows[0].s;
}
try {
  await stats(7);
  throw Error("access");
} catch (e) {
  if (e.code !== "P0001") throw e;
}
await switchUser(1);
for (const n of [7, 30, 90]) {
  const s = await stats(n);
  if (
    s.serie.length !== n ||
    s.serie.at(-1).clics !== 1 ||
    s.serie.reduce((a, d) => a + d.vues, 0) !== (n === 7 ? 3 : 4) ||
    !s.articles.length ||
    !s.boutiques.length
  )
    throw Error(JSON.stringify(s));
}
console.log("Stats OK");
await db.exec("reset role;create role service_role bypassrls");
await db.exec(
  fs.readFileSync("supabase/migrations/202612170009_catalogue.sql", "utf8"),
);
await db.query(
  "update boutiques set whatsapp='+221 77 000 00 00' where id=$1",
  [shop.id],
);
await db.exec("set role anon");
try {
  await db.query("select public.catalogue()");
  throw Error("access");
} catch (e) {
  if (e.code !== "42501") throw e;
}
await db.exec("set role service_role");
async function catalog() {
  return (await db.query("select public.catalogue() c")).rows[0].c;
}
const before = await catalog();
const code = before.items.find((a) => a.title === "Bureau").id;
if (JSON.stringify(before).includes(path) || code < 10001)
  throw Error("projection");
const image = async () =>
  (await db.query("select public.photo_catalogue($1,0) p", [code])).rows[0].p;
if ((await image()) !== path) throw Error("photo");
const record = () =>
  db.query(
    "select public.compter($1,'vue'), public.compter($1,'clic_whatsapp')",
    [code],
  );
await record();
await db.exec("reset role");
const events = async () =>
  (
    await db.query(
      "select count(*)::int n from evenements where article_id=$1",
      [id],
    )
  ).rows[0].n;
const counted = await events();
if (counted !== 4) throw Error("count");
for (const status of ["Réservé", "Vendu"]) {
  await db.query("update articles set disponibilite=$2 where id=$1", [
    id,
    status,
  ]);
  const now = await catalog();
  if (
    now.version === before.version ||
    now.items.find((a) => a.id === code).status !== status
  )
    throw Error("sync");
}
await db.query("update boutiques set active=false where id=$1", [shop.id]);
await record();
if (
  (await events()) !== counted ||
  (await image()) ||
  (await catalog()).items.some((a) => a.id === code)
)
  throw Error("hidden");
await db.query("update boutiques set active=true where id=$1", [shop.id]);
await db.query("update articles set moderation='en_attente' where id=$1", [id]);
if ((await image()) || (await catalog()).items.some((a) => a.id === code))
  throw Error("pending");
if (!(await moderate(true, "")) || !(await image())) throw Error("publish");
console.log("Catalogue OK");
await db.close();
