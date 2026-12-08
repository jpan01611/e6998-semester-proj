create index if not exists lol_report_navigation_mapping_idx
  on public.study_caption_navigation_events (study_caption_mapping_id);

create or replace function public.lol_report_study_events(
  report_study_id bigint,
  include_navigation boolean
)
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with mappings as (
    select id from public.study_caption_mappings where study_id = report_study_id
  ),
  navigation as (
    select n.profile_id, n.study_caption_mapping_id, n.time_to_next_caption_ms,
      n.input_method, n.session_id, n.created_datetime_utc
    from mappings m join public.study_caption_navigation_events n
      on n.study_caption_mapping_id = m.id
    where include_navigation
  ),
  votes as (
    select v.id, v.caption_id, v.profile_id, v.study_caption_mapping_id, v.vote_value,
      v.time_to_vote_ms, v.input_method, v.session_id, v.created_datetime_utc
    from mappings m join public.study_caption_vote_events v
      on v.study_caption_mapping_id = m.id
  )
  select jsonb_build_object(
    'navigation', coalesce((select jsonb_agg(navigation) from navigation), '[]'::jsonb),
    'votes', coalesce((select jsonb_agg(votes order by created_datetime_utc, id) from votes), '[]'::jsonb)
  );
$$;

create or replace function public.lol_report_study_overview(
  report_study_ids bigint[],
  include_navigation boolean
)
returns table (
  study_id bigint, mapping_count bigint, caption_count bigint,
  navigation_count bigint, vote_count bigint, upvotes bigint, participant_count bigint
)
language sql stable security invoker set search_path = ''
as $$
  with mappings as (
    select id, study_id, caption_id
    from public.study_caption_mappings where study_id = any(report_study_ids)
  ),
  captions as (
    select study_id, count(*) as mapping_count, count(distinct caption_id) as caption_count
    from mappings group by study_id
  ),
  votes as (
    select m.study_id, v.profile_id, v.vote_value
    from mappings m join public.study_caption_vote_events v on v.study_caption_mapping_id = m.id
  ),
  vote_totals as (
    select study_id, count(*) as votes,
      count(*) filter (where vote_value in ('funny', 'very funny')) as upvotes
    from votes group by study_id
  ),
  navigation as (
    select m.study_id, n.profile_id
    from mappings m join public.study_caption_navigation_events n on n.study_caption_mapping_id = m.id
    where include_navigation
  ),
  navigation_totals as (
    select study_id, count(*) as events from navigation group by study_id
  ),
  participants as (
    select study_id, count(*) as participants
    from (
      select study_id, profile_id from navigation
      union
      select study_id, profile_id from votes where include_navigation
    ) activity
    group by study_id
  )
  select s.id::bigint, coalesce(c.mapping_count, 0), coalesce(c.caption_count, 0),
    coalesce(n.events, 0), coalesce(v.votes, 0), coalesce(v.upvotes, 0), coalesce(p.participants, 0)
  from public.studies s
  left join captions c on c.study_id = s.id
  left join vote_totals v on v.study_id = s.id
  left join navigation_totals n on n.study_id = s.id
  left join participants p on p.study_id = s.id
  where s.id = any(report_study_ids);
$$;

revoke execute on function public.lol_report_study_events(bigint, boolean) from public, anon;
grant execute on function public.lol_report_study_events(bigint, boolean) to authenticated;
revoke execute on function public.lol_report_study_overview(bigint[], boolean) from public, anon;
grant execute on function public.lol_report_study_overview(bigint[], boolean) to authenticated;

create or replace function public.lol_report_active_studies(report_study_ids bigint[])
returns table (study_id bigint)
language sql stable security invoker set search_path = ''
as $$
  select s.id::bigint
  from public.studies s
  where s.id = any(report_study_ids)
    and exists (
      select 1
      from public.study_caption_mappings m
      join public.study_caption_vote_events v on v.study_caption_mapping_id = m.id
      where m.study_id = s.id
    );
$$;

revoke execute on function public.lol_report_active_studies(bigint[]) from public, anon;
grant execute on function public.lol_report_active_studies(bigint[]) to authenticated;
