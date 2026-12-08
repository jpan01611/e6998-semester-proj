import { ReportDisclosure } from "@/components/report-disclosure";

type ReportInterpretationProps = {
  title?: string;
  points: string[];
};

export function ReportInterpretation({
  title = "How to read this report",
  points,
}: ReportInterpretationProps) {
  return (
    <ReportDisclosure title={title}>
      <ul className="app-muted grid gap-2 text-sm md:grid-cols-2">
        {points.map((point) => (
          <li key={point} className="flex gap-2">
            <span className="text-cyan-500" aria-hidden="true">
              •
            </span>
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </ReportDisclosure>
  );
}
