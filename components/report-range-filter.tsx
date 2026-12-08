"use client";

type ReportRangeFilterProps = {
  label: string;
  min: number;
  max: number;
  maximum: number;
  onChange: (min: number, max: number) => void;
  percentage?: boolean;
};

export function ReportRangeFilter({
  label,
  min,
  max,
  maximum,
  onChange,
  percentage = false,
}: ReportRangeFilterProps) {
  const step = percentage ? 0.1 : 1;
  const hasRange = maximum > 0;
  const format = (value: number) => `${value.toLocaleString()}${percentage ? "%" : ""}`;
  const trackStart = hasRange ? (min / maximum) * 100 : 0;
  const trackEnd = hasRange ? (max / maximum) * 100 : 0;
  const thumbClass = "app-range-slider absolute inset-0 h-full w-full rounded focus-visible:ring-2 focus-visible:ring-cyan-500";

  return (
    <fieldset className="app-muted min-w-0 text-sm">
      <legend className="font-medium text-foreground">{label}</legend>
      <div className="flex justify-between gap-2 tabular-nums" aria-hidden="true">
        <span>{format(min)}</span>
        <span>{format(max)}</span>
      </div>
      <div className="relative h-8">
        <div
          aria-hidden="true"
          className={`absolute inset-y-0 inset-x-2.5 ${hasRange ? "cursor-pointer" : ""}`}
          onPointerDown={(event) => {
            if (!hasRange || event.button !== 0) return;
            const { left, width } = event.currentTarget.getBoundingClientRect();
            if (!width) return;
            const position = Math.min(1, Math.max(0, (event.clientX - left) / width));
            const value = Number((Math.round((position * maximum) / step) * step).toFixed(percentage ? 1 : 0));
            if (value <= (min + max) / 2) onChange(value, max);
            else onChange(min, value);
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-2.5 top-1/2 h-2 -translate-y-1/2 rounded-full bg-slate-300 dark:bg-slate-700"
        >
          <div
            className="absolute inset-y-0 rounded-full bg-cyan-600 dark:bg-cyan-400"
            style={{ left: `${trackStart}%`, right: `${100 - trackEnd}%` }}
          />
        </div>
        <input
          type="range"
          aria-label={`Minimum ${label.toLowerCase()}`}
          aria-valuetext={format(min)}
          min={0}
          max={maximum}
          step={step}
          value={min}
          disabled={!hasRange}
          onChange={(event) => onChange(Math.min(event.target.valueAsNumber, max), max)}
          className={`${thumbClass} ${min >= maximum / 2 ? "z-20" : "z-10"}`}
        />
        <input
          type="range"
          aria-label={`Maximum ${label.toLowerCase()}`}
          aria-valuetext={format(max)}
          min={0}
          max={maximum}
          step={step}
          value={max}
          disabled={!hasRange}
          onChange={(event) => onChange(min, Math.max(event.target.valueAsNumber, min))}
          className={`${thumbClass} z-10`}
        />
      </div>
    </fieldset>
  );
}
