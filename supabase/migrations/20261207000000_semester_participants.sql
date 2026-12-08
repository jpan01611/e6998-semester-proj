create index if not exists lol_report_studies_semester_idx
  on public.studies ((coalesce(start_datetime_utc, created_datetime_utc)), id);

create or replace function public.lol_report_semester_participants(
  semester_start timestamptz, semester_end timestamptz
)
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with semester_studies as (
    select id, slug, description, coalesce(start_datetime_utc, created_datetime_utc) as study_date
    from public.studies
    where coalesce(start_datetime_utc, created_datetime_utc) >= semester_start
      and coalesce(start_datetime_utc, created_datetime_utc) < semester_end
  ), mappings as (
    select m.id, m.study_id from public.study_caption_mappings m join semester_studies s on s.id = m.study_id
  ), votes as (
    select m.study_id, m.id as mapping_id, v.profile_id, v.session_id, v.time_to_vote_ms
    from mappings m join public.study_caption_vote_events v on v.study_caption_mapping_id = m.id
  ), vote_sessions as (
    select distinct mapping_id, profile_id, session_id from votes
  ), navigation as (
    select m.study_id, m.id as mapping_id, n.profile_id, n.time_to_next_caption_ms,
      v.mapping_id is not null as liked
    from mappings m join public.study_caption_navigation_events n on n.study_caption_mapping_id = m.id
    left join vote_sessions v on v.mapping_id = m.id and v.profile_id = n.profile_id
      and v.session_id is not distinct from n.session_id
  ), navigation_metrics as (
    select study_id, profile_id, count(distinct mapping_id) as seen,
      count(distinct mapping_id) filter (where liked) as liked,
      percentile_cont(0.5) within group (order by time_to_next_caption_ms::double precision)
        filter (where time_to_next_caption_ms >= 0) as median_next_ms
    from navigation group by study_id, profile_id
  ), vote_metrics as (
    select study_id, profile_id,
      percentile_cont(0.5) within group (order by time_to_vote_ms::double precision)
        filter (where time_to_vote_ms >= 0) as median_like_ms
    from votes group by study_id, profile_id
  ), participants as (
    select profile_id, jsonb_agg(jsonb_build_object(
      'study_id', study_id, 'seen', coalesce(n.seen, 0), 'liked', coalesce(n.liked, 0),
      'median_next_ms', n.median_next_ms, 'median_like_ms', v.median_like_ms
    )) as activity
    from navigation_metrics n full join vote_metrics v using (study_id, profile_id)
    group by profile_id
  )
  select jsonb_build_object(
    'studies', coalesce((select jsonb_agg(to_jsonb(s) order by s.study_date, s.id) from semester_studies s), '[]'::jsonb),
    'participants', coalesce((select jsonb_agg(jsonb_build_object(
      'profile_id', p.profile_id, 'first_name', profile.first_name, 'last_name', profile.last_name,
      'email', profile.email, 'undergraduate_status', to_jsonb(profile) -> 'undergraduate_status',
      'activity', p.activity
    )) from participants p left join public.profiles profile on profile.id = p.profile_id), '[]'::jsonb)
  );
$$;

revoke execute on function public.lol_report_semester_participants(timestamptz, timestamptz) from public, anon;
grant execute on function public.lol_report_semester_participants(timestamptz, timestamptz) to authenticated;
