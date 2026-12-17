begin;
alter table public.articles
 add column categorie text,
 add column etat text,
 add column dimensions_cm text,
 add column description text,
 add column defauts text,
 add column photos text[] not null default '{}';

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
 values ('arrivages','arrivages',false,600000,array['image/webp']);

create policy depot_photo on storage.objects for insert to authenticated
 with check(bucket_id='arrivages' and split_part(name,'/',2)=(select auth.uid())::text
 and split_part(name,'/',1) in (select boutique_id::text from public.membres));
create policy lecture_photo on storage.objects for select to authenticated
 using(bucket_id='arrivages' and split_part(name,'/',1) in (select boutique_id::text from public.membres));

create function public.photos_valides(shop uuid, article uuid, paths text[]) returns boolean
 language sql stable security invoker set search_path='' as $$
 select cardinality(paths) between 1 and 5 and
 (select count(*) from storage.objects o where o.bucket_id='arrivages'
 and o.name=any(paths) and o.name like shop::text||'/'||auth.uid()::text||'/'||article::text||'/%')=cardinality(paths);
$$;
revoke all on function public.photos_valides(uuid,uuid,text[]) from public;
grant execute on function public.photos_valides(uuid,uuid,text[]) to authenticated;
grant insert(id,boutique_id,titre,prix_fcfa,categorie,etat,dimensions_cm,description,defauts,photos,moderation) on public.articles to authenticated;
create policy soumettre on public.articles for insert to authenticated with check (
 moderation='en_attente' and boutique_id in(select boutique_id from public.membres)
 and length(trim(titre)) between 2 and 90
 and categorie in ('Salon','Chambre','Cuisine','Bureau','Rangement','Miroirs','Luminaires','Tableaux','Tapis','Vaisselle','Objets')
 and etat in ('Comme neuf','Très bon','Bon','À rénover')
 and length(trim(dimensions_cm)) between 1 and 60
 and length(trim(defauts)) between 1 and 500 and length(description)<=800
 and public.photos_valides(boutique_id,id,photos)
);
commit;
