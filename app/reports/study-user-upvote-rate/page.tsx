import { ACTIVE_STUDY_DATE_FILTER } from "@/utils/study-semester";
import { redirect } from "next/navigation";

import { parseStudyId } from "@/utils/study-ids";
import { createClient } from "@/utils/supabase/server";

type LegacyStudyUserUpvoteRatePageProps = {
  searchParams: Promise<{
    studyId?: string;
  }>;
};

export const dynamic = "force-dynamic";

export default async function LegacyStudyUserUpvoteRatePage({
  searchParams,
}: LegacyStudyUserUpvoteRatePageProps) {
  const params = await searchParams;
  const requestedStudyId = parseStudyId(params.studyId);

  if (requestedStudyId !== null) {
    redirect(`/study/${requestedStudyId}/user-upvote-rate`);
  }

  const supabase = await createClient();
  const { data: studies, error } = await supabase
    .from("studies")
    .select("id").or(ACTIVE_STUDY_DATE_FILTER)
    .order("id", { ascending: false })
    .limit(1);

  if (error) {
    throw new Error(`Unable to load studies: ${error.message}`);
  }

  const defaultStudyId = studies?.[0]?.id ?? null;
  if (defaultStudyId === null) {
    redirect("/");
  }

  redirect(`/study/${defaultStudyId}/user-upvote-rate`);
}
