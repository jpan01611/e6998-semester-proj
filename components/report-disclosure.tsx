import type { ReactNode } from "react";

type ReportDisclosureProps = {
  title: string;
  children: ReactNode;
  accentClassName?: string;
};

export function ReportDisclosure({
  title,
  children,
  accentClassName = "border-cyan-400",
}: ReportDisclosureProps) {
  return (
    <details className={`app-card group rounded-xl border-l-4 ${accentClassName}`}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500 [&::-webkit-details-marker]:hidden">
        {title}
        <span
          aria-hidden="true"
          className="mr-1 size-2 shrink-0 rotate-45 border-b-2 border-r-2 group-open:rotate-[225deg]"
        />
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}
