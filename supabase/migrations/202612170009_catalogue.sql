begin;
alter table public.articles add column numero bigint generated always as identity (start with 10001) unique;
create table public.version_catalogue (singleton boolean primary key check(singleton), version uuid not null);
insert into public.version_catalogue values(true,gen_random_uuid());
alter table public.version_catalogue enable row level security;
revoke all on public.version_catalogue from public,anon,authenticated;
grant select on public.version_catalogue to service_role;
create function public.actualiser_catalogue() returns trigger language plpgsql security definer set search_path='' as $$
begin
 update public.version_catalogue set version=gen_random_uuid() where singleton;
 return null;
end $$;
revoke all on function public.actualiser_catalogue() from public,anon,authenticated;
create trigger maj_catalogue after insert or delete or update on public.articles for each statement execute function public.actualiser_catalogue();
create trigger maj_boutiques after insert or delete or update on public.boutiques for each statement execute function public.actualiser_catalogue();

-- These routines are callable only by the server. No storage paths in catalogue responses.
create function public.catalogue() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'version',(select version from public.version_catalogue),
 'shops',coalesce((select jsonb_agg(jsonb_build_object('slug',slug,'name',nom,'phone',telephone,'whatsapp',whatsapp,'hours',coalesce(horaires,''),'area',coalesce(quartier,''),'landmark',coalesce(repere,''),'pin',case when latitude is null or longitude is null then '[]'::jsonb else jsonb_build_array(latitude,longitude) end) order by nom,id) from public.boutiques where active),'[]'::jsonb),
 'items',coalesce((select jsonb_agg(jsonb_build_object('id',a.numero,'title',a.titre,'type',coalesce(a.categorie,''),'slug',b.slug,'price',a.prix_fcfa,'size',coalesce(a.dimensions_cm,''),'state',coalesce(a.etat,''),'note',concat_ws(' · ',nullif(a.description,''),a.defauts),'status',a.disponibilite,'count',cardinality(a.photos),'sale',a.offre,'moves',(select coalesce(jsonb_agg(jsonb_build_object('part',m->'part','action',m->'action','qty',m->'qty') order by n),'[]'::jsonb) from jsonb_array_elements(a.journal) with ordinality j(m,n))) order by coalesce(a.traite_le,a.created_at) desc,a.numero desc)
 from public.articles a join public.boutiques b on b.id=a.boutique_id
 where a.moderation='publie' and b.active and cardinality(a.photos)>0),'[]'::jsonb))
$$;
create function public.photo_catalogue(cible bigint, position_photo integer) returns text language sql stable security definer set search_path='' as $$
 select a.photos[position_photo+1] from public.articles a join public.boutiques b on b.id=a.boutique_id
 where a.numero=cible and a.moderation='publie' and b.active and position_photo between 0 and 4
 and a.photos[position_photo+1] like b.id::text||'/%/'||a.id::text||'/%'
$$;
create function public.compter(cible bigint, action text) returns void language sql security definer set search_path='' as $$
 insert into public.evenements(article_id,type)
 select a.id,action from public.articles a join public.boutiques b on b.id=a.boutique_id
 where a.numero=cible and a.moderation='publie' and b.active and cardinality(a.photos)>0 and
 (action='vue' or (action='clic_whatsapp' and b.whatsapp is not null and a.disponibilite in ('Disponible','Réservé')))
$$;
revoke all on function public.catalogue(),public.photo_catalogue(bigint,integer),public.compter(bigint,text) from public,anon,authenticated;
grant execute on function public.catalogue(),public.photo_catalogue(bigint,integer),public.compter(bigint,text) to service_role;
-- Only an opaque version token is broadcast, never inventory or memberships.
grant select on public.version_catalogue to anon,authenticated;
create policy version_publique on public.version_catalogue for select to anon,authenticated using (true);
do $$
begin
 if exists(select from pg_publication where pubname='supabase_realtime' and not puballtables)
 and not exists(select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='version_catalogue') then
  execute 'alter publication supabase_realtime add table public.version_catalogue';
 end if;
end $$;
commit;
