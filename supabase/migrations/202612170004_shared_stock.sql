begin;
alter table public.articles add column offre jsonb,
 add column journal jsonb not null default '[]',
 add column revision integer not null default 0;
grant insert(offre),update(journal) on public.articles to authenticated;
alter table public.articles drop constraint articles_disponibilite_check;
alter table public.articles add constraint articles_disponibilite_check check(disponibilite in ('Disponible','Vendu','Réservé','Sous le minimum'));

-- Les compteurs sont recalculés sur la ligne verrouillée par UPDATE.
create function public.controler_stock() returns trigger language plpgsql
security invoker set search_path='' as $$
declare
 o jsonb:=new.offre; m jsonb; p jsonb;
 nb int; seuil int; k int; n int; a int; q int; i int;
 libres int; restants int; r int[]:=array_fill(0,array[13]); v int[]:=array_fill(0,array[13]);
begin
 if o->>'mode'='single' and o <> '{"mode":"single","min":1,"count":1,"pack":0,"packPrice":0,"parts":[]}'::jsonb then raise exception 'piece unique invalide'; end if;
 if o is null or o->>'mode'='single' then
  if new.journal<>'[]'::jsonb then raise exception 'journal invalide'; end if;
  return new;
 end if;
 if not(o ?& array['mode','count','min','parts','pack','packPrice']) or o->>'mode' is null
 or o->>'mode' not in ('multi','lot','set') or jsonb_typeof(o->'parts')<>'array'
 or not(coalesce(o->>'count','') ~ '^[1-9][0-9]{0,3}$' and coalesce(o->>'min','') ~ '^[1-9][0-9]{0,3}$')
 then raise exception 'offre invalide';end if;
 nb:=(o->>'count')::int;seuil:=(o->>'min')::int;k:=jsonb_array_length(o->'parts');
 if seuil>nb or (o->>'mode'<>'multi' and seuil<>1) or
 (o->>'mode'='set' and k not between 2 and 12) or (o->>'mode'<>'set' and k<>0)
 then raise exception 'composition invalide';end if;
 if exists(select 1 from jsonb_each(o) t where key in ('count','min','pack','packPrice') and jsonb_typeof(value)<>'number') then raise exception 'type invalide';end if;
 if (o->>'pack')::int<>0 or (o->>'packPrice')::int<>0 then
  if o->>'mode'<>'multi' or (o->>'pack')::int not between greatest(2,seuil) and nb
   or (o->>'packPrice')::int not between 1 and 999999999
   or (o->>'packPrice')::bigint >= (o->>'pack')::bigint*new.prix_fcfa then raise exception 'tarif invalide';end if;
 end if;
 if (select count(distinct lower(trim(value->>'name'))) from jsonb_array_elements(o->'parts'))<>k then raise exception 'doublon';end if;
 for p in select value from jsonb_array_elements(o->'parts') loop
  if jsonb_typeof(p->'name') is distinct from 'string' or length(trim(p->>'name')) not between 1 and 60
   or jsonb_typeof(p->'qty') is distinct from 'number' or jsonb_typeof(p->'price') is distinct from 'number'
   or (p->>'qty')::int not between 1 and 99 or (p->>'price')::int not between 1 and 999999999 then raise exception 'element invalide';end if;
 end loop;
 if tg_op='INSERT' then return new; end if;
 if new.journal=old.journal then
  if new.disponibilite<>old.disponibilite then raise exception 'mouvement requis';end if;
  return new;
 end if;
 if jsonb_array_length(new.journal)<>old.revision+1 or new.journal - (-1) <>old.journal then raise exception 'historique immuable';end if;
 m:=new.journal->-1;
 if jsonb_typeof(m->'part') is distinct from 'number' or jsonb_typeof(m->'action') is distinct from 'number' or jsonb_typeof(m->'qty') is distinct from 'number' then raise exception 'mouvement invalide';end if;
 new.revision:=old.revision+1;
 new.journal:=jsonb_set(new.journal,'{-1}',(new.journal->-1)||jsonb_build_object('at',clock_timestamp(),'actor',auth.uid()));
 for m in select value from jsonb_array_elements(new.journal) loop
 i:=(m->>'part')::int+1;n:=(m->>'qty')::int;a:=(m->>'action')::int;
 if i is null or n is null or a is null or i not between 1 and k+1 or n not between 1 and 999999 or a not between 0 and 4 then raise exception 'mouvement invalide';end if;
 if i=1 and a in (0,1) and n<seuil then raise exception 'minimum'; end if;
 r[i]:=r[i]+n*(array[1,0,-1,-1,0])[a+1];
 v[i]:=v[i]+n*(array[0,1,0,1,-1])[a+1];
 if r[i]<0 or v[i]<0 then raise exception 'stock negatif';end if;
 end loop;
 libres:=nb-r[1]-v[1];
 if libres<0 then raise exception 'stock insuffisant';end if;
 if k>0 then
 restants:=0;
 for i in 2..k+1 loop
 p:=o->'parts'->(i-2);q:=(p->>'qty')::int;
 if q is null or q not between 1 and 99 or libres*q<r[i]+v[i] then raise exception 'element indisponible';end if;
 restants:=restants+libres*q-r[i]-v[i];
 end loop;
 libres:=restants;
 end if;
 new.disponibilite:=case when libres>=seuil then 'Disponible' when 0<any(r) then 'Réservé' when libres>0 then 'Sous le minimum' else 'Vendu' end;
 return new;
end $$;
create trigger stock_partage before insert or update on public.articles
for each row execute function public.controler_stock();
create or replace view public.inventaire with (security_invoker=true) as
 select a.id,a.boutique_id,a.titre,a.prix_fcfa,a.disponibilite,a.created_at,
 count(*) filter(where e.type='vue') as vues,
 count(*) filter(where e.type='clic_whatsapp') as clics,a.offre,a.journal,a.revision
 from public.articles a left join public.evenements e on e.article_id=a.id
 and e.created_at>=now()-interval '7 days'
 where a.moderation='publie' group by a.id;
commit;
