begin;
create function public.est_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users where id=auth.uid() and raw_app_meta_data->>'dundaat_role'='admin')
$$;
revoke all on function public.est_admin() from public,anon;
grant execute on function public.est_admin() to authenticated;
alter table public.articles add column motif text, add column traite_le timestamptz, add column traite_par uuid;
create policy file_admin on public.articles for select to authenticated using ((select public.est_admin()));
create policy enseignes_admin on public.boutiques for select to authenticated using ((select public.est_admin()));
create policy images_admin on storage.objects for select to authenticated using (bucket_id='arrivages' and (select public.est_admin()));
create function public.moderer(cible uuid, accepter boolean, raison text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not public.est_admin() or accepter is null then raise exception 'Accès refusé'; end if;
 if not accepter and (coalesce(length(trim(raison)),0) not between 5 and 500 or raison !~ '[^[:space:]]') then raise exception 'Motif requis'; end if;
 update public.articles a set moderation=case when accepter then 'publie' else 'refuse' end,
 motif=case when not accepter then trim(raison) end, traite_le=now(),traite_par=auth.uid()
 where a.id=cible and a.moderation='en_attente' and (not accepter or
 (cardinality(a.photos)>0 and exists(select 1 from public.boutiques b where b.id=a.boutique_id and b.active)));
 return found;
end $$;
revoke all on function public.moderer(uuid,boolean,text) from public,anon;
grant execute on function public.moderer(uuid,boolean,text) to authenticated;
commit;
