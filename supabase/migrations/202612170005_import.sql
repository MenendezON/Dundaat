begin;
alter table public.articles add column reference text
 check (reference ~ '^[A-Z0-9][A-Z0-9-]{0,39}$');
create unique index articles_reference_unique on public.articles(boutique_id,reference) where reference is not null;
grant insert(reference) on public.articles to authenticated;
commit;
