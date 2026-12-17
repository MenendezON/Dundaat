begin;
create table public.articles (
 id uuid primary key default gen_random_uuid(),
 boutique_id uuid not null references public.boutiques(id),
 titre text not null check (length(trim(titre))>0),
 prix_fcfa integer not null check(prix_fcfa>0),
 disponibilite text not null default 'Disponible' check(disponibilite in ('Disponible','Réservé','Vendu')),
 moderation text not null default 'brouillon' check(moderation in ('brouillon','en_attente','publie','refuse')),
 created_at timestamptz not null default now()
);
create index articles_inventaire on public.articles(boutique_id,moderation,created_at desc,id);
create table public.evenements (
 id bigint generated always as identity primary key,
 article_id uuid not null references public.articles(id) on delete cascade,
 type text not null check(type in ('vue','clic_whatsapp')),
 created_at timestamptz not null default now()
);
create index evenements_article_date on public.evenements(article_id,created_at);
alter table public.articles enable row level security;
alter table public.evenements enable row level security;
revoke all on public.articles,public.evenements from public,anon,authenticated;
grant select on public.articles,public.evenements to authenticated;
grant update(disponibilite) on public.articles to authenticated;
create policy lecture_stock on public.articles for select to authenticated
 using (boutique_id in (select m.boutique_id from public.membres m where m.user_id=(select auth.uid())));
create policy gerer_stock on public.articles for update to authenticated
 using (moderation='publie' and boutique_id in (select m.boutique_id from public.membres m where m.user_id=(select auth.uid())))
 with check (moderation='publie' and boutique_id in (select m.boutique_id from public.membres m where m.user_id=(select auth.uid())));
create policy lecture_stats on public.evenements for select to authenticated
 using (exists(select 1 from public.articles a where a.id=article_id));
create view public.inventaire with (security_invoker=true) as
 select a.id,a.boutique_id,a.titre,a.prix_fcfa,a.disponibilite,a.created_at,
 count(*) filter(where e.type='vue') as vues,
 count(*) filter(where e.type='clic_whatsapp') as clics
 from public.articles a left join public.evenements e on e.article_id=a.id
 and e.created_at>=now()-interval '7 days'
 where a.moderation='publie' group by a.id;
revoke all on public.inventaire from public,anon,authenticated;
grant select on public.inventaire to authenticated;
commit;
