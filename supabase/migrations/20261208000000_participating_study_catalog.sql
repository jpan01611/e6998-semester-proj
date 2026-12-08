create or replace function public.lol_report_participating_studies(
  semester_start timestamptz, semester_end timestamptz
)
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select coalesce(jsonb_agg(to_jsonb(study) order by study.id desc), '[]'::jsonb)
  from (
    select id, slug, description, start_datetime_utc, end_datetime_utc, created_datetime_utc
    from public.studies s
    where coalesce(s.start_datetime_utc, s.created_datetime_utc) >= semester_start
      and coalesce(s.start_datetime_utc, s.created_datetime_utc) < semester_end
      and exists (
        select 1 from public.study_caption_mappings m
        where m.study_id = s.id
          and (
            exists (
              select 1 from public.study_caption_navigation_events n
              where n.study_caption_mapping_id = m.id
            )
            or exists (
              select 1 from public.study_caption_vote_events v
              where v.study_caption_mapping_id = m.id
            )
          )
      )
  ) study;
$$;

revoke execute on function public.lol_report_participating_studies(timestamptz, timestamptz) from public, anon;
grant execute on function public.lol_report_participating_studies(timestamptz, timestamptz) to authenticated;
