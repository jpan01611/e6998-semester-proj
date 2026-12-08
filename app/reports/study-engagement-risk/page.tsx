import { getParticipatingStudies } from "@/utils/participating-study-catalog";
import { redirect } from "next/navigation";

import { parseStudyId } from "@/utils/study-ids";
import { createClient } from "@/utils/supabase/server";

type LegacyStudyEngagementRiskPageProps = {
  searchParams: Promise<{
    studyId?: string;
    minVotes?: string;
  }>;
};

const buildDestination = (studyId: number, minVotes: string | undefined) => {
  const trimmedMinVotes = minVotes?.trim();
  const searchParams = new URLSearchParams();
  if (trimmedMinVotes) {
    searchParams.set("minVotes", trimmedMinVotes);
  }

  const query = searchParams.toString();
  const pathname = `/study/${studyId}/engagement-risk`;

  return query ? `${pathname}?${query}` : pathname;
};

export const dynamic = "force-dynamic";

export default async function LegacyStudyEngagementRiskPage({
  searchParams,
}: LegacyStudyEngagementRiskPageProps) {
  const params = await searchParams;
  const requestedStudyId = parseStudyId(params.studyId);

  if (requestedStudyId !== null) {
    redirect(buildDestination(requestedStudyId, params.minVotes));
  }

  const supabase = await createClient();
  const [latestStudy] = await getParticipatingStudies(supabase);
  const defaultStudyId = latestStudy?.id ?? null;
  if (defaultStudyId === null) {
    redirect("/");
  }

  redirect(buildDestination(defaultStudyId, params.minVotes));
}
