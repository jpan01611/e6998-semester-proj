import { getParticipatingStudies } from "@/utils/participating-study-catalog";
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
  const [latestStudy] = await getParticipatingStudies(supabase);
  const defaultStudyId = latestStudy?.id ?? null;
  if (defaultStudyId === null) {
    redirect("/");
  }

  redirect(`/study/${defaultStudyId}/user-upvote-rate`);
}
