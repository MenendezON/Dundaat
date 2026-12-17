begin;
create table public.boutiques (
 id uuid primary key default gen_random_uuid(),
 nom text not null check (length(trim(nom)) > 0),
 slug text not null unique,
 active boolean not null default false
);
create table public.membres (
 user_id uuid not null references auth.users(id) on delete cascade,
 boutique_id uuid not null references public.boutiques(id) on delete cascade,
 role text not null check (role in ('gerant','editeur')),
 actif boolean not null default false,
 primary key(user_id,boutique_id)
);
create index membres_boutique_idx on public.membres(boutique_id);
alter table public.boutiques enable row level security;
alter table public.membres enable row level security;
revoke all on public.boutiques,public.membres from public,anon,authenticated;
grant select on public.boutiques,public.membres to authenticated;
create policy boutiques_actives on public.boutiques for select to authenticated
 using (active);
create policy mes_acces on public.membres for select to authenticated
 using (user_id = (select auth.uid()) and actif and exists (
 select 1 from public.boutiques b where b.id=boutique_id and b.active
 ));
commit;
