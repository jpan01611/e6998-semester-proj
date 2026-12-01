create index if not exists lol_report_study_caption_mappings_study_idx
  on public.study_caption_mappings (study_id, caption_id) include (id);

create index if not exists lol_report_study_caption_vote_events_mapping_idx
  on public.study_caption_vote_events (study_caption_mapping_id) include (vote_value);

create or replace function public.lol_report_study_comparison(
  study_a_id bigint,
  study_b_id bigint
)
returns table (
  study_id bigint,
  caption_count bigint,
  captions_with_votes bigint,
  total_votes bigint,
  upvotes bigint,
  weighted_score double precision,
  average_caption_score double precision,
  median_caption_score double precision,
  votes_per_caption double precision,
  overlap_caption_count bigint,
  overlap_ratio double precision,
  unique_caption_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with selected_studies as (
    select s.id
    from public.studies s
    where s.id in (study_a_id, study_b_id)
  ),
  selected_mappings as (
    select m.id, m.study_id, m.caption_id
    from public.study_caption_mappings m
    join selected_studies s on s.id = m.study_id
  ),
  caption_votes as (
    select
      m.study_id,
      m.caption_id,
      count(v.study_caption_mapping_id) as votes,
      count(*) filter (where v.vote_value in ('funny', 'very funny')) as positive_votes
    from selected_mappings m
    left join public.study_caption_vote_events v on v.study_caption_mapping_id = m.id
    group by m.study_id, m.caption_id
  ),
  shared_captions as (
    select caption_id
    from caption_votes
    group by caption_id
    having count(*) = 2
  ),
  totals as (
    select
      s.id as id,
      count(c.caption_id) as captions,
      count(*) filter (where c.votes > 0) as voted_captions,
      coalesce(sum(c.votes), 0)::bigint as votes,
      coalesce(sum(c.positive_votes), 0)::bigint as positive_votes,
      coalesce(avg(c.positive_votes::double precision / nullif(c.votes, 0)), 0) as average_score,
      coalesce(percentile_cont(0.5) within group (
        order by c.positive_votes::double precision / nullif(c.votes, 0)
      ), 0) as median_score,
      count(shared.caption_id) as shared
    from selected_studies s
    left join caption_votes c on c.study_id = s.id
    left join shared_captions shared on shared.caption_id = c.caption_id
    group by s.id
  )
  select
    t.id::bigint,
    t.captions,
    t.voted_captions,
    t.votes,
    t.positive_votes,
    coalesce(t.positive_votes::double precision / nullif(t.votes, 0), 0),
    t.average_score,
    t.median_score,
    coalesce(t.votes::double precision / nullif(t.captions, 0), 0),
    t.shared,
    coalesce(t.shared::double precision / nullif(t.captions, 0), 0),
    t.captions - t.shared
  from totals t;
$$;

revoke execute on function public.lol_report_study_comparison(bigint, bigint) from public, anon;
grant execute on function public.lol_report_study_comparison(bigint, bigint) to authenticated;
