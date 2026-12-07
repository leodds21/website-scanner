"use client";

import { useState } from "react";
import { LogoMark } from "./LogoMark";
import { TickRing } from "./TickRing";
import { useLanguage } from "@/app/i18n/LanguageContext";
import { useSmoothProgress } from "@/app/hooks/useSmoothProgress";
import { SCAN_GAP_DEG, STEP_WEIGHT, scanRing } from "@/lib/ring";
import { SCAN_STEPS, type StepKey } from "@/lib/scanSteps";

type StepStatus = "waiting" | "running" | "done";

function StatusMark({ status }: { status: StepStatus }) {
  if (status === "done") {
    return (
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-[var(--color-severity-ok)]">
        <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (status === "running") return <span aria-hidden="true" className="pulse-dot h-2 w-2 rounded-full bg-[var(--color-link)]" />;
  return <span aria-hidden="true" className="h-2 w-2 rounded-full border border-[var(--color-line-strong)]" />;
}

// Never 100 before the server says it's done.
function ProgressReadout({ percent }: { percent: number }) {
  const { t } = useLanguage();
  const shown = Math.floor(percent);
  return (
    <span
      role="progressbar"
      aria-label={t.scanPlan.progressLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={shown}
      className="mt-3 font-mono text-sm text-[var(--color-muted)] tabular-nums"
    >
      {shown}%
    </span>
  );
}

// Mounted per run: the smoothing creeps on its own, and each run starts at 0%.
function LiveProgressReadout({ realPercent }: { realPercent: number }) {
  return <ProgressReadout percent={useSmoothProgress(realPercent)} />;
}

/**
 * The checks as the LD dial from lsdias.dev: 100 ticks around the mark, one
 * arc per check sized by its usual share of the wait. Arcs breathe while their
 * check runs and light when it lands, so the ring is the progress bar.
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
  const [focus, setFocus] = useState<StepKey | null>(null);
  const completed = new Set(completedSteps);
  const doneCount = SCAN_STEPS.filter((key) => completed.has(key)).length;
  const realPercent = SCAN_STEPS.reduce((sum, key) => sum + (completed.has(key) ? STEP_WEIGHT[key] : 0), 0);
  const ring = scanRing(completed);
  const waiting = new Set(running ? SCAN_STEPS.filter((key) => !completed.has(key)) : []);

  return (
    <section
      ref={ref}
      aria-labelledby="scan-plan-heading"
      data-state={running ? "running" : "idle"}
      className="grid min-w-0 scroll-mt-4 items-center gap-8 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-10"
    >
      <div className="relative mx-auto w-full max-w-[300px] sm:max-w-[480px]">
        <TickRing ticks={ring.ticks} segments={ring.segments} focus={focus} waiting={waiting} onSegmentPointer={setFocus} reveal={false} gapDeg={SCAN_GAP_DEG}>
          <LogoMark size={64} />
          {running ? <LiveProgressReadout realPercent={realPercent} /> : <ProgressReadout percent={0} />}
        </TickRing>
        {/* Before a run, one point of light circles the dial, as on the portfolio's opening. */}
        {!running && doneCount === 0 && <span aria-hidden="true" className="ring-orbit" />}
      </div>

      <div className="flex min-w-0 flex-col">
        <div className="flex items-baseline justify-between gap-3 border-b border-[var(--color-line)] pb-3">
          <h2 id="scan-plan-heading" className="text-[17px] font-semibold text-[var(--color-text)]">
            {t.scanPlan.heading}
          </h2>
          {/* One region for the plan, so rows don't each announce their status. */}
          <span role="status" className="text-[13px] text-[var(--color-subtle)] tabular-nums">
            {t.scanPlan.progress(doneCount, SCAN_STEPS.length)}
          </span>
        </div>
        <ol className="flex flex-col">
          {SCAN_STEPS.map((key) => {
            const status: StepStatus = completed.has(key) ? "done" : running ? "running" : "waiting";
            const step = t.scanPlan.steps[key];
            return (
              <li
                key={key}
                onPointerEnter={() => setFocus(key)}
                onPointerLeave={() => setFocus(null)}
                className={`grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 border-b border-[var(--color-line)]/60 py-2.5 transition-colors last:border-b-0 ${focus === key ? "text-[var(--color-text)]" : ""}`}
              >
                <span className="min-w-0">
                  <span className="block text-[15px] font-medium text-[var(--color-text)]">{step.name}</span>
                  <span className="block text-[13px] text-[var(--color-subtle)]">{step.description}</span>
                </span>
                <span className="flex items-center justify-end gap-2 text-[13px] text-[var(--color-subtle)]">
                  <StatusMark status={status} />
                  {t.scanPlan.status[status]}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
