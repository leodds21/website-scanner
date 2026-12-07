"use client";

import { useLanguage } from "@/app/i18n/LanguageContext";
import { SCAN_STEPS, type StepKey } from "@/lib/scanSteps";

type StepStatus = "waiting" | "running" | "done";

function StatusMark({ status }: { status: StepStatus }) {
  if (status === "done") {
    return (
      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-[var(--color-severity-ok)]">
        <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (status === "running") return <span aria-hidden="true" className="pulse-dot h-2 w-2 rounded-full bg-[var(--color-link)]" />;
  return <span aria-hidden="true" className="h-2 w-2 rounded-full border border-[var(--color-line-strong)]" />;
}

/**
 * The seven checks, listed before anything runs and marked as each lands: one
 * column each on a wide screen, rows on a phone. A hairline along the top of a
 * check lights when it is done.
 */
export function ScanPlan({
  running,
  completedSteps,
  ref,
}: {
  running: boolean;
  completedSteps: StepKey[];
  ref?: React.Ref<HTMLElement>;
}) {
  const { t } = useLanguage();
  const completed = new Set(completedSteps);
  const doneCount = SCAN_STEPS.filter((key) => completed.has(key)).length;

  return (
    <section
      ref={ref}
      aria-labelledby="scan-plan-heading"
      data-state={running ? "running" : "idle"}
      className="scroll-mt-4 border-t border-[var(--color-line)]"
    >
      <h2 id="scan-plan-heading" className="sr-only">
        {t.scanPlan.heading}
      </h2>
      {/* One region for the plan, so rows don't each announce their status. */}
      <span role="status" className="sr-only">
        {t.scanPlan.progress(doneCount, SCAN_STEPS.length)}
      </span>
      <ol className="grid lg:grid-cols-7">
        {SCAN_STEPS.map((key, index) => {
          const status: StepStatus = completed.has(key) ? "done" : running ? "running" : "waiting";
          const step = t.scanPlan.steps[key];
          return (
            <li
              key={key}
              className="relative grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-baseline gap-x-3 border-b border-[var(--color-line)] px-6 py-3.5 last:border-b-0 sm:px-12 lg:flex lg:flex-col lg:items-start lg:gap-1.5 lg:border-b-0 lg:border-l lg:px-6 lg:py-6 lg:first:border-l-0"
            >
              {/* Lights when the check lands: transform only, so it stays smooth. */}
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 hidden h-px origin-left bg-[var(--ring-lit)] transition-transform duration-700 ease-out lg:block ${status === "done" ? "scale-x-100" : "scale-x-0"}`}
              />
              <span className="font-mono text-xs text-[var(--color-subtle)] tabular-nums">{String(index + 1).padStart(2, "0")}</span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-heading text-[16px] font-semibold text-[var(--color-text)]">{step.name}</span>
                <span className="text-[13px] leading-snug text-[var(--color-muted)]">{step.description}</span>
              </span>
              <span className="flex items-center justify-end gap-2 text-xs text-[var(--color-subtle)] lg:mt-1.5">
                <StatusMark status={status} />
                {t.scanPlan.status[status]}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
