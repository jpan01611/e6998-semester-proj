import { notFound, redirect } from "next/navigation";
import { parseStudyId } from "@/utils/study-ids";

export default async function LegacyStudyInterfacePage({ params }: {
  params: Promise<{ id: string }>;
}) {
  const studyId = parseStudyId((await params).id);
  if (studyId === null) notFound();
  redirect(`/study/${studyId}/study-detail`);
}
