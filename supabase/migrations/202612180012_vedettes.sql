begin;
create table public.vedettes(numero bigint primary key references public.articles(numero) on delete cascade, fin timestamptz not null, sponsor boolean not null);
alter table public.vedettes enable row level security;
revoke all on public.vedettes from public,anon,authenticated;
grant select on public.vedettes to service_role;
create trigger maj_vedettes after insert or update or delete on public.vedettes for each statement execute function public.actualiser_catalogue();
create function public.vedette(cible bigint,jours integer,payant boolean) returns void language plpgsql security definer set search_path='' as $$
begin
if public.est_admin() is not true then raise exception 'Accès refusé'; end if;
if jours=0 then delete from public.vedettes where numero=cible; return; end if;
if jours not between 1 and 30 or not exists(select from public.articles a join public.boutiques b on b.id=a.boutique_id where a.numero=cible and b.active and a.moderation='publie' and a.disponibilite='Disponible' and cardinality(a.photos)>0) then raise exception 'Article indisponible'; end if;
insert into public.vedettes values(cible,now()+jours*interval '24 hours',payant) on conflict(numero) do update set fin=excluded.fin,sponsor=excluded.sponsor;
end $$;
revoke all on function public.vedette(bigint,integer,boolean) from public,anon;
grant execute on function public.vedette(bigint,integer,boolean) to authenticated;
commit;
