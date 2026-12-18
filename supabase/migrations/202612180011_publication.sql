create or replace function public.catalogue() returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'version',(select version from public.version_catalogue),
 'shops',coalesce((select jsonb_agg(jsonb_build_object('slug',slug,'name',nom,'phone',telephone,'whatsapp',whatsapp,'hours',coalesce(horaires,''),'area',coalesce(quartier,''),'landmark',coalesce(repere,''),'pin',case when latitude is null or longitude is null then '[]'::jsonb else jsonb_build_array(latitude,longitude) end) order by nom,id) from public.boutiques where active),'[]'::jsonb),
 'items',coalesce((select jsonb_agg(jsonb_build_object('id',a.numero,'publishedAt',coalesce(a.traite_le,a.created_at),'title',a.titre,'type',coalesce(a.categorie,''),'slug',b.slug,'price',a.prix_fcfa,'size',coalesce(a.dimensions_cm,''),'state',coalesce(a.etat,''),'note',concat_ws(' · ',nullif(a.description,''),a.defauts),'status',a.disponibilite,'count',cardinality(a.photos),'sale',a.offre,'moves',(select coalesce(jsonb_agg(jsonb_build_object('part',m->'part','action',m->'action','qty',m->'qty') order by n),'[]'::jsonb) from jsonb_array_elements(a.journal) with ordinality j(m,n))) order by coalesce(a.traite_le,a.created_at) desc,a.numero desc)
 from public.articles a join public.boutiques b on b.id=a.boutique_id
 where a.moderation='publie' and b.active and cardinality(a.photos)>0),'[]'::jsonb))
$$;
