begin;
create table public.suivi_boutique(
 boutique_id uuid primary key references public.boutiques on delete cascade,
 demande text, logo text, couverture text);
create table public.historique_boutique(
 boutique_id uuid, date_action timestamptz default now(), auteur uuid, courriel text, action text, detail text);
alter table public.suivi_boutique enable row level security;
alter table public.historique_boutique enable row level security;
revoke all on public.suivi_boutique,public.historique_boutique from public,anon,authenticated;
create index historique_recent on public.historique_boutique(boutique_id,date_action desc);
create function public.visuels_boutique(adresse text) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('logo',s.logo,'couverture',s.couverture)
 from public.suivi_boutique s join public.boutiques b on b.id=s.boutique_id where b.active and b.slug=adresse
$$;
grant execute on function public.visuels_boutique(text) to authenticated,anon,service_role;
alter policy lecture_stats on public.evenements using (public.est_admin() or exists(select from public.articles a join public.membres m on m.boutique_id=a.boutique_id where a.id=article_id and m.user_id=auth.uid() and m.actif and m.role='gerant'));
create function public.gere_boutique(cible uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.membres m join public.boutiques b on b.id=m.boutique_id
 where b.id=cible and b.active and m.user_id=auth.uid() and m.actif and m.role='gerant')
$$;
create function public.annuaire(cible uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not (coalesce(public.est_admin(),false) or public.gere_boutique(cible)) then raise exception 'Accès refusé'; end if;
 return coalesce((select jsonb_agg(to_jsonb(b)||jsonb_build_object(
 'demande',s.demande,'historique', (select jsonb_agg(h) from (select date_action,courriel,action,detail from public.historique_boutique where boutique_id=b.id order by date_action desc limit 30) h),
 'equipe',coalesce((select jsonb_agg(jsonb_build_object('email',u.email,'role',m.role,'actif',m.actif,'attente',u.last_sign_in_at is null) order by u.email)
 from public.membres m join auth.users u on u.id=m.user_id where m.boutique_id=b.id and u.email is not null),'[]'::jsonb)) order by b.nom)
 from public.boutiques b left join public.suivi_boutique s on s.boutique_id=b.id where cible is null or b.id=cible),'[]'::jsonb);
end $$;
create or replace function public.partenaires() returns jsonb language sql stable security definer set search_path='' as $$ select public.annuaire(null) $$;
revoke all on function public.annuaire(uuid),public.gere_boutique(uuid) from public,anon;
grant execute on function public.annuaire(uuid),public.gere_boutique(uuid) to authenticated;
create or replace function public.gerer_partenaire(cible uuid, attendu integer, operation text, fiche jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare utilisateur uuid; n text:=trim(fiche->>'nom'); tel text:=fiche->>'telephone'; wa text:=fiche->>'whatsapp';
isadmin boolean:=coalesce(public.est_admin(),false); ancien text; libelle text:=operation;
begin
 if not isadmin and (not public.gere_boutique(cible) or operation not in ('fiche','acces','logo','couverture')) then raise exception 'Accès refusé'; end if;
 if cible is null then
  if operation is distinct from 'fiche' then raise exception 'Action invalide'; end if;
  insert into public.boutiques(nom,slug) values(n,'boutique-'||gen_random_uuid()::text) returning id into cible;
 else
  update public.boutiques set version=version+1 where id=cible and version=attendu;
  if not found then raise exception 'Conflit'; end if;
 end if;
 if not isadmin and not public.gere_boutique(cible) then raise exception 'Accès refusé'; end if;
 insert into public.suivi_boutique(boutique_id) values(cible) on conflict do nothing;
 select nom into ancien from public.boutiques where id=cible;
 case operation
 when 'supprimer' then
  if exists(select from public.boutiques where id=cible and (active or nom is distinct from fiche->>'confirmation')) or exists(select from public.articles where boutique_id=cible) then raise exception 'Non vide'; end if;
  delete from public.boutiques where id=cible;
 when 'approuver','refuser' then
  if operation='approuver' then
   update public.boutiques set nom=(select demande from public.suivi_boutique where boutique_id=cible) where id=cible;
  end if;
  update public.suivi_boutique set demande=null where boutique_id=cible;
 when 'logo','couverture' then
  if length(fiche->>'image')>280000 or (fiche->>'image') !~ '^UklGR[A-Za-z0-9+/=]+$' then raise exception 'Image invalide'; end if;
  if operation='logo' then update public.suivi_boutique set logo=fiche->>'image' where boutique_id=cible;
  else update public.suivi_boutique set couverture=fiche->>'image' where boutique_id=cible; end if;
 when 'fiche' then
  if exists(select from unnest(array[n,fiche->>'quartier',fiche->>'repere',fiche->>'horaires']) x where coalesce(length(trim(x)),0) not between 1 and 150)
   or coalesce(tel,'') !~ '^\+221 7[0-9] [0-9]{3} [0-9]{2} [0-9]{2}$'
   or coalesce(wa,'') !~ '^\+221 7[0-9] [0-9]{3} [0-9]{2} [0-9]{2}$'
   or not coalesce((fiche->>'latitude')::numeric between -90 and 90 and (fiche->>'longitude')::numeric between -180 and 180,false)
   then raise exception 'Coordonnées invalides'; end if;
  if ancien<>n then
   update public.suivi_boutique set demande=case when not isadmin then n end where boutique_id=cible;
   if not isadmin then n:=ancien; libelle:='fiche et demande de changement de nom'; end if;
  end if;
  update public.boutiques set nom=n,quartier=trim(fiche->>'quartier'),repere=trim(fiche->>'repere'),horaires=trim(fiche->>'horaires'),
   telephone=tel,whatsapp=wa,latitude=(fiche->>'latitude')::numeric,longitude=(fiche->>'longitude')::numeric where id=cible;
 when 'statut' then
  update public.boutiques set active=not active where id=cible;
 when 'acces' then
  if not isadmin and (fiche->>'role' is distinct from 'editeur' or exists(select from public.membres m join auth.users u on u.id=m.user_id where m.boutique_id=cible and m.role='gerant' and lower(u.email)=lower(trim(fiche->>'email')))) then raise exception 'Accès refusé'; end if;
  select id into strict utilisateur from auth.users where lower(email)=lower(trim(fiche->>'email'));
  insert into public.membres(user_id,boutique_id,role,actif) values(utilisateur,cible,fiche->>'role',(fiche->>'actif')::boolean)
  on conflict(user_id,boutique_id) do update set role=excluded.role,actif=excluded.actif;
 else raise exception 'Action invalide';
 end case;
 insert into public.historique_boutique(boutique_id,auteur,courriel,action,detail)
 values(cible,auth.uid(),(select email from auth.users where id=auth.uid()),libelle,case when operation='acces' then concat(fiche->>'email',' · ',fiche->>'role',case when (fiche->>'actif')::boolean then ' · autorisé' else ' · suspendu' end) else coalesce(fiche->>'nom',ancien) end);
 return cible;
end $$;
revoke all on function public.partenaires(),public.gerer_partenaire(uuid,integer,text,jsonb) from public,anon;
grant execute on function public.partenaires(),public.gerer_partenaire(uuid,integer,text,jsonb) to authenticated;
commit;

