"use client";

import { LogoMark } from "./LogoMark";
import { TickRing } from "./TickRing";
import { useLanguage } from "@/app/i18n/LanguageContext";
import { useSmoothProgress } from "@/app/hooks/useSmoothProgress";
import { SCAN_GAP_DEG, STEP_WEIGHT, scanRing } from "@/lib/ring";
import { SCAN_STEPS, type StepKey } from "@/lib/scanSteps";

// The ticks light one after another as the percentage rises, so the ring and
// the number are the same motion. The arcs only mark where each check sits.
function litTo(ticks: ReturnType<typeof scanRing>["ticks"], percent: number) {
  return ticks.map((tick, index) => ({ ...tick, lit: Math.min(Math.max(percent - index, 0), 1) }));
}

// Mounted per run, so the progress starts at 0 each time.
function RunningDial({ completed }: { completed: ReadonlySet<StepKey> }) {
  const { t } = useLanguage();
  const realPercent = SCAN_STEPS.reduce((sum, key) => sum + (completed.has(key) ? STEP_WEIGHT[key] : 0), 0);
  const shown = useSmoothProgress(realPercent);
  const { ticks, segments } = scanRing(completed);
  const waiting = new Set(SCAN_STEPS.filter((key) => !completed.has(key)));
  const percent = Math.floor(shown);

  return (
    <TickRing ticks={litTo(ticks, shown)} segments={segments} waiting={waiting} reveal={false} gapDeg={SCAN_GAP_DEG}>
      <LogoMark size={52} />
      {/* Never 100 before the server says it's done. */}
      <span
        role="progressbar"
        aria-label={t.scanPlan.progressLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${percent}%`}
        className="mt-4 font-heading text-[40px] leading-none font-semibold tracking-[-0.03em] text-[var(--color-text)] tabular-nums"
      >
        {percent}
        <span className="ml-0.5 text-[20px] font-medium text-[var(--color-muted)]">%</span>
      </span>
    </TickRing>
  );
}

function IdleDial() {
  const { ticks, segments } = scanRing(new Set());
  return (
    <div className="relative">
      {/* No number before a run: the dial waits, and one point of light circles it. */}
      <TickRing ticks={ticks} segments={segments} reveal={false} gapDeg={SCAN_GAP_DEG}>
        <LogoMark size={76} />
      </TickRing>
      <span aria-hidden="true" className="ring-orbit" />
    </div>
  );
}

/**
 * The LD mark inside the 100-tick dial: the same instrument as the report's
 * score. Idle it shows no number at all; running it fills with the progress.
 */
export function ScanDial({ running, completedSteps }: { running: boolean; completedSteps: StepKey[] }) {
  return (
    <div data-state={running ? "running" : "idle"} className="mx-auto w-full max-w-[300px] sm:max-w-[400px]">
      {running ? <RunningDial completed={new Set(completedSteps)} /> : <IdleDial />}
    </div>
  );
}
