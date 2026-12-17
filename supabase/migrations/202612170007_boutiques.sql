begin;
alter table public.boutiques add column quartier text, add column repere text,
 add column horaires text, add column telephone text, add column whatsapp text,
 add column latitude numeric, add column longitude numeric,
 add column version integer not null default 0;
create function public.partenaires() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.est_admin() then raise exception 'Accès refusé'; end if;
 return coalesce((select jsonb_agg(to_jsonb(b)||jsonb_build_object('equipe',
 coalesce((select jsonb_agg(jsonb_build_object('email',u.email,'role',m.role,'actif',m.actif) order by u.email)
 from public.membres m join auth.users u on u.id=m.user_id where m.boutique_id=b.id and u.email is not null),'[]'::jsonb)) order by b.nom)
 from public.boutiques b),'[]'::jsonb);
end $$;
create function public.gerer_partenaire(cible uuid, attendu integer, operation text, fiche jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare utilisateur uuid; n text:=trim(fiche->>'nom'); tel text:=fiche->>'telephone'; wa text:=fiche->>'whatsapp';
begin
 if not public.est_admin() then raise exception 'Accès refusé'; end if;
 if cible is null then
  if operation is distinct from 'fiche' then raise exception 'Action invalide'; end if;
  insert into public.boutiques(nom,slug) values(n,'boutique-'||gen_random_uuid()::text) returning id into cible;
 else
  update public.boutiques set version=version+1 where id=cible and version=attendu;
  if not found then raise exception 'Conflit'; end if;
 end if;
 case operation
 when 'fiche' then
  if exists(select from unnest(array[n,fiche->>'quartier',fiche->>'repere',fiche->>'horaires']) x where coalesce(length(trim(x)),0) not between 1 and 150)
   or coalesce(tel,'') !~ '^\+221 7[0-9] [0-9]{3} [0-9]{2} [0-9]{2}$'
   or coalesce(wa,'') !~ '^\+221 7[0-9] [0-9]{3} [0-9]{2} [0-9]{2}$'
   or not coalesce((fiche->>'latitude')::numeric between -90 and 90 and (fiche->>'longitude')::numeric between -180 and 180,false)
   then raise exception 'Coordonnées invalides'; end if;
  update public.boutiques set nom=n,quartier=trim(fiche->>'quartier'),repere=trim(fiche->>'repere'),horaires=trim(fiche->>'horaires'),
   telephone=tel,whatsapp=wa,latitude=(fiche->>'latitude')::numeric,longitude=(fiche->>'longitude')::numeric where id=cible;
 when 'statut' then
  update public.boutiques set active=not active where id=cible;
 when 'acces' then
  select id into strict utilisateur from auth.users where lower(email)=lower(trim(fiche->>'email'));
  insert into public.membres(user_id,boutique_id,role,actif) values(utilisateur,cible,fiche->>'role',(fiche->>'actif')::boolean)
  on conflict(user_id,boutique_id) do update set role=excluded.role,actif=excluded.actif;
 else raise exception 'Action invalide';
 end case;
 return cible;
end $$;
revoke all on function public.partenaires(),public.gerer_partenaire(uuid,integer,text,jsonb) from public,anon;
grant execute on function public.partenaires(),public.gerer_partenaire(uuid,integer,text,jsonb) to authenticated;
commit;
