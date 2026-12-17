begin;
create index evenements_date_article on public.evenements(created_at,article_id);
create function public.statistiques(jours integer) returns jsonb
language plpgsql stable security definer set search_path='' set timezone='Africa/Dakar' as $$
declare debut date:=current_date-jours+1;
begin
 if not public.est_admin() then raise exception 'Accès refusé'; end if;
 if jours is null or jours not in (7,30,90) then raise exception 'Période invalide'; end if;
 return (
 with trafic as (
 select article_id,created_at::date jour,count(*) filter(where type='vue') vues,
 count(*) filter(where type='clic_whatsapp') clics
 from public.evenements where created_at>=debut and created_at<=now() group by 1,2
 ), serie as (
 select debut+i jour,coalesce(sum(vues),0) vues,coalesce(sum(clics),0) clics
 from generate_series(0,jours-1) i left join trafic on jour=debut+i group by 1
 ), scores as (
 select a.id,a.titre,a.boutique_id,b.nom,sum(t.vues) vues,sum(t.clics) clics
 from trafic t join public.articles a on t.article_id=a.id join public.boutiques b on b.id=a.boutique_id group by a.id,b.nom
 ), articles_top as (
 select titre label,nom boutique,vues,clics from scores where vues>0 order by vues desc,clics desc,id limit 5
 ), boutiques_top as (
 select nom label,sum(vues) vues,sum(clics) clics from scores group by boutique_id,nom having sum(vues)>0 order by 2 desc,3 desc,boutique_id limit 5
 )
 select jsonb_build_object(
 'actives',(select count(*) from public.boutiques where active),
 'attente',count(*) filter(where moderation='en_attente'),
 'disponibles',count(*) filter(where moderation='publie' and disponibilite='Disponible'),
 'reserves',count(*) filter(where moderation='publie' and disponibilite='Réservé'),
 'vendus',count(*) filter(where moderation='publie' and disponibilite='Vendu'),
 'serie',(select jsonb_agg(serie order by jour) from serie),
 'articles',coalesce((select jsonb_agg(articles_top) from articles_top),'[]'::jsonb),
 'boutiques',coalesce((select jsonb_agg(boutiques_top) from boutiques_top),'[]'::jsonb))
 from public.articles);
end $$;
revoke all on function public.statistiques(integer) from public,anon;
grant execute on function public.statistiques(integer) to authenticated;
commit;
