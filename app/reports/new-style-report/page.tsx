import { redirect } from "next/navigation";

export default async function LegacyLatestStudyPage({ searchParams }: {
  searchParams: Promise<{ studyId?: string }>;
}) {
  const { studyId } = await searchParams;
  redirect(studyId ? `/reports/study-detail?studyId=${encodeURIComponent(studyId)}` : "/reports/study-detail");
}
