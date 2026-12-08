create or replace function public.lol_report_participant_summary(
  report_study_id bigint,
  report_kind text,
  selected_profile_ids text[]
)
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with mappings as (
    select id, caption_id from public.study_caption_mappings where study_id = report_study_id
  ),
  votes as (
    select v.id, v.profile_id, v.caption_id, v.vote_value, v.time_to_vote_ms, v.created_datetime_utc
    from mappings m join public.study_caption_vote_events v on v.study_caption_mapping_id = m.id
  ),
  selected_votes as (
    select * from votes
    where report_kind <> 'selected' or profile_id::text = any(selected_profile_ids)
  ),
  gaps as (
    select profile_id, round(extract(epoch from (
      date_trunc('milliseconds', created_datetime_utc) -
      lag(date_trunc('milliseconds', created_datetime_utc)) over (
        partition by profile_id order by created_datetime_utc, id
      )
    )) / 60, 2) as minutes
    from votes where report_kind = 'timing' and created_datetime_utc is not null
  ),
  median_gaps as (
    select profile_id, percentile_cont(0.5) within group (order by minutes::double precision) as median_gap
    from gaps group by profile_id
  ),
  people as (
    select profile_id, count(*) as total_votes,
      count(*) filter (where vote_value in ('funny', 'very funny')) as upvotes,
      min(created_datetime_utc) as first_vote,
      max(created_datetime_utc) as last_vote,
      percentile_cont(0.5) within group (order by time_to_vote_ms::double precision)
        filter (where report_kind = 'selected' and time_to_vote_ms >= 0) as median_vote_ms
    from selected_votes
    where report_kind in ('upvote', 'selected') or
      (report_kind = 'timing' and created_datetime_utc is not null)
    group by profile_id
  ),
  profile_ids as (
    select profile_id from people
    union
    select profile_id from votes where report_kind = 'risk'
  ),
  totals as (
    select count(*) as votes,
      count(distinct profile_id) as voters,
      count(*) filter (where vote_value in ('funny', 'very funny')) as upvotes,
      percentile_cont(0.5) within group (order by time_to_vote_ms::double precision)
        filter (where report_kind = 'selected' and time_to_vote_ms >= 0) as median_ms
    from votes
  )
  select jsonb_build_object(
    'total_votes', totals.votes,
    'distinct_voters', totals.voters,
    'upvotes', totals.upvotes,
    'study_median_ms', totals.median_ms,
    'selected_median_ms', (select percentile_cont(0.5) within group (order by time_to_vote_ms::double precision)
      from selected_votes where report_kind = 'selected' and time_to_vote_ms >= 0),
    'people', coalesce((select jsonb_agg(to_jsonb(p) || jsonb_build_object('median_gap', g.median_gap)
      order by p.profile_id) from people p left join median_gaps g using (profile_id)), '[]'::jsonb),
    'profiles', coalesce((select jsonb_agg(jsonb_build_object(
      'id', p.id, 'email', p.email, 'first_name', p.first_name, 'last_name', p.last_name
    )) from public.profiles p
    where p.id in (select profile_id from profile_ids)
      or (report_kind = 'selected' and p.id::text = any(selected_profile_ids))), '[]'::jsonb),
    'risk_votes', coalesce((select jsonb_agg(jsonb_build_array(
      id, caption_id, profile_id, vote_value, created_datetime_utc
    )) from votes where report_kind = 'risk'), '[]'::jsonb),
    'risk_captions', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'content', c.content))
      from public.captions c where report_kind = 'risk' and c.id in (select caption_id from mappings)), '[]'::jsonb)
  )
  from totals;
$$;

revoke execute on function public.lol_report_participant_summary(bigint, text, text[]) from public, anon;
grant execute on function public.lol_report_participant_summary(bigint, text, text[]) to authenticated;
