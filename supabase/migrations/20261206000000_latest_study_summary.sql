create or replace function public.lol_report_latest_study_summary(report_study_id bigint)
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with mappings as (
    select m.id, m.caption_id
    from public.study_caption_mappings m
    where m.study_id = report_study_id
  ),
  votes as (
    select v.profile_id, v.study_caption_mapping_id, v.session_id,
      v.input_method, v.time_to_vote_ms, v.created_datetime_utc
    from mappings m
    join public.study_caption_vote_events v on v.study_caption_mapping_id = m.id
  ),
  vote_sessions as (
    select distinct profile_id, study_caption_mapping_id, session_id
    from votes
  ),
  navigation as (
    select n.profile_id, n.study_caption_mapping_id, n.input_method,
      n.time_to_next_caption_ms, n.created_datetime_utc,
      v.study_caption_mapping_id is not null as liked
    from mappings m
    join public.study_caption_navigation_events n on n.study_caption_mapping_id = m.id
    left join vote_sessions v
      on v.profile_id = n.profile_id
      and v.study_caption_mapping_id = n.study_caption_mapping_id
      and v.session_id is not distinct from n.session_id
  ),
  navigation_users as (
    select profile_id,
      count(*) as navigation_events,
      count(distinct study_caption_mapping_id) as captions_seen,
      count(distinct study_caption_mapping_id) filter (where liked) as captions_liked,
      count(*) filter (where liked) as liked_navigation_events,
      percentile_cont(0.5) within group (order by time_to_next_caption_ms::double precision)
        filter (where time_to_next_caption_ms >= 0) as median_next_ms
    from navigation group by profile_id
  ),
  vote_users as (
    select profile_id, count(*) as like_events,
      percentile_cont(0.5) within group (order by time_to_vote_ms::double precision)
        filter (where time_to_vote_ms >= 0) as median_vote_ms
    from votes group by profile_id
  ),
  method_counts as (
    select profile_id, input_method, sum(events) as events
    from (
      select profile_id, input_method::text as input_method, count(*) as events
      from navigation group by profile_id, input_method
      union all
      select profile_id, input_method::text, count(*) from votes group by profile_id, input_method
    ) counts
    group by profile_id, input_method
  ),
  primary_methods as (
    select distinct on (profile_id) profile_id, input_method
    from method_counts
    order by profile_id, events desc, input_method collate "C"
  ),
  participants as (
    select profile_id, coalesce(n.navigation_events, 0) as navigation_events,
      coalesce(v.like_events, 0) as like_events, coalesce(n.captions_seen, 0) as captions_seen,
      coalesce(n.captions_liked, 0) as captions_liked,
      coalesce(n.liked_navigation_events, 0) as liked_navigation_events,
      n.median_next_ms, v.median_vote_ms
    from navigation_users n full join vote_users v using (profile_id)
  ),
  caption_counts as (
    select study_caption_mapping_id, count(distinct profile_id) as viewers,
      count(distinct profile_id) filter (where liked) as likers
    from navigation group by study_caption_mapping_id
  )
  select jsonb_build_object(
    'distinct_navigation_users', (select count(*) from navigation_users),
    'last_activity', greatest(
      (select max(created_datetime_utc) from navigation),
      (select max(created_datetime_utc) from votes)
    ),
    'median_next_ms', (select percentile_cont(0.5) within group (order by time_to_next_caption_ms::double precision)
      from navigation where time_to_next_caption_ms >= 0),
    'users', coalesce((
      select jsonb_agg(to_jsonb(u) || jsonb_build_object(
        'first_name', p.first_name, 'last_name', p.last_name, 'email', p.email,
        'undergraduate_status', to_jsonb(p) -> 'undergraduate_status',
        'primary_input_method', method.input_method
      ) order by u.profile_id)
      from participants u
      left join public.profiles p on p.id = u.profile_id
      left join primary_methods method on method.profile_id = u.profile_id
    ), '[]'::jsonb),
    'captions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'mapping_id', m.id, 'caption_id', m.caption_id,
        'content', c.content, 'image_url', i.url, 'image_description', i.image_description,
        'viewers', coalesce(counts.viewers, 0), 'likers', coalesce(counts.likers, 0)
      ) order by m.id)
      from mappings m
      left join public.captions c on c.id = m.caption_id
      left join public.images i on i.id = c.image_id
      left join caption_counts counts on counts.study_caption_mapping_id = m.id
    ), '[]'::jsonb)
  );
$$;

revoke execute on function public.lol_report_latest_study_summary(bigint) from public, anon;
grant execute on function public.lol_report_latest_study_summary(bigint) to authenticated;
